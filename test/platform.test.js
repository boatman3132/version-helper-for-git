'use strict';
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const p = require('../src/core/platform');
const { git, project, code } = require('./helpers');

it('系統資料夾判斷（Mac 與 Windows）', () => {
  const win = (d) => p.isSystemFolder(d, 'C:\\Users\\小明', 'win32');
  for (const d of ['C:\\', 'D:\\', 'C:\\Windows', 'C:\\windows\\System32', 'C:\\Program Files\\x', 'C:\\Users', 'c:\\users\\小明']) assert.equal(win(d), true, d);
  for (const d of ['D:\\照片', 'C:\\專案', 'C:\\Users\\小明\\Documents', 'C:\\Users\\小明\\Documents\\企劃']) assert.equal(win(d), false, d);
  const mac = (d) => p.isSystemFolder(d, '/Users/ming', 'darwin');
  for (const d of ['/', '/Users', '/Applications', '/Users/ming']) assert.equal(mac(d), true, d);
  assert.equal(mac('/Users/ming/Documents/a'), false);
});
it('Windows 右鍵開啟資料夾的參數', () => {
  const has = (...ok) => (d) => ok.includes(d);
  assert.equal(p.folderFromArgs(['app.exe', '--flag', 'D:\\我的 專案'], has('D:\\我的 專案')), 'D:\\我的 專案');
  assert.equal(p.folderFromArgs(['app.exe', 'D:"'], has('D:\\')), 'D:\\');
  assert.equal(p.folderFromArgs(['app.exe', '--x'], () => true), null);
});
it('換成新名稱的 App 時，帶入原本的設定', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-')); const [from, to] = [path.join(dir, 'Git簡易版/settings.json'), path.join(dir, '版本小幫手 for Git/settings.json')];
  assert.equal(p.adoptSettings(from, to), false); assert.equal(fs.existsSync(to), false); // 第一次使用
  fs.mkdirSync(path.dirname(from)); fs.writeFileSync(from, '{"mode":"full"}'); assert.equal(p.adoptSettings(from, to), true); assert.equal(fs.readFileSync(to, 'utf8'), '{"mode":"full"}');
  fs.writeFileSync(to, '{"mode":"simple"}'); assert.equal(p.adoptSettings(from, to), false); assert.equal(fs.readFileSync(to, 'utf8'), '{"mode":"simple"}'); // 已經有新的設定時不覆蓋
  fs.rmSync(dir, { recursive: true });
});
it('擋下 Windows 不能用的名稱，以及使用中的檔案', async () => {
  const pr = await project(); await git.initRepo(pr.dir); await pr.write('報告.docx', '1'); const a = await pr.save('1'); await pr.write('報告.docx', '2'); await pr.save('2');
  await assert.rejects(git.createBranch(pr.dir, { name: 'CON' }), code('BAD_NAME')); await assert.rejects(git.createBranch(pr.dir, { name: 'a/nul.txt' }), code('BAD_NAME'));
  await git.ensureNotInUse(pr.dir, a.sha, { always: true });
  fs.chmodSync(pr.dir + '/報告.docx', 0o444); // 以唯讀模擬 Windows 的鎖定
  await assert.rejects(git.ensureNotInUse(pr.dir, a.sha, { always: true }), code('IN_USE'));
  await pr.done();
});
