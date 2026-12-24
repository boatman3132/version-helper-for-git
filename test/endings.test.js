'use strict';
/** 換行格式：Windows 的 Git 會自動轉換（core.autocrlf = true）。內容沒變就不該被當成改過。 */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { git, identity, project, code } = require('./helpers');
const full = require('../src/core/full');

const crlf = (s) => s.replaceAll('\n', '\r\n');
const paths = async (p) => (await git.getState(p.dir, { full: true })).files.map((f) => [f.path, f.staged, f.unstaged]);
const text = async (p, ...args) => (await git.run(p.dir, args)).stdout;
/** 兩個分支的 a、b 內容不同；convert 決定 Git 會不會轉換換行 */
async function twoBranches(convert = 'true') {
  const p = await project(); await git.initRepo(p.dir); await git.run(p.dir, ['config', 'core.autocrlf', convert]);
  await p.write('a', '一\n二\n'); await p.write('b', '一\n二\n'); await p.write('c', 'c\n'); await p.save('起點');
  await git.createBranch(p.dir, { name: '草稿' }); await p.write('a', '一\n二\n三\n'); await p.write('b', '草稿\n'); await p.save('草稿改');
  await git.switchBranch(p.dir, { name: 'main' });
  return p;
}

describe('換行格式', { concurrency: true }, () => {
  it('別的程式只換掉換行格式時，不算修改，也不會擋住其他動作', async () => {
    const p = await twoBranches();
    assert.equal(await p.raw('a'), '一\r\n二\r\n'); await p.write('a', '一\n二\n'); await p.write('b', '一\n二\n');
    assert.match(await text(p, 'status', '--porcelain'), /M a/); // Git 自己會說改過
    assert.deepEqual((await p.state()).changes, []); assert.equal(await text(p, 'status', '--porcelain'), '');
    assert.equal(await p.raw('a'), '一\n二\n'); // 只請 Git 重新記住，不動使用者的檔案
    await git.switchBranch(p.dir, { name: '草稿' }); assert.equal(await p.read('a').then((s) => s.replaceAll('\r', '')), '一\n二\n三\n');
    await p.write('a', '一\n二\n三\n'); await git.switchBranch(p.dir, { name: 'main' }); // 沒有先讀取畫面，直接切換也可以
    await p.done();
  });
  it('真的改過內容時，照樣列出來並能儲存', async () => {
    const p = await twoBranches(); await p.write('a', '一\n改\n'); await p.write('b', '一\n二\n');
    assert.deepEqual((await p.state()).changes.map((c) => c.path), ['a']); assert.equal((await p.save('改 a')).count, 1);
    assert.equal(await text(p, 'show', 'HEAD:a'), '一\n改\n'); assert.deepEqual((await p.state()).changes, []);
    await p.done();
  });
  it('Git 沒有轉換換行時，換行格式的修改是真的修改', async () => {
    const p = await twoBranches('false'); await p.write('a', '一\r\n二\r\n');
    assert.deepEqual((await p.state()).changes.map((c) => c.path), ['a']); assert.equal((await p.save('換行')).count, 1);
    assert.equal(await text(p, 'show', 'HEAD:a'), '一\r\n二\r\n'); await p.done();
  });
  it('已暫存的內容保持原樣，只拿掉沒有差異的「未暫存」', async () => {
    const p = await twoBranches(); await p.write('a', '暫存的\n'); await full.stage(p.dir, { paths: ['a'] }); await p.write('a', crlf('暫存的\n')); await p.write('b', '一\n二\n'); await p.write('c', 'c 改\n');
    assert.deepEqual(await paths(p), [['a', 'modified', null], ['c', null, 'modified']]); assert.equal(await text(p, 'show', ':a'), '暫存的\n');
    await full.commitStaged(p.dir, { message: '只有 a', identity }); assert.deepEqual((await git.getCommit(p.dir, { sha: (await p.state()).head.sha })).files.map((f) => f.path), ['a']);
    assert.deepEqual(await paths(p), [['c', null, 'modified']]); await p.done();
  });
  it('合併到一半換了換行格式，取消時不會多移一份到垃圾桶', async () => {
    const p = await twoBranches(); await p.write('a', '主線\n'); await p.save('主線改'); assert.equal((await git.merge(p.dir, { from: '草稿', into: 'main', identity })).conflict, true);
    assert.equal(await p.raw('b'), '草稿\r\n'); await p.write('b', '草稿\n');
    const r = await git.abortMerge(p.dir, { trash: p.trash }); assert.equal(r.lost, 0); assert.deepEqual(p.trashed, []); assert.deepEqual((await p.state()).changes, []); await p.done();
  });
  it('內容和上一個版本完全一樣時，說明不用儲存，而且不會再列出來', async () => {
    const p = await twoBranches('false'); await p.write('a', '暫存\n'); await full.stage(p.dir, { paths: ['a'] }); await p.write('a', '一\n二\n'); // 完整模式加入暫存區後，又自己改回來
    await assert.rejects(p.save('沒有差別'), (e) => code('NOTHING')(e) && /和上一個版本一樣/.test(e.message)); assert.deepEqual((await p.state()).changes, []);
    await p.done();
  });
  it('很多檔案、特殊檔名與大檔案', async () => {
    const p = await project(); await git.initRepo(p.dir); await git.run(p.dir, ['config', 'core.autocrlf', 'true']);
    const names = Array.from({ length: 130 }, (_, i) => `資料 ${i}/檔案 [${i}] $名.txt`); for (const n of names) await p.write(n, `${n}\n`); await p.write('大.txt', 'x\n'.repeat(6e5)); await p.save('起點');
    await git.createBranch(p.dir, { name: '空' }); for (const n of names) fs.rmSync(path.join(p.dir, path.dirname(n)), { recursive: true }); fs.rmSync(path.join(p.dir, '大.txt')); await p.write('留', '1'); await p.save('清空'); await git.switchBranch(p.dir, { name: 'main' });
    for (const n of names) await p.write(n, `${n}\n`);
    await p.state(); assert.deepEqual((await p.state()).changes, []); // 一次最多處理 100 個，下次重新讀取時處理其餘的
    await p.done();
  });
});
