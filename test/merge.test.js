'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { git, identity, project, code } = require('./helpers');

async function forked(base, ours, theirs) {
  const p = await project(); await git.initRepo(p.dir);
  const put = async (o) => { for (const [k, v] of Object.entries(o)) v === null ? require('fs').unlinkSync(p.dir + '/' + k) : await p.write(k, v); };
  await put(base); await p.save('起點');
  await git.createBranch(p.dir, { name: '草稿' }); await put(theirs); await p.save('草稿改');
  await git.switchBranch(p.dir, { name: 'main' }); if (ours) { await put(ours); await p.save('main 改'); }
  return p;
}
const L = (m, a = 'A', z = 'Z') => `${a}\n1\n2\n3\n4\n${m}\n5\n6\n7\n8\n${z}\n`;
describe('分支與合併', { concurrency: 4 }, () => {
  it('順利合併、預覽、取消合併', async () => {
    const p = await forked({ a: '1' }, null, { b: '2' });
    const v = await git.previewMerge(p.dir, { from: '草稿', into: 'main' }); assert.deepEqual([v.commits, v.files, v.conflicts], [1, ['b'], []]);
    await git.switchBranch(p.dir, { name: '草稿' });
    assert.deepEqual(await git.merge(p.dir, { from: '草稿', into: 'main', identity }), { conflict: false, changed: true });
    assert.equal((await p.state()).branch, 'main'); assert.ok(p.has('b')); assert.equal((await p.state()).head.isMerge, true);
    assert.equal((await git.previewMerge(p.dir, { from: '草稿', into: 'main' })).commits, 0);
    assert.equal((await git.undoCommit(p.dir)).merge, true); assert.equal(p.has('b'), false);
    await p.done();
  });
  it('逐段選擇衝突', async () => {
    const p = await forked({ a: L('x') }, { a: L('我的', '我A', '我Z') }, { a: L('他的', '他A', '他Z') });
    assert.deepEqual((await git.previewMerge(p.dir, { from: '草稿', into: 'main' })).conflicts, ['a']);
    assert.equal((await git.merge(p.dir, { from: '草稿', into: 'main', identity })).conflict, true);
    let s = await p.state(); assert.equal(s.merge.label, '草稿'); assert.deepEqual(s.merge.files, [{ path: 'a', done: false }]); assert.equal(s.otherOp, false);
    const c = await git.getConflict(p.dir, { path: 'a' }); assert.equal(c.sections.filter((x) => x.type === 'conflict').length, 3);
    await assert.rejects(git.finishMerge(p.dir, { identity }), code('UNRESOLVED'));
    await git.resolveConflict(p.dir, { path: 'a', choice: 'theirs' }); assert.equal(await p.read('a'), L('他的', '他A', '他Z'));
    await git.resolveConflict(p.dir, { path: 'a', choice: 'picks', picks: ['ours', 'theirs', 'both'] });
    assert.equal(await p.read('a'), L('他的', '我A', '我Z\n他Z'));
    assert.equal((await p.state()).merge.files[0].done, true);
    await git.finishMerge(p.dir, { identity }); s = await p.state(); assert.equal(s.merge, null); assert.equal(s.changes.length, 0); assert.equal(s.head.subject, '合併「草稿」到「main」');
    await p.done();
  });
  it('中文段落也能分開選擇，且不遺漏內容', async () => {
    const T = (a, b) => `開頭\n${a}\n\n中間一\n中間二\n${b}\n結尾\n`;
    const p = await forked({ a: T('甲', '乙') }, { a: T('甲一', '乙一') }, { a: T('甲二', '乙二') });
    await git.merge(p.dir, { from: '草稿', into: 'main', identity });
    const { sections } = await git.getConflict(p.dir, { path: 'a' });
    assert.equal(sections.filter((x) => x.type === 'conflict').length, 2);
    for (const k of ['ours', 'theirs']) assert.equal(sections.map((x) => x.text ?? x[k]).join(''), k === 'ours' ? T('甲一', '乙一') : T('甲二', '乙二'));
    await git.resolveConflict(p.dir, { path: 'a', choice: 'picks', picks: ['theirs', 'ours'] }); assert.equal(await p.read('a'), T('甲二', '乙一'));
    await p.done();
  });
  it('兩份都留、一邊刪除、放棄合併回到原分支', async () => {
    const p = await forked({ 'x.docx': Buffer.from([0, 1]), d: 'd\n', e: 'e\n' }, { 'x.docx': Buffer.from([0, 2]), d: 'd2\n', e: null }, { 'x.docx': Buffer.from([0, 3]), d: null, e: 'e2\n' });
    await git.switchBranch(p.dir, { name: '草稿' });
    await git.merge(p.dir, { from: '草稿', into: 'main', identity });
    await git.abortMerge(p.dir); assert.equal((await p.state()).branch, '草稿'); assert.equal((await p.state()).changes.length, 0);
    await git.merge(p.dir, { from: '草稿', into: 'main', identity });
    assert.equal((await git.resolveConflict(p.dir, { path: 'x.docx', choice: 'both' })).copy, 'x（草稿）.docx');
    const c = await git.getConflict(p.dir, { path: 'd' }); assert.equal(c.theirs, null); assert.equal(c.sections, null);
    await git.resolveConflict(p.dir, { path: 'd', choice: 'theirs' }); await git.resolveConflict(p.dir, { path: 'e', choice: 'theirs' });
    await git.finishMerge(p.dir, { identity });
    assert.equal(p.has('d'), false); assert.equal(await p.read('e'), 'e2\n'); assert.ok(p.has('x（草稿）.docx')); assert.equal((await p.state()).changes.length, 0);
    await p.done();
  });
  it('未儲存的修改會擋下切換，但會帶到新分支', async () => {
    const p = await forked({ a: '1' }, null, { b: '2' }); await p.write('a', '改');
    await assert.rejects(git.switchBranch(p.dir, { name: '草稿' }), code('DIRTY'));
    await assert.rejects(git.merge(p.dir, { from: '草稿', into: 'main', identity }), code('DIRTY'));
    await git.createBranch(p.dir, { name: '新的 想法' }); const s = await p.state(); assert.equal(s.branch, '新的-想法'); assert.equal(s.changes.length, 1);
    await p.done();
  });
  it('改名、刪除與復原', async () => {
    const p = await forked({ a: '1' }, null, { b: '2' });
    await git.renameBranch(p.dir, { from: '草稿', to: '定稿' });
    await assert.rejects(git.deleteBranch(p.dir, { name: 'main' }), code('CURRENT'));
    await assert.rejects(git.deleteBranch(p.dir, { name: '定稿' }), code('UNMERGED'));
    const gone = await git.deleteBranch(p.dir, { name: '定稿', force: true }); assert.equal((await p.state()).branches.length, 1);
    await git.undeleteBranch(p.dir, gone); assert.equal((await p.state()).branches.length, 2);
    await assert.rejects(git.createBranch(p.dir, { name: 'MAIN' }), code('EXISTS'));
    await p.done();
  });
});

it('取消第一個版本再重新儲存後，兩個分支沒有共同起點，一樣可以合併', async () => {
  const full = require('../src/core/full');
  for (const style of ['no-ff', 'squash']) {
    const p = await project(); await git.initRepo(p.dir); await p.write('a', '1\n'); await p.save('一'); await git.createBranch(p.dir, { name: '草稿' }); await p.write('b', 'b\n'); await p.save('加 b');
    await git.switchBranch(p.dir, { name: 'main' }); await git.undoCommit(p.dir); await p.save('重新開始');
    const r = await full.mergeBranch(p.dir, { from: '草稿', into: 'main', style, identity }); assert.equal(r.conflict, false); assert.equal(await p.read('b'), 'b\n'); await p.done();
  }
});
