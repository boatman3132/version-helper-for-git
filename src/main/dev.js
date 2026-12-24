'use strict';
/**
 * 測試模式（雙擊「開啟測試版.command」時使用，正式安裝的 App 不會啟用）。
 * 程式一有修改就自動更新：畫面直接重新載入，核心程式則自動重開，並回到原本的資料夾。
 */
const { app, shell } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const enabled = !app.isPackaged && process.env.GIT_SIMPLE_DEV === '1';
const root = path.join(__dirname, '../..');
const src = path.join(root, 'src');
const logFile = path.join(root, '測試紀錄.log');

/** 設定與已安裝的 App 分開，兩個可以同時開著 */
function prepare() {
  if (enabled && !app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', path.join(app.getPath('appData'), '版本小幫手 for Git 測試模式'));
}

/** 檔案改到一半、還有語法錯誤時先不更新 */
function broken(files) {
  for (const f of files) {
    try {
      const text = fs.readFileSync(path.join(src, f), 'utf8');
      if (f.endsWith('.js')) new vm.Script(`(function(){${text}\n})`, { filename: f });
      if (f.endsWith('.json')) JSON.parse(text);
    } catch (e) { return e; }
  }
  return null;
}

/** getWindow、getFolder 取得目前狀態；setFolder 指定重新載入後要開啟的資料夾；idle 等手上的 Git 動作做完 */
function watch({ getWindow, getFolder, setFolder, idle }) {
  if (!enabled) return;
  const changed = new Set();
  let timer;
  const apply = async () => {
    const files = [...changed].filter((f) => fs.existsSync(path.join(src, f)));
    const error = broken(files);
    if (error) return console.log(`[測試模式] 程式還沒改完，先不更新：${error.message}`);
    changed.clear();
    if (!files.length) return;
    await idle();
    if (files.every((f) => f.startsWith('renderer'))) {
      console.log('[測試模式] 已更新畫面', files.join(', '));
      setFolder(getFolder());
      getWindow()?.webContents.reloadIgnoringCache();
      return;
    }
    console.log('[測試模式] 重新啟動', files.join(', '));
    app.releaseSingleInstanceLock();
    spawn(process.execPath, process.argv.slice(1), { cwd: process.cwd(), detached: true, stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, GIT_SIMPLE_OPEN: getFolder() ?? '' } }).unref();
    app.quit();
  };
  fs.watch(src, { recursive: true }, (_e, f) => {
    if (!f || !/\.(js|json|css|html)$/.test(f)) return;
    changed.add(f);
    clearTimeout(timer);
    timer = setTimeout(apply, 400);
  });
}

/** 把畫面上的錯誤也寫進測試紀錄 */
function attach(win) {
  if (!enabled) return;
  win.on('page-title-updated', (e) => e.preventDefault());
  win.setTitle('版本小幫手 for Git（測試模式）');
  win.webContents.on('console-message', (e) => { if (['warning', 'error'].includes(e.level)) console.log(`[畫面] ${e.message}（${path.basename(e.sourceId ?? '')}:${e.lineNumber}）`); });
  win.webContents.on('render-process-gone', (_e, d) => console.log('[畫面] 意外結束', d.reason));
}

/** 假裝 GitHub 上有新版本，用來看更新時的畫面。不會連到 GitHub，也不會真的更換 App */
async function pretend(check) {
  const { serve } = require(path.join(root, 'test/fake-release'));
  process.env.GIT_SIMPLE_UPDATE = (await serve({ size: 20e6, seconds: 8 })).url;
  check();
}

const menu = (getWindow, checkUpdate) => (enabled ? [{ label: '測試', submenu: [
  { label: '模擬有新版本', click: () => pretend(checkUpdate) },
  { label: '打開測試紀錄', click: () => shell.openPath(logFile) },
  { label: '檢查畫面（開發者工具）', accelerator: 'Alt+CmdOrCtrl+I', click: () => getWindow()?.webContents.toggleDevTools() },
] }] : []);

const log = (method, err) => { if (enabled) console.log(`[${new Date().toLocaleTimeString('zh-TW', { hour12: false })}] ${method} 沒有完成：${err.message}`, err.code ?? '', typeof err.data === 'string' ? `\n${err.data}` : ''); };

module.exports = { enabled, prepare, watch, attach, menu, log };
