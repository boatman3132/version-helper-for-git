'use strict';
/** Mac 與 Windows 不同的地方集中在這裡，其他程式兩邊完全共用。 */
const fs = require('node:fs');
const path = require('node:path');

const isWin = process.platform === 'win32';
const TRASH = isWin ? '資源回收筒' : '垃圾桶';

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

module.exports = { isWin, TRASH, isSystemFolder, folderFromArgs, isReservedName, adoptSettings };
