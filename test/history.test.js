'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { git, identity, project, code, lf } = require('./helpers');

async function three() {
  const p = await project(); await git.initRepo(p.dir);
  const shas = [];
  for (const n of ['1', '2', '3']) { await p.write('a.txt', n + '\n'); if (n === '2') await p.write('only2.txt', 'x'); if (n === '3') require('fs').unlinkSync(p.dir + '/only2.txt'); shas.push((await p.save('版本' + n)).sha); }
  return { p, shas };
}
describe('歷史', { concurrency: 4 }, () => {
  it('轉移到舊版本再回來', async () => {
    const { p, shas } = await three();
    await git.createBranch(p.dir, { name: '草稿' }); await p.write('a.txt', '草稿內容'); const d = await p.save('草稿1'); await p.write('a.txt', '草稿2'); await p.save('草稿2');
    await git.travel(p.dir, { sha: shas[1] });
    let s = await p.state(); assert.equal(s.traveling, true); assert.equal(s.returnBranch, '草稿'); assert.equal(await p.read('only2.txt'), 'x');
    await git.travel(p.dir, { sha: d.sha }); assert.equal(await p.read('a.txt'), '草稿內容');
    await assert.rejects(git.sync(p.dir, { identity }), code('TRAVELING'));
    await p.write('a.txt', '改'); await assert.rejects(git.returnToLatest(p.dir), code('DIRTY'));
    await assert.rejects(p.save('x'), code('TRAVELING'));
    await git.createBranch(p.dir, { name: '從舊版開始' }); await p.save('可以存了');
    await git.travel(p.dir, { sha: shas[0] }); await git.returnToLatest(p.dir);
    s = await p.state(); assert.equal(s.branch, '從舊版開始'); assert.equal(await p.read('a.txt'), '改');
    assert.equal((await git.travel(p.dir, { sha: shas[2] })).branch, 'main');
    await p.done();
  });
  it('恢復舊版本會新增一個版本，不刪歷史', async () => {
    const { p, shas } = await three();
    await git.restoreVersion(p.dir, { sha: shas[1], identity });
    assert.equal(await p.read('a.txt'), '2\n'); assert.equal(await p.read('only2.txt'), 'x');
    const s = await p.state(); assert.match(s.head.subject, /恢復成 .*版本2/); assert.equal(s.changes.length, 0);
    assert.equal((await git.getLog(p.dir)).commits.length, 4);
    await assert.rejects(git.restoreVersion(p.dir, { sha: shas[1], identity }), code('SAME'));
    await p.done();
  });
  it('重新存檔但內容沒變的檔案，不會擋住恢復與轉移', async () => {
    const { p, shas } = await three(); const fs = require('fs'); const touch = () => { const t = new Date(Date.now() - 6e4 * Math.ceil(Math.random() * 50)); fs.utimesSync(p.dir + '/a.txt', t, t); };
    touch(); await git.restoreVersion(p.dir, { sha: shas[0], identity }); assert.equal(await p.read('a.txt'), '1\n');
    touch(); await git.travel(p.dir, { sha: shas[1] }); touch(); await git.returnToLatest(p.dir); assert.equal(await p.read('a.txt'), '1\n');
    await p.done();
  });
  it('取消唯一的版本後，要先儲存第一個版本，才能恢復其他分支上的版本', async () => {
    const p = await project(); await git.initRepo(p.dir); await p.write('a.txt', '1\n'); await p.save('起點');
    await git.createBranch(p.dir, { name: '草稿' }); await p.write('a.txt', '2\n'); const b = await p.save('草稿改');
    await git.switchBranch(p.dir, { name: 'main' }); await git.undoCommit(p.dir);
    await assert.rejects(git.restoreVersion(p.dir, { sha: b.sha, identity }), code('UNBORN')); assert.equal(await p.read('a.txt'), '1\n');
    await git.discard(p.dir, { trash: p.trash }); await assert.rejects(git.restoreVersion(p.dir, { sha: b.sha, identity }), code('UNBORN'));
    await p.write('b.txt', 'x\n'); await p.save('重新開始'); await git.restoreVersion(p.dir, { sha: b.sha, identity }); assert.equal(await p.read('a.txt'), '2\n');
    await p.done();
  });
  it('不會蓋掉被忽略的檔案', async () => {
    const p = await project(); await git.initRepo(p.dir);
    await p.write('big.bin', '舊'); const a = await p.save('1'); require('fs').unlinkSync(p.dir + '/big.bin'); await p.save('2');
    await git.ignore(p.dir, { path: 'big.bin', scope: 'file' }); await p.save('3'); await p.write('big.bin', '很重要沒存過');
    await assert.rejects(git.travel(p.dir, { sha: a.sha }), code('CLOBBER'));
    await assert.rejects(git.restoreVersion(p.dir, { sha: a.sha, identity }), code('CLOBBER'));
    assert.equal(await p.read('big.bin'), '很重要沒存過');
    await p.done();
  });
  it('修改內容、圖片、Big5、二進位與匯出', async () => {
    const { p, shas } = await three();
    const c = await git.getCommit(p.dir, { sha: shas[1] }); assert.deepEqual(c.files.map((f) => f.kind), ['modified', 'new']);
    const d = await git.getDiff(p.dir, { sha: shas[1], path: 'a.txt' }); assert.deepEqual(d.lines.map((l) => l.t + (l.text ?? '')), ['@', '-1', '+2']);
    assert.equal((await git.getCommit(p.dir, { sha: shas[0] })).files[0].kind, 'new');
    await p.write('新.txt', '甲\n乙'); assert.deepEqual((await git.getDiff(p.dir, { path: '新.txt' })).lines.map((l) => l.t), ['@', '+', '+']);
    await p.write('b5.txt', Buffer.from([0xa4, 0xa4, 0xa4, 0xe5, 0x0a])); assert.equal((await git.getDiff(p.dir, { path: 'b5.txt' })).lines[1].text, '中文');
    await p.write('x.docx', Buffer.from([0, 1, 2])); assert.equal((await git.getDiff(p.dir, { path: 'x.docx' })).kind, 'binary');
    await p.write('x.png', Buffer.from([0, 1, 2])); assert.match((await git.getDiff(p.dir, { path: 'x.png' })).afterImage, /^data:image\/png/);
    assert.equal(lf(await git.readOldFile(p.dir, { sha: shas[0], path: 'a.txt' })), '1\n');
    await assert.rejects(git.getDiff(p.dir, { path: '../../etc/passwd' }), code('BAD_PATH'));
    await p.done();
  });
  it('標籤', async () => {
    const { p, shas } = await three();
    await git.addTag(p.dir, { name: '客戶 確認版', sha: shas[1], identity });
    assert.deepEqual((await p.state()).tags, [{ name: '客戶-確認版', sha: shas[1] }]);
    await assert.rejects(git.addTag(p.dir, { name: '客戶 確認版', sha: shas[0], identity }), code('EXISTS'));
    await git.deleteTag(p.dir, { name: '客戶-確認版' }); assert.equal((await p.state()).tags.length, 0);
    await p.done();
  });
});
