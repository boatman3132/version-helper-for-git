'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { git, identity, project, code } = require('./helpers');

describe('基本操作', { concurrency: 4 }, () => {
  it('在有中文和空格的資料夾建立 main，只儲存勾選的檔案', async () => {
    const odd = process.platform === 'win32' ? '[a].txt' : '[a]*.txt'; // Windows 的檔名不能有星號
    const p = await project();
    await p.write('報告 初稿.txt', '一\n'); await p.write('b.txt', 'b'); await p.write('.DS_Store', 'x'); await p.write(odd, 's');
    assert.equal((await p.state()).isRepo, false);
    await git.initRepo(p.dir);
    let s = await p.state();
    assert.equal(s.branch, 'main'); assert.equal(s.head, null);
    assert.deepEqual(s.changes.map((c) => c.path).sort(), [odd, 'b.txt', '報告 初稿.txt'].sort());
    await assert.rejects(git.createBranch(p.dir, { name: 'x' }), code('UNBORN'));
    await p.save('# 第一版', ['報告 初稿.txt', odd]);
    s = await p.state();
    assert.equal(s.head.subject, '# 第一版');
    assert.deepEqual(s.changes.map((c) => c.path), ['b.txt']);
    await p.done();
  });
  it('自動產生說明，也能辨識新增、修改、刪除', async () => {
    const p = await project(); await git.initRepo(p.dir);
    await p.write('a.txt', 'a'); await p.write('b.txt', 'b'); await p.save('');
    assert.equal((await p.state()).head.subject, '新增 a.txt、b.txt');
    await p.write('a.txt', 'a2'); await p.write('c.txt', 'c'); require('fs').unlinkSync(path.join(p.dir, 'b.txt'));
    assert.deepEqual((await p.state()).changes.map((c) => c.kind), ['modified', 'deleted', 'new']);
    await p.done();
  });
  it('放棄修改會先移到垃圾桶，並還原檔案', async () => {
    const p = await project(); await git.initRepo(p.dir);
    await p.write('a.txt', 'a'); await p.write('d/b.txt', 'b'); await p.save('1');
    await p.write('a.txt', '改壞'); await p.write('new/n.txt', 'n'); require('fs').unlinkSync(path.join(p.dir, 'd/b.txt'));
    await git.discard(p.dir, { trash: p.trash });
    assert.equal(await p.read('a.txt'), 'a'); assert.equal(await p.read('d/b.txt'), 'b'); assert.equal(p.has('new'), false);
    assert.equal(require('fs').readFileSync(path.join(p.trashed[0], 'a.txt'), 'utf8'), '改壞');
    assert.equal((await p.state()).changes.length, 0);
    await p.write('a.txt', '再改');
    await assert.rejects(git.discard(p.dir, { trash: async () => { throw new Error('x'); } }), code('TRASH'));
    assert.equal(await p.read('a.txt'), '再改');
    await p.done();
  });
  it('取消上一次提交會保留檔案（含第一個版本）', async () => {
    const p = await project(); await git.initRepo(p.dir);
    await p.write('a.txt', '1'); await p.save('一'); await p.write('a.txt', '2'); await p.save('二');
    assert.equal((await git.undoCommit(p.dir)).message, '二');
    assert.equal(await p.read('a.txt'), '2'); assert.equal((await p.state()).changes.length, 1);
    await git.undoCommit(p.dir);
    const s = await p.state(); assert.equal(s.head, null); assert.equal(s.changes[0].kind, 'new'); assert.equal(await p.read('a.txt'), '2');
    await p.done();
  });
  it('忽略檔案、類型與資料夾，並能取消忽略', async () => {
    const p = await project(); await git.initRepo(p.dir);
    await p.write('片[1].mp4', 'x'); await p.write('tmp/a', 'x'); await p.write('k#.log', 'x'); await p.write('留.txt', 'x');
    await git.ignore(p.dir, { path: '片[1].mp4', scope: 'file' }); await git.ignore(p.dir, { path: 'tmp/a', scope: 'folder' }); await git.ignore(p.dir, { path: 'k#.log', scope: 'ext' });
    assert.deepEqual((await p.state()).changes.map((c) => c.path).sort(), ['.gitignore', '留.txt'].sort());
    const [rule] = await git.getIgnored(p.dir); await git.unignore(p.dir, { rule });
    assert.ok((await p.state()).changes.some((c) => c.path === '片[1].mp4'));
    await p.done();
  });
  it('子資料夾、巢狀專案與系統資料夾的保護', async () => {
    const p = await project(); await git.initRepo(p.dir); await p.write('sub/a.txt', 'a'); await p.save('1');
    assert.equal((await git.inspectFolder(path.join(p.dir, 'sub'))).parent, p.dir);
    await p.write('inner/x.txt', 'x'); await git.run(path.join(p.dir, 'inner'), ['init', '-q']);
    assert.deepEqual((await p.state()).changes.map((c) => c.kind), ['nested']);
    await assert.rejects(p.save('x'), code('NOTHING'));
    await assert.rejects(git.initRepo(require('os').homedir()), (e) => ['SYSTEM_FOLDER'].includes(e.code));
    await p.done();
  });
  it('沒有名字時會要求輸入', async () => {
    const p = await project(); await git.initRepo(p.dir); await p.write('a', 'a');
    await git.run(p.dir, ['config', 'user.name', '']);
    await assert.rejects(git.commit(p.dir, { message: 'x' }), code('IDENTITY'));
    await p.done();
  });
  it('名稱自動整理', () => {
    assert.equal(git.cleanName('  我的 新草稿 '), '我的-新草稿');
    assert.equal(git.cleanName('--a..b~^:?*[c]@{.lock'), 'a.bc');
    assert.equal(git.cleanName('???'), '');
    assert.equal(git.cloudName('我的 project!'), 'project');
  });
});
