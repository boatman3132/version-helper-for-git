'use strict';
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
// 測試不受這台電腦的個人 Git 設定影響
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-home-'));
Object.assign(process.env, { HOME: home, USERPROFILE: home }); delete process.env.XDG_CONFIG_HOME; delete process.env.EMAIL;
process.on('exit', () => fs.rmSync(home, { recursive: true, force: true }));
// LIKE_WINDOWS=1：套用 Windows 內建 Git 的預設值（文字檔會自動換成 CRLF），在 Mac 上先抓出只有 Windows 會遇到的問題
const likeWindows = process.env.LIKE_WINDOWS === '1';
// useConfigOnly：不讓 Git 從電腦名稱推算信箱。很多電腦推算不出來，但 Mac 常常可以，忘記帶入名字的動作就不會被發現
fs.writeFileSync(path.join(home, '.gitconfig'), '[user]\n\tuseConfigOnly = true\n');
if (likeWindows) fs.appendFileSync(path.join(home, '.gitconfig'), '[core]\n\tautocrlf = true\n\tsymlinks = false\n[rebase]\n\tautosquash = true\n');
/** 不管換行格式，只比較內容 */
const lf = (s) => (likeWindows || process.platform === 'win32' ? String(s).replaceAll('\r\n', '\n') : String(s));
const git = require('../src/core/git');
const identity = { name: '測試者', email: 't@example.invalid' };

async function project(name = '我的 專案') {
  const root = await fsp.realpath(await fsp.mkdtemp(path.join(os.tmpdir(), 'gs-')));
  const dir = path.join(root, name);
  await fsp.mkdir(dir);
  const write = async (p, c) => { await fsp.mkdir(path.dirname(path.join(dir, p)), { recursive: true }); await fsp.writeFile(path.join(dir, p), c); };
  const raw = (p) => fsp.readFile(path.join(dir, p), 'utf8');
  const read = async (p) => lf(await raw(p));
  const resave = async (p) => { const f = path.join(dir, p); const at = new Date(Date.now() + 5000); await fsp.writeFile(f, await fsp.readFile(f)); await fsp.utimes(f, at, at); }; // 重新存檔，內容不變
  const has = (p) => fs.existsSync(path.join(dir, p));
  const save = (message, paths) => git.commit(dir, { message, paths, identity });
  const trashed = [];
  const trash = async (p) => { const to = path.join(root, 'trash' + trashed.length); await fsp.rename(p, to); trashed.push(to); };
  return { root, dir, write, read, raw, resave, has, save, trash, trashed, state: () => git.getState(dir), done: () => fsp.rm(root, { recursive: true, force: true }) };
}
const code = (c) => (e) => { if (e.code !== c) throw e; return true; };
module.exports = { git, identity, project, code, lf, home };
