'use strict';
const { app, BrowserWindow, Menu, clipboard, dialog, ipcMain, shell, nativeTheme, net: web } = require('electron');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const Lang = require('../core/lang');
const git = require('../core/git');
const full = require('../core/full');
const { createFinder } = require('../core/search');
const { createUpdater, SOURCE, PAGE } = require('../core/update');
const dev = require('./dev');
const { isWin, folderFromArgs, adoptSettings, updateDir, appBundle } = require('../core/platform');

const { T } = Lang;
dev.prepare();

let win = null;
let current = null; // 目前開啟的資料夾
let pendingOpen = (dev.enabled && process.env.GIT_SIMPLE_OPEN) || null; // 視窗準備好之前收到的資料夾
let pendingSettings = false; // 沒有視窗時從選單按了「設定」
let returning = {}; // 剛更新完：updated 是新的版本，message 是更新前打到一半的說明
let queue = Promise.resolve();
let abort = null;
let running = false;

/* ── 設定 ── */
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
if ((app.isPackaged || dev.enabled) && !app.commandLine.hasSwitch('user-data-dir')) {
  try { adoptSettings(path.join(app.getPath('appData'), dev.enabled ? 'Git簡易版 測試模式' : 'Git簡易版', 'settings.json'), settingsFile()); } catch { /* 帶不過來時，就當作第一次使用 */ }
}
function settings() { try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch { return {}; } }
function saveSettings(patch) {
  fs.mkdirSync(path.dirname(settingsFile()), { recursive: true });
  fs.writeFileSync(settingsFile(), JSON.stringify({ ...settings(), ...patch }, null, 2));
}
/** 第一次使用時，選電腦目前的語言。以前就裝好的人沒有選過，一直都是繁體中文，更新之後也不要改變 */
function firstLang() {
  if (!settings().lang) saveSettings({ lang: fs.existsSync(settingsFile()) ? 'zh-TW' : Lang.detect(app.getPreferredSystemLanguages()) });
  return settings().lang;
}
/** 換成使用者選的語言。翻譯在 src/lang，繁體中文就是程式裡的原文，不需要翻譯 */
function speak(lang) {
  const code = Object.hasOwn(Lang.NAMES, lang) ? lang : 'zh-TW';
  Lang.use(code, code === 'zh-TW' ? {} : JSON.parse(fs.readFileSync(path.join(__dirname, '../lang', `${code}.json`), 'utf8')));
}
const spoken = () => ({ lang: Lang.code, words: Lang.words });

/** 使用者在設定中選擇的模式：simple 簡單模式（預設）、full 完整 Git 模式 */
const isFull = () => settings().mode === 'full';
const look = () => git.getState(need(), { full: isFull() });
function remember(dir) {
  saveSettings({ recent: [dir, ...(settings().recent ?? []).filter((d) => d !== dir)].slice(0, 8) });
}

const pick = async (opts) => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'], ...opts });
  return r.canceled ? null : r.filePaths[0];
};
const net = () => ({ signal: abort?.signal, onProgress: (n) => win?.webContents.send('progress', n) });
const withId = (a) => ({ ...a, identity: settings().identity, trash: (p) => shell.trashItem(p) });
const need = () => { if (!current) throw new git.FriendlyError(T`請先開啟一個資料夾。`, 'NO_FOLDER'); return current; };

/* ── 畫面可以呼叫的動作 ── */
const handlers = {
  boot: async () => {
    const [p, s, { updated, message }] = [pendingOpen, pendingSettings, returning];
    pendingOpen = null; pendingSettings = false; returning = {};
    return { ...spoken(), updated, message, update: updater.state(), settings: s, mode: isFull() ? 'full' : 'simple', recent: (settings().recent ?? []).filter((d) => fs.existsSync(d)).map((d) => ({ dir: d, name: path.basename(d) })), open: p };
  },
  setMode: async ({ mode }) => {
    if (!['simple', 'full'].includes(mode)) throw new git.FriendlyError(T`請選擇要使用的模式。`, 'BAD_CHOICE');
    saveSettings({ mode });
    return { mode };
  },
  setLang: async ({ lang }) => {
    if (!Object.hasOwn(Lang.NAMES, lang)) throw new git.FriendlyError(T`請選擇要使用的語言。`, 'BAD_CHOICE');
    speak(lang);
    saveSettings({ lang });
    finder.stop(); // 日期的說法會不同，下次搜尋時再重新開始
    buildMenu();
    win?.setTitle(T`版本小幫手 for Git`);
    return { ...spoken(), update: updater.state() };
  },
  forgetRecent: async ({ dir }) => saveSettings({ recent: (settings().recent ?? []).filter((d) => d !== dir) }),
  chooseFolder: async ({ title, button }) => pick({ message: title, title, buttonLabel: button }),
  inspect: async ({ dir }) => git.inspectFolder(dir),
  open: async ({ dir }) => {
    const info = await git.inspectFolder(dir);
    if (!info.isRepo) throw new git.FriendlyError(T`這個資料夾還沒有開始管理版本。`, 'NOT_REPO');
    finder.stop();
    current = info.dir; remember(current);
    const recovered = await git.recover(current);
    return { ...(await look()), recovered };
  },
  init: async ({ dir, force }) => {
    const { dir: made } = await git.initRepo(dir, { force });
    finder.stop();
    current = made; remember(current);
    return look();
  },
  close: async () => { current = null; finder.stop(); },
  state: async () => look(),
  getIdentity: async () => git.getIdentity(current, settings().identity),
  setIdentity: async ({ name, email }) => {
    const n = String(name ?? '').replace(/[<>\n]/g, '').trim();
    if (!n) throw new git.FriendlyError(T`請輸入你的名字。`, 'BAD_NAME');
    if (!/[^\s.,:;'"\\]/.test(n)) throw new git.FriendlyError(T`名字不能只有標點符號。`, 'BAD_NAME'); // Git 不接受
    const identity = { name: n, email: String(email ?? '').replace(/[<>\s]/g, '') };
    saveSettings({ identity });
    return identity;
  },
  getCommit: async (a) => git.getCommit(need(), { ...a, full: isFull() }),
  exportFile: async ({ sha, path: file, time }) => {
    const data = await git.readOldFile(need(), { sha, path: file });
    const ext = path.extname(file);
    const name = T`${path.basename(file, ext)}（${git.stamp(new Date(time * 1000))} 的版本）${ext}`;
    const r = await dialog.showSaveDialog(win, { title: T`另存舊版檔案`, defaultPath: path.join(app.getPath('downloads'), name), buttonLabel: T`另存` });
    if (r.canceled || !r.filePath) return null;
    await fsp.writeFile(r.filePath, data);
    return { file: r.filePath };
  },
  reveal: async ({ file }) => { if (file) shell.showItemInFolder(file); else await shell.openPath(need()); },
  revealIn: async ({ path: rel }) => shell.showItemInFolder(path.join(need(), rel)),
  copy: async ({ text }) => clipboard.writeText(String(text)),
  openWeb: async ({ name }) => {
    const s = await look();
    const url = (name ? s.remotes?.find((r) => r.name === name) : s.remote)?.url ?? '';
    const m = /^(?:https:\/\/|git@|ssh:\/\/git@)([^/:]+)[/:](.+?)(?:\.git)?$/.exec(url);
    if (!m) throw new git.FriendlyError(T`這個雲端位置沒有網頁可以開啟。`, 'NO_WEB');
    await shell.openExternal(`https://${m[1]}/${m[2]}`);
  },
  clone: async (a) => git.clone(a, net()),
  connectRemote: async (a) => git.connectRemote(need(), a, net()),
  createOnGitHub: async ({ name, isPrivate }) => git.createOnGitHub(need(), { name, isPrivate }, net()),
};
// 完整 Git 模式不會因為「還沒加入版本的新檔案」而擋下切換等動作（loose）
for (const m of ['discard', 'undoCommit', 'switchBranch', 'travel', 'returnToLatest', 'createBranch', 'renameBranch', 'deleteBranch', 'undeleteBranch',
  'previewMerge', 'getConflict', 'resolveConflict', 'getLog', 'getDiff', 'deleteTag', 'undeleteTag', 'getIgnored', 'ignore', 'unignore',
  'disconnectRemote', 'getCloudBranch', 'commit', 'restoreVersion', 'merge', 'addTag', 'sync']) handlers[m] = (a) => git[m](need(), { ...withId(a), loose: isFull() }, net());
for (const m of ['stage', 'unstage', 'moveHunk', 'commitStaged', 'discardFiles', 'stashSave', 'getStash', 'stashApply', 'stashDrop', 'stashRestore', 'continueOp', 'skipOp', 'abortOp',
  'cherryPick', 'revert', 'previewReset', 'reset', 'undoMove', 'mergeBranch', 'previewRebase', 'rebase', 'planHistory', 'editHistory', 'getReflog', 'blame',
  'fetchRemotes', 'pull', 'push', 'pushTags', 'dropTag', 'deleteRemoteBranch', 'addRemote', 'setRemoteUrl', 'removeRemote']) handlers[m] = (a) => full[m](need(), withId(a), net());

const NETWORK = new Set(['clone', 'connectRemote', 'createOnGitHub', 'sync', 'fetchRemotes', 'pull', 'push', 'pushTags', 'dropTag', 'deleteRemoteBranch', 'addRemote', 'setRemoteUrl']);

/** 執行畫面要求的動作，把結果或錯誤整理成畫面看得懂的樣子 */
async function answer(e, all, name, args) {
  if (e.sender !== win?.webContents || !Object.hasOwn(all, name)) return { ok: false, error: { message: T`不支援的動作。`, code: 'BAD_CALL' } };
  try { return { ok: true, data: await all[name](args ?? {}) }; } catch (err) {
    if (!(err instanceof git.FriendlyError)) console.error(name, err);
    else dev.log(name, err);
    return { ok: false, error: { message: err instanceof git.FriendlyError ? err.message : T`發生沒有預期到的問題，請再試一次。`, code: err.code ?? 'ERROR', data: typeof err.data === 'string' ? undefined : err.data, detail: typeof err.data === 'string' ? err.data : err instanceof git.FriendlyError ? undefined : String(err.message) } };
  }
}
ipcMain.handle('call', async (e, method, args) => {
  // 一次只做一件事，避免兩個 Git 動作互相干擾
  const job = queue.then(async () => {
    running = true;
    if (NETWORK.has(method)) abort = new AbortController();
    try { return await answer(e, handlers, method, args); } finally { abort = null; running = false; }
  });
  queue = job;
  return job;
});
ipcMain.handle('cancel', () => abort?.abort());

/* ── 搜尋歷史紀錄 ── */
/** 只讀取，所以不用排隊等其他動作；邊找邊把結果傳回畫面 */
const finder = createFinder((found) => win?.webContents.send('search', found));
const searchActions = { find: ({ id, text }) => finder.find(need(), { id: Number(id), text: String(text ?? '') }) };
ipcMain.handle('search', (e, args) => answer(e, searchActions, 'find', args));

/* ── 更新到新版本 ── */
/** 測試時改從這台電腦下載，不連到 GitHub */
const local = () => (/^http:\/\/127\.0\.0\.1:\d+\//.test(process.env.GIT_SIMPLE_UPDATE ?? '') ? process.env.GIT_SIMPLE_UPDATE : null);
const newUpdater = () => createUpdater({
  current: app.getVersion(), app: appBundle(), dir: updateDir(app.getPath('userData')), real: app.isPackaged, args: process.argv.slice(1),
  fetch: (...a) => web.fetch(...a), source: () => local() ?? SOURCE, settings, save: saveSettings,
  notify: (state) => win?.webContents.send('update', state),
});
let updater = newUpdater();
const watchUpdates = (opening) => { if (app.isPackaged || local()) updater.watch(opening); }; // 從程式碼執行時不用檢查
/** 換好新版之後關閉 App，新版會自己打開 */
function restart() {
  if (!app.isPackaged) { saveSettings({ version: '0.0.0' }); app.relaunch(); } // 從程式碼執行時不會真的更換，只重新打開
  app.quit();
}
const updateActions = {
  state: () => updater.state(),
  check: () => updater.check(),
  accept: ({ always }) => updater.accept(always),
  cancel: () => updater.cancel(),
  later: () => updater.later(),
  asked: () => updater.asked(),
  setPrefer: ({ value }) => updater.setPrefer(value),
  page: () => shell.openExternal(PAGE),
  // 等手上的 Git 動作做完再更換
  install: ({ message }) => { const job = queue.then(async () => { await updater.install({ dir: current, message }); restart(); }); queue = job.catch(() => {}); return job; },
};
ipcMain.handle('update', (e, action, args) => answer(e, updateActions, action, args));

/* ── 視窗 ── */
function openFolder(dir) {
  let d = dir;
  try { if (!fs.statSync(d).isDirectory()) d = path.dirname(d); } catch { return; }
  if (win && !win.webContents.isLoading()) { win.show(); win.webContents.send('open-folder', d); }
  else pendingOpen = d;
}

function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 780, minWidth: 940, minHeight: 620, title: T`版本小幫手 for Git`, backgroundColor: '#f3f5f7', show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default', trafficLightPosition: { x: 18, y: 18 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.once('ready-to-show', () => win.show());
  win.on('focus', () => win.webContents.send('focus'));
  win.on('closed', () => { win = null; current = null; finder.stop(); });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  dev.attach(win);
  win.loadFile(path.join(__dirname, '../renderer/index.html'));
  watchUpdates(true);
}
/** 上次已經準備好新版的話，先換上，再由新版打開視窗 */
let opening = false;
async function openWindow() {
  if (opening) return;
  opening = true;
  try { if (await updater.apply({ dir: pendingOpen })) restart(); else if (!win) createWindow(); } finally { opening = false; }
}

function buildMenu() {
  const mac = process.platform === 'darwin';
  const prefs = { label: T`設定…`, accelerator: 'CmdOrCtrl+,', click: () => { if (!win) { pendingSettings = true; openWindow(); } else { win.show(); win.webContents.send('menu-settings'); } } };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ label: T`版本小幫手 for Git`, submenu: [{ role: 'about', label: T`關於 版本小幫手 for Git` }, { type: 'separator' }, prefs, { type: 'separator' }, { role: 'hide', label: T`隱藏` }, { role: 'hideOthers', label: T`隱藏其他` }, { type: 'separator' }, { role: 'quit', label: T`結束` }] }] : []),
    { label: T`檔案`, submenu: [{ label: T`開啟資料夾…`, accelerator: 'CmdOrCtrl+O', click: () => { if (!win) openWindow(); else win.webContents.send('menu-open'); } }, ...(mac ? [] : [prefs]), { type: 'separator' }, { role: 'close', label: T`關閉視窗` }] },
    { label: T`編輯`, submenu: [{ role: 'undo', label: T`還原` }, { role: 'redo', label: T`重做` }, { type: 'separator' }, { role: 'cut', label: T`剪下` }, { role: 'copy', label: T`拷貝` }, { role: 'paste', label: T`貼上` }, { role: 'selectAll', label: T`全選` }, { type: 'separator' }, { label: T`搜尋歷史紀錄…`, accelerator: 'CmdOrCtrl+F', click: () => win?.webContents.send('menu-find') }] },
    { label: T`顯示#選單`, submenu: [{ role: 'zoomIn', label: T`放大` }, { role: 'zoomOut', label: T`縮小` }, { role: 'resetZoom', label: T`實際大小` }, { type: 'separator' }, { role: 'togglefullscreen', label: T`全螢幕` }] },
    ...dev.menu(() => win, () => { saveSettings({ updates: undefined, update: undefined }); updater = newUpdater(); watchUpdates(true); }),
    { label: T`視窗`, submenu: [{ role: 'minimize', label: T`縮到最小` }, { role: 'zoom', label: T`縮放` }] },
  ]));
}

app.on('open-file', (e, p) => { e.preventDefault(); openFolder(p); });
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_e, argv) => {
    if (win?.isMinimized()) win.restore();
    win?.show();
    const d = isWin && app.isPackaged && folderFromArgs(argv, fs.existsSync);
    if (d) openFolder(d);
  });
  app.whenReady().then(async () => {
    nativeTheme.themeSource = 'light';
    speak(firstLang());
    if (isWin) {
      app.setAppUserModelId('tw.git-simple.app');
      if (app.isPackaged) pendingOpen ??= folderFromArgs(process.argv, fs.existsSync);
    }
    buildMenu();
    if (await updater.apply({ dir: pendingOpen })) return restart();
    const { updated, back } = await updater.settle();
    returning = { updated, message: back?.message };
    pendingOpen ??= back?.dir ?? null;
    createWindow();
    setInterval(() => watchUpdates(false), 3600e3);
    dev.watch({ getWindow: () => win, getFolder: () => current, setFolder: (d) => { pendingOpen = d; }, idle: () => queue });
    app.on('activate', () => { if (!win) openWindow(); });
  });
  app.on('before-quit', (e) => {
    abort?.abort();
    // 正在儲存或移動檔案時，先做完再關閉
    if (running) { e.preventDefault(); queue.finally(() => app.quit()); }
  });
  // 有些 macOS 版本上，Electron 收尾時會卡住，App 一直留在 Dock。
  // 走到 quit 時視窗與設定都已處理完，直接結束程序即可。
  // 要連同畫面、顯示卡等子程序一起結束，否則它們會留在背景。
  app.on('quit', () => {
    if (process.platform !== 'darwin') return;
    for (const { pid } of app.getAppMetrics()) {
      if (pid !== process.pid) try { process.kill(pid, 'SIGKILL'); } catch { /* 已經結束 */ }
    }
    process.kill(process.pid, 'SIGKILL');
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
