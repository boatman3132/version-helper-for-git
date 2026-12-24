'use strict';
/** Mac 與 Windows 不同的地方集中在這裡，其他程式兩邊完全共用。 */
const { execFile, spawn } = require('node:child_process');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const exec = require('node:util').promisify(execFile);

const { T } = require('./lang');

const isWin = process.platform === 'win32';
const trashName = () => (isWin ? T`資源回收筒` : T`垃圾桶`);

/** 整台電腦或系統用的資料夾，不適合管理版本 */
function isSystemFolder(dir, home, platform = process.platform) {
  const p = platform === 'win32' ? path.win32 : path.posix;
  const key = (d) => (platform === 'win32' ? d.toLowerCase() : d).replace(/[\\/]+$/, '');
  const { root } = p.parse(dir);
  if (key(dir) === key(root) || key(dir) === key(home)) return true;
  if (platform !== 'win32') return key(p.dirname(dir)) === key(root);
  // Windows 常把專案直接放在 D:\照片 這種位置，所以只擋系統資料夾
  const top = p.relative(root, dir).split('\\')[0].toLowerCase();
  if (['windows', 'program files', 'program files (x86)', 'programdata'].includes(top)) return true;
  return key(dir) === key(p.join(root, 'Users'));
}

/** Windows 右鍵「用 版本小幫手 開啟」時，資料夾會放在啟動參數裡 */
function folderFromArgs(argv, exists) {
  for (const raw of argv.slice(1).reverse()) {
    if (raw.startsWith('-')) continue;
    const dir = raw.replace(/"$/, '\\'); // 磁碟機根目錄 "D:\" 會被 Windows 解讀成 D:"
    if (exists(dir)) return dir;
  }
  return null;
}

/** Windows 不允許的名稱；兩邊都擋，專案才能在兩個平台之間同步 */
const isReservedName = (name) => name.split('/').some((s) => /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(s));

/** 0.2.0 以前的 App 叫「Git簡易版」，設定放在另一個資料夾。第一次開啟新名稱的 App 時，把原本的設定帶過來 */
function adoptSettings(from, to) {
  if (fs.existsSync(to) || !fs.existsSync(from)) return false;
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  return true;
}

/* ── 更新到新版本 ── */

/** 更新時下載的檔案：Windows 是安裝程式，Mac 是壓縮好的 App（從 DMG 讀取的話，系統會多問一次權限） */
const updateFile = (version, platform = process.platform) => `VersionHelper-${version}-${platform === 'win32' ? 'win-x64.exe' : 'mac-update.zip'}`;
/** 放更新檔的地方。Windows 的設定資料夾在公司或學校可能會跟著帳號同步，所以放在另一個位置 */
const updateDir = (userData) => (isWin && process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'version-helper-update') : path.join(userData, 'update'));
/** 刪除更新用的檔案。Electron 會把 App 裡的 .asar 檔案當成資料夾，要用沒有改過的 fs 才刪得掉 */
const remove = (target, options) => require(process.versions.electron ? 'original-fs/promises' : 'node:fs/promises').rm(target, { recursive: true, force: true, ...options });
/** Mac：目前執行的 App 在哪裡 */
const appBundle = () => path.resolve(process.execPath, '../../..');

/**
 * 為什麼不能自動換上新版，可以的話是 null。Windows 的安裝程式會自己處理。
 * moved：不是從「應用程式」這類固定的位置打開（例如直接在下載的磁碟映像檔裡打開）；permission：這個帳號不能更換 App
 */
function cannotUpdate(app, near) {
  if (isWin) return null;
  if (app.includes('/AppTranslocation/')) return 'moved';
  try {
    for (const d of [path.dirname(app), app]) fs.accessSync(d, fs.constants.W_OK);
    return fs.statSync(app).dev === fs.statSync(near).dev ? null : 'moved'; // 在另一個磁碟時，沒辦法直接搬過去
  } catch (e) { return e.code === 'EROFS' ? 'moved' : 'permission'; }
}

/** 下載好之後先準備。Windows 的安裝程式不用準備；Mac 先解開、核對是同一個 App 的新版，而且這台 Mac 能用 */
async function prepareUpdate(file, dir, version) {
  if (isWin) return;
  const out = path.join(dir, 'new');
  await remove(out);
  await exec('/usr/bin/ditto', ['-xk', file, out]);
  const next = await newApp(dir);
  const read = async (key, from) => (await exec('/usr/bin/plutil', ['-extract', key, 'raw', path.join(from, 'Contents/Info.plist')])).stdout.trim();
  if (await read('CFBundleShortVersionString', next) !== version || await read('CFBundleIdentifier', next) !== 'tw.git-simple.app') throw new Error(T`不是正確的新版本`);
  const [need, have] = [await read('LSMinimumSystemVersion', next), (await exec('/usr/bin/sw_vers', ['-productVersion'])).stdout.trim()].map((v) => v.split('.').map(Number));
  if (have[0] < need[0] || (have[0] === need[0] && (have[1] ?? 0) < (need[1] ?? 0))) throw Object.assign(new Error(`macOS ${need.join('.')}`), { code: 'OLD_SYSTEM' });
  await verify(next);
}
const newApp = async (dir) => path.join(dir, 'new', (await fsp.readdir(path.join(dir, 'new'))).find((f) => f.endsWith('.app')) ?? T`沒有 App`);
const verify = (app) => exec('/usr/bin/codesign', ['--verify', '--deep', '--strict', app]);

/** 換上新版，並在目前的 App 關閉後打開新版 */
async function installUpdate(file, dir, { app, args = [] }) {
  // --updated：安裝程式會等 App 關閉、換好，再自動打開
  if (isWin) return start(file, ['--updated'], { cwd: dir });
  const next = await newApp(dir);
  await verify(next);
  const old = path.join(dir, 'old');
  await remove(old);
  fs.renameSync(app, old);
  try { fs.renameSync(next, app); } catch (e) { fs.renameSync(old, app); throw e; }
  await start('/bin/sh', ['-c', 'while kill -0 "$1" 2>/dev/null; do sleep 0.1; done; shift; exec /usr/bin/open -n "$@"', 'sh', process.pid, app, ...(args.length ? ['--args', ...args] : [])]);
}
/** 啟動另一個程式，App 關閉後它會繼續執行。沒有辦法啟動時會丟出錯誤 */
const start = (file, args, options) => new Promise((resolve, reject) => {
  const child = spawn(file, args.map(String), { detached: true, stdio: 'ignore', ...options });
  child.once('error', reject);
  child.once('spawn', () => { child.unref(); resolve(); });
});

module.exports = { isWin, trashName, isSystemFolder, folderFromArgs, isReservedName, adoptSettings, updateFile, updateDir, remove, appBundle, cannotUpdate, prepareUpdate, installUpdate };
