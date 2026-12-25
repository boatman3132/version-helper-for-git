'use strict';
/** 完整 Git 模式的核心測試 */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const full = require('../src/core/full');
const { git, identity, project, code } = require('./helpers');

const L = (m, a = 'A', z = 'Z') => `${a}\n1\n2\n3\n4\n5\n6\n7\n8\n${m}\n10\n11\n12\n13\n14\n15\n16\n17\n${z}\n`;
const subjects = async (p, ref = 'HEAD') => (await git.run(p.dir, ['log', '--format=%s', ref])).stdout.trim().split('\n');
const show = async (p, spec) => (await git.run(p.dir, ['show', spec])).stdout;
const state = (p) => git.getState(p.dir, { full: true });
const staged = async (p) => (await state(p)).files.filter((f) => f.staged).map((f) => `${f.staged} ${f.path}`);
const unstaged = async (p) => (await state(p)).files.filter((f) => f.unstaged).map((f) => `${f.unstaged} ${f.path}`);

/** main：起點 → main 改；草稿：起點 → 草稿 1 → 草稿 2 */
async function forked({ base = { a: L('x') }, main, draft }) {
  const p = await project(); await git.initRepo(p.dir);
  const put = async (o) => { for (const [k, v] of Object.entries(o)) v === null ? fs.unlinkSync(path.join(p.dir, k)) : await p.write(k, v); };
  await put(base); const first = (await p.save('起點')).sha;
  await git.createBranch(p.dir, { name: '草稿' });
  const drafts = [];
  for (const [i, d] of draft.entries()) { await put(d); drafts.push((await p.save(`草稿 ${i + 1}`)).sha); }
  await git.switchBranch(p.dir, { name: 'main' });
  let tip = first;
  if (main) { await put(main); tip = (await p.save('main 改')).sha; }
  return { p, first, drafts, tip };
}

describe('完整模式：暫存區', { concurrency: 4 }, () => {
  it('逐檔加入、移出，只提交暫存區的內容', async () => {
    const p = await project(); await git.initRepo(p.dir);
    await p.write('一 二.txt', '1'); await p.write('[b].txt', '2');
    assert.equal((await full.stage(p.dir, { paths: ['一 二.txt', '[b].txt'] })).count, 2);
    assert.equal((await full.unstage(p.dir, { paths: ['[b].txt'] })).count, 1); // 還沒有任何提交時也能移出
    assert.deepEqual([await staged(p), await unstaged(p)], [['new 一 二.txt'], ['new [b].txt']]);
    const r = await full.commitStaged(p.dir, { message: '', identity }); assert.equal(r.count, 1); assert.equal(r.before, null);
    assert.deepEqual(await subjects(p), ['新增 一 二.txt']); assert.deepEqual(await unstaged(p), ['new [b].txt']);
    await assert.rejects(full.commitStaged(p.dir, { message: 'x', identity }), code('NOTHING'));
    // 暫存之後又修改：兩邊都會出現，提交的是暫存的那一份
    await p.write('一 二.txt', '暫存的'); await full.stage(p.dir, { paths: ['一 二.txt'] }); await p.write('一 二.txt', '後來的');
    assert.deepEqual([await staged(p), await unstaged(p)], [['modified 一 二.txt'], ['new [b].txt', 'modified 一 二.txt']]);
    await full.commitStaged(p.dir, { message: '二', identity }); assert.equal(await show(p, 'HEAD:一 二.txt'), '暫存的'); assert.equal(await p.read('一 二.txt'), '後來的');
    // 加入後又刪掉的新檔案仍然看得到，也能移出
    await full.stage(p.dir, { paths: ['[b].txt'] }); fs.unlinkSync(path.join(p.dir, '[b].txt'));
    assert.deepEqual(await staged(p), ['new [b].txt']); await full.unstage(p.dir, { paths: ['[b].txt'] }); assert.deepEqual(await staged(p), []);
    await p.done();
  });
  it('逐段加入與移出，內容完全正確', async () => {
    const p = await project(); await git.initRepo(p.dir);
    const same = (a, b, c) => Array.from({ length: 3 }, (_, i) => `同\n同\n同\n同\n${[a, b, c][i]}\n同\n同\n同\n同\n`).join('') + '沒有換行結尾';
    await p.write('a.txt', same('甲', '甲', '甲')); await p.save('1');
    await p.write('a.txt', same('甲', '乙', '丙\n多一行'));
    let d = await git.getDiff(p.dir, { path: 'a.txt', side: 'unstaged' });
    let ids = d.lines.filter((l) => l.t === '@').map((l) => l.hunk); assert.equal(ids.length, 2); assert.ok(ids.every(Boolean));
    await full.moveHunk(p.dir, { path: 'a.txt', id: ids[1], side: 'unstaged' }); // 只加入後面那一段
    assert.equal(await show(p, ':a.txt'), same('甲', '甲', '丙\n多一行'));
    await assert.rejects(full.moveHunk(p.dir, { path: 'a.txt', id: ids[1], side: 'unstaged' }), code('STALE'));
    [ids] = [(await git.getDiff(p.dir, { path: 'a.txt', side: 'unstaged' })).lines.filter((l) => l.t === '@').map((l) => l.hunk)];
    await full.moveHunk(p.dir, { path: 'a.txt', id: ids[0], side: 'unstaged' }); assert.deepEqual(await unstaged(p), []);
    d = await git.getDiff(p.dir, { path: 'a.txt', side: 'staged' }); ids = d.lines.filter((l) => l.t === '@').map((l) => l.hunk);
    await full.moveHunk(p.dir, { path: 'a.txt', id: ids[1], side: 'staged' }); // 只移出後面那一段
    assert.equal(await show(p, ':a.txt'), same('甲', '乙', '甲')); assert.equal(await p.read('a.txt'), same('甲', '乙', '丙\n多一行'));
    await p.done();
  });
  it('Windows 的換行方式（CRLF）與 Big5 檔案也能逐段加入', async () => {
    const p = await project(); await git.initRepo(p.dir); await git.run(p.dir, ['config', 'core.autocrlf', 'true']); await git.run(p.dir, ['config', 'diff.noprefix', 'true']);
    const crlf = (s) => s.replace(/\n/g, '\r\n');
    await p.write('w.txt', crlf(L('舊', '頭', '尾'))); await p.save('1');
    await p.write('w.txt', crlf(L('舊', '新頭', '新尾')));
    const ids = (await git.getDiff(p.dir, { path: 'w.txt', side: 'unstaged' })).lines.filter((l) => l.t === '@').map((l) => l.hunk); assert.equal(ids.length, 2);
    await full.moveHunk(p.dir, { path: 'w.txt', id: ids[1], side: 'unstaged' });
    assert.equal(await show(p, ':w.txt'), L('舊', '頭', '新尾')); assert.equal(await p.raw('w.txt'), crlf(L('舊', '新頭', '新尾')));
    const zhong = Buffer.from([0xa4, 0xa4]); const big = (n, z) => Buffer.concat([Buffer.from(`${n}\n`), zhong, Buffer.from(`\n1\n2\n3\n4\n5\n6\n7\n8\n${z}\n`)]);
    await p.write('b5.txt', big('a', 'z')); await full.stage(p.dir, {}); await full.commitStaged(p.dir, { message: '2', identity });
    await p.write('b5.txt', big('b', 'y')); const [one] = (await git.getDiff(p.dir, { path: 'b5.txt', side: 'unstaged' })).lines.filter((l) => l.t === '@');
    await full.moveHunk(p.dir, { path: 'b5.txt', id: one.hunk, side: 'unstaged' });
    assert.equal((await git.run(p.dir, ['show', ':b5.txt'], { binary: true })).stdout.equals(big('b', 'z')), true);
    await p.done();
  });
  it('放棄未暫存的修改時，已暫存的內容不受影響', async () => {
    const p = await project(); await git.initRepo(p.dir); await p.write('a', '1'); await p.write('b', '1'); await p.write('d/c', '1'); await p.save('1');
    await p.write('a', '暫存'); await p.write('b', '暫存'); await full.stage(p.dir, {}); await p.write('a', '再改'); await p.write('新/檔', 'n'); fs.unlinkSync(path.join(p.dir, 'd/c'));
    await full.discardFiles(p.dir, { paths: ['a', '新/檔', 'd/c'], trash: p.trash });
    assert.equal(await p.read('a'), '暫存'); assert.equal(await p.read('d/c'), '1'); assert.equal(p.has('新'), false); assert.deepEqual(await staged(p), ['modified a', 'modified b']);
    assert.equal(fs.readFileSync(path.join(p.trashed[0], 'a'), 'utf8'), '再改'); assert.equal(fs.readFileSync(path.join(p.trashed[0], '新/檔'), 'utf8'), 'n');
    await p.done();
  });
  it('併入上一個提交（Amend），並能復原', async () => {
    const p = await project(); await git.initRepo(p.dir); await p.write('a', '1'); await p.save('第一個');
    await git.run(p.dir, ['commit', '-q', '--amend', '--no-edit', '--author=原作者 <o@example.invalid>'], { env: { GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: 'x@x' } });
    await p.write('b', '1'); await full.stage(p.dir, {});
    const r = await full.commitStaged(p.dir, { amend: true, identity }); // 沒填說明就沿用原本的
    assert.deepEqual(await subjects(p), ['第一個']); assert.equal(await show(p, 'HEAD:b'), '1'); assert.equal((await git.getCommit(p.dir, { sha: r.after })).author, '原作者');
    await full.undoMove(p.dir, { ...r, mode: 'soft' }); assert.deepEqual(await staged(p), ['new b']);
    await full.commitStaged(p.dir, { amend: true, message: '改過說明', identity }); assert.deepEqual(await subjects(p), ['改過說明']);
    // 併入之後等於什麼都沒改：說明原因，不動到任何東西
    await p.write('b', '2'); await p.save('改 b'); await p.write('b', '1'); await full.stage(p.dir, {});
    await assert.rejects(full.commitStaged(p.dir, { amend: true, identity }), (e) => e.code === 'EMPTY' && /取消這次提交/.test(e.message)); assert.deepEqual(await staged(p), ['modified b']); assert.deepEqual(await subjects(p), ['改 b', '改過說明']);
    await p.done();
  });
});

describe('完整模式：暫時收起', { concurrency: 4 }, () => {
  it('收起、查看、放回，新檔案和暫存狀態都還原', async () => {
    const p = await project(); await git.initRepo(p.dir); await assert.rejects(full.stashSave(p.dir, { identity }), code('UNBORN'));
    await p.write('a', '1'); await p.write('b', '1'); await p.save('1'); await assert.rejects(full.stashSave(p.dir, { identity }), code('NOTHING'));
    await p.write('a', '暫存的'); await full.stage(p.dir, {}); await p.write('b', '沒暫存'); await p.write('新 資料/新.txt', 'n'); await p.write('inner/x', 'x'); await git.run(path.join(p.dir, 'inner'), ['init', '-q']);
    const { sha } = await full.stashSave(p.dir, { message: '做到一半: 封面', identity });
    let s = await state(p); assert.deepEqual(s.files.map((f) => f.kind), ['nested']); assert.equal(p.has('新 資料'), false); assert.equal(await p.read('a'), '1');
    assert.deepEqual(s.stashes.map((x) => [x.message, x.branch]), [['做到一半: 封面', 'main']]);
    const v = await full.getStash(p.dir, { sha }); assert.deepEqual(v.files.map((f) => `${f.kind} ${f.path}`).sort(), ['modified a', 'modified b', 'new 新 資料/新.txt']);
    assert.equal((await git.getDiff(p.dir, v.files.find((f) => f.kind === 'new'))).lines.at(-1).text, 'n');
    await full.stashApply(p.dir, { sha, identity }); assert.deepEqual(await staged(p), ['modified a']); assert.deepEqual((await unstaged(p)).sort(), ['modified b', 'nested inner/', 'new 新 資料/新.txt']); assert.equal((await state(p)).stashes.length, 1);
    await assert.rejects(full.stashApply(p.dir, { sha, identity }), code('DIRTY'));
    await full.stashSave(p.dir, { identity }); s = await state(p); assert.deepEqual(s.stashes.map((x) => x.message), ['更新 新.txt、a 等 3 個檔案', '做到一半: 封面']); // 沒填說明時自動產生
    await full.stashApply(p.dir, { sha: s.stashes[0].sha, drop: true, identity }); assert.equal((await state(p)).stashes.length, 1); assert.equal(await p.read('新 資料/新.txt'), 'n');
    await p.done();
  });
  it('只收起已有的檔案、刪除後復原、不蓋掉同名檔案', async () => {
    const p = await project(); await git.initRepo(p.dir); await p.write('a', '1'); await p.save('1');
    await p.write('a', '2'); await p.write('n', '新'); await full.stashSave(p.dir, { untracked: false, identity }); assert.ok(p.has('n')); assert.equal(await p.read('a'), '1');
    const { sha } = await full.stashSave(p.dir, { message: '新檔', identity }); await p.write('n', '別的內容');
    await assert.rejects(full.stashApply(p.dir, { sha, identity }), code('CLOBBER')); assert.equal(await p.read('n'), '別的內容');
    const gone = await full.stashDrop(p.dir, { sha }); assert.equal((await state(p)).stashes.length, 1); await full.stashRestore(p.dir, gone); assert.equal((await state(p)).stashes[0].message, '新檔');
    await assert.rejects(full.stashDrop(p.dir, { sha: '0'.repeat(40) }), code('NO_STASH'));
    await p.done();
  });
  it('放回時衝突：可以取消，也可以選好後完成', async () => {
    const p = await project(); await git.initRepo(p.dir); await p.write('a', L('x')); await p.write('b', '1'); await p.save('1');
    await p.write('a', L('收起的')); await p.write('b', '收起的 b'); await p.write('新', 'n'); const { sha } = await full.stashSave(p.dir, { message: '封面', identity });
    await p.write('a', L('後來的')); await p.save('2');
    assert.equal((await full.stashApply(p.dir, { sha, drop: true, identity })).conflict, true);
    let s = await state(p); assert.equal(s.op.type, 'stash'); assert.equal(s.op.ours, 'main'); assert.equal(s.op.theirs, '封面'); assert.deepEqual(s.op.files, [{ path: 'a', done: false }]); assert.equal(s.stashes.length, 1);
    await assert.rejects(git.switchBranch(p.dir, { name: 'main' }).then(() => git.createBranch(p.dir, { name: 'x' })), code('MERGING')); await assert.rejects(p.save('x'), code('MERGING'));
    await full.abortOp(p.dir); s = await state(p); assert.equal(s.op, null); assert.equal(s.files.length, 0); assert.equal(await p.read('a'), L('後來的')); assert.equal(s.stashes.length, 1);
    await full.stashApply(p.dir, { sha, identity }); await git.resolveConflict(p.dir, { path: 'a', choice: 'theirs' });
    s = await state(p); assert.equal(s.op.type, 'stash'); assert.deepEqual(s.op.files, [{ path: 'a', done: true }]);
    await full.continueOp(p.dir, { identity }); s = await state(p); assert.equal(s.op, null); assert.equal(await p.read('a'), L('收起的')); assert.equal(await p.read('b'), '收起的 b'); assert.ok(p.has('新'));
    await p.done();
  });
});

describe('完整模式：套用、抵銷、退回', { concurrency: 4 }, () => {
  it('套用別的分支的提交，保留原作者，並能復原', async () => {
    const { p, drafts, tip } = await forked({ main: { c: 'c' }, draft: [{ b: '2' }, { d: '3' }] });
    const r = await full.cherryPick(p.dir, { sha: drafts[1], identity: { name: '別人', email: 'o@example.invalid' } });
    assert.deepEqual([r.conflict, r.changed, r.branch, r.before], [false, true, 'main', tip]); assert.ok(p.has('d')); assert.equal(p.has('b'), false);
    const c = await git.getCommit(p.dir, { sha: r.after, full: true }); assert.equal(c.author, '測試者'); assert.equal(c.message, '草稿 2'); assert.deepEqual([c.inHead, c.pushed, c.parents], [true, false, [tip]]);
    await assert.rejects(full.cherryPick(p.dir, { sha: drafts[1], identity }), code('SAME')); assert.equal((await state(p)).op, null);
    await full.undoMove(p.dir, r); assert.equal(p.has('d'), false); await assert.rejects(full.undoMove(p.dir, r), code('STALE'));
    await p.done();
  });
  it('套用時衝突：取消、選好後繼續、選了原本的內容', async () => {
    const { p, drafts, tip } = await forked({ main: { a: L('main') }, draft: [{ a: L('草稿'), z: 'z' }] });
    const pick = () => full.cherryPick(p.dir, { sha: drafts[0], identity });
    assert.equal((await pick()).conflict, true); let s = await state(p); assert.deepEqual([s.op.type, s.op.ours, s.op.theirs, s.merge], ['cherry-pick', 'main', '草稿 1', null]);
    await assert.rejects(full.continueOp(p.dir, { identity }), code('UNRESOLVED'));
    await full.abortOp(p.dir); s = await state(p); assert.equal(s.op, null); assert.equal(s.head.sha, tip); assert.equal(p.has('z'), false);
    await pick(); await git.resolveConflict(p.dir, { path: 'a', choice: 'picks', picks: ['both'] }); const r = await full.continueOp(p.dir, { identity });
    assert.equal(r.before, tip); assert.equal(await p.read('a'), L('main\n草稿')); assert.equal((await state(p)).files.length, 0); await full.undoMove(p.dir, r);
    // 自己用其他程式改好，記號還在時不能通過
    await pick(); await assert.rejects(git.resolveConflict(p.dir, { path: 'a', choice: 'manual' }), code('MARKERS')); await p.write('a', '自己改的'); await git.resolveConflict(p.dir, { path: 'a', choice: 'manual' }); await p.write('a', '又改了');
    await full.continueOp(p.dir, { identity }); assert.equal(await show(p, 'HEAD:a'), '又改了'); assert.equal((await state(p)).files.length, 0);
    await p.done();
    const q = await forked({ main: { a: L('main') }, draft: [{ a: L('草稿') }] }); await full.cherryPick(q.p.dir, { sha: q.drafts[0], identity }); await git.resolveConflict(q.p.dir, { path: 'a', choice: 'ours' });
    assert.equal((await full.continueOp(q.p.dir, { identity })).nothing, true); s = await state(q.p); assert.equal(s.op, null); assert.equal(s.head.sha, q.tip);
    await q.p.done();
  });
  it('抵銷提交與合併', async () => {
    const { p, tip, drafts } = await forked({ main: { c: 'c' }, draft: [{ b: '2' }] });
    await assert.rejects(full.revert(p.dir, { sha: drafts[0], identity }), code('NOT_HERE'));
    const steps = (await full.getReflog(p.dir)).entries.length; await full.revert(p.dir, { sha: tip, identity }); assert.equal(p.has('c'), false); assert.equal((await subjects(p))[0], '抵銷「main 改」'); assert.equal((await full.getReflog(p.dir)).entries.length, steps + 1);
    await assert.rejects(full.revert(p.dir, { sha: tip, identity }), code('SAME')); assert.equal((await state(p)).op, null);
    const m = await full.mergeBranch(p.dir, { from: '草稿', into: 'main', identity }); assert.ok(p.has('b')); await full.revert(p.dir, { sha: m.after, identity }); assert.equal(p.has('b'), false);
    await p.write('a', L('再改')); const x = await p.save('改 a'); await p.write('a', L('又改')); await p.save('改 a 2');
    assert.equal((await full.revert(p.dir, { sha: x.sha, identity })).conflict, true); const s = await state(p); assert.deepEqual([s.op.type, s.op.theirs], ['revert', '改 a']);
    await git.resolveConflict(p.dir, { path: 'a', choice: 'theirs' }); await full.continueOp(p.dir, { identity }); assert.equal((await subjects(p))[0], '抵銷「改 a」'); assert.equal(await p.read('a'), L('x')); assert.equal((await state(p)).op, null);
    await p.done();
  });
  it('三種退回方式都能復原，且不會弄丟沒提交的修改', async () => {
    const p = await project(); await git.initRepo(p.dir); const shas = [];
    for (const n of ['1', '2', '3']) { await p.write('a', n); await p.write('f' + n, n); shas.push((await p.save(n)).sha); }
    assert.deepEqual(await full.previewReset(p.dir, { sha: shas[0] }), { count: 2, pushed: 0 });
    let r = await full.reset(p.dir, { sha: shas[0], mode: 'soft' }); assert.deepEqual(await staged(p), ['modified a', 'new f2', 'new f3']); await full.undoMove(p.dir, r); assert.equal((await state(p)).files.length, 0);
    r = await full.reset(p.dir, { sha: shas[0], mode: 'mixed' }); assert.deepEqual(await staged(p), []); assert.deepEqual(await unstaged(p), ['modified a', 'new f2', 'new f3']); await full.undoMove(p.dir, r); assert.equal((await state(p)).files.length, 0);
    await p.write('a', '沒提交'); await assert.rejects(full.reset(p.dir, { sha: shas[0], mode: 'hard' }), code('DIRTY')); assert.equal(await p.read('a'), '沒提交'); await p.write('a', '3');
    await p.write('筆記', '新檔案不受影響'); r = await full.reset(p.dir, { sha: shas[0], mode: 'hard' }); assert.equal(await p.read('a'), '1'); assert.equal(p.has('f3'), false); assert.ok(p.has('筆記'));
    await p.write('f3', '重要，沒存過'); await assert.rejects(full.undoMove(p.dir, r), code('CLOBBER')); assert.equal(await p.read('f3'), '重要，沒存過'); fs.unlinkSync(path.join(p.dir, 'f3')); await full.undoMove(p.dir, r); assert.equal(await p.read('a'), '3');
    await p.done();
  });
  it('從操作紀錄找回退回時拿掉的提交', async () => {
    const p = await project(); await git.initRepo(p.dir); assert.deepEqual((await full.getReflog(p.dir)).entries, []);
    await p.write('a', '1'); const one = await p.save('一'); await p.write('a', '2'); const two = await p.save('二'); await git.createBranch(p.dir, { name: '草稿' }); await full.reset(p.dir, { sha: one.sha, mode: 'hard' }); await git.switchBranch(p.dir, { name: 'main' }); await full.reset(p.dir, { sha: one.sha, mode: 'hard' });
    const { entries } = await full.getReflog(p.dir); assert.deepEqual(entries.map((e) => [e.what, e.git, e.detail || e.subject]), [['退回', 'Reset', '一'], ['切換', 'Checkout', '草稿 → main'], ['退回', 'Reset', '一'], ['切換', 'Checkout', 'main → 草稿'], ['提交', 'Commit', '二'], ['提交', 'Commit', '一']]);
    const lost = entries.find((e) => e.subject === '二'); assert.equal(lost.sha, two.sha); assert.ok(Math.abs(lost.at - Date.now() / 1000) < 60);
    // 轉移過去看看，再直接回來，不會被要求先建立分支
    await git.travel(p.dir, { sha: two.sha, loose: true }); assert.equal(await p.read('a'), '2'); await git.returnToLatest(p.dir); assert.equal((await p.state()).branch, 'main');
    assert.deepEqual((await full.getReflog(p.dir)).entries.slice(0, 2).map((e) => e.detail), ['舊版本 → main', 'main → 「二」']);
    await git.createBranch(p.dir, { name: '救回', sha: two.sha }); assert.equal(await p.read('a'), '2');
    await p.done();
  });
});

describe('完整模式：重排與整理提交', { concurrency: 4 }, () => {
  it('把分支接到另一個分支後面，並能復原', async () => {
    const { p, tip, drafts } = await forked({ main: { c: 'c' }, draft: [{ b: '1' }, { b: '2' }] });
    assert.deepEqual(await full.previewRebase(p.dir, { from: '草稿', onto: 'main' }), { needed: true, commits: 2, merges: 0, pushed: 0, conflicts: [] });
    const r = await full.rebase(p.dir, { from: '草稿', onto: 'main', identity: { name: '別人', email: 'o@example.invalid' } });
    assert.deepEqual([r.changed, r.branch, r.before], [true, '草稿', drafts[1]]); assert.deepEqual(await subjects(p), ['草稿 2', '草稿 1', 'main 改', '起點']); assert.equal((await state(p)).branch, '草稿');
    assert.equal((await git.getLog(p.dir, { ref: '草稿' })).commits[1].parents[0], tip); assert.equal((await git.getCommit(p.dir, { sha: r.after })).author, '測試者');
    assert.deepEqual(await full.previewRebase(p.dir, { from: '草稿', onto: 'main' }), { commits: 0, needed: false }); assert.equal((await full.rebase(p.dir, { from: '草稿', onto: 'main', identity })).changed, false);
    await full.undoMove(p.dir, r); assert.deepEqual(await subjects(p), ['草稿 2', '草稿 1', '起點']);
    await p.done();
  });
  it('重排時連續衝突：逐步繼續、略過、取消', async () => {
    const make = () => forked({ main: { a: L('main') }, draft: [{ a: L('一') }, { b: 'b' }, { a: L('二') }] });
    let { p, drafts } = await make(); const start = () => full.rebase(p.dir, { from: '草稿', onto: 'main', identity });
    assert.deepEqual((await full.previewRebase(p.dir, { from: '草稿', onto: 'main' })).conflicts, ['a']);
    assert.equal((await start()).conflict, true); let s = await state(p);
    assert.deepEqual([s.op.type, s.op.branch, s.op.ours, s.op.theirs, s.op.step, s.op.total, s.traveling, s.branch], ['rebase', '草稿', 'main', '草稿 1', 1, 3, false, null]);
    await full.abortOp(p.dir); s = await state(p); assert.deepEqual([s.op, s.branch], [null, 'main']); assert.deepEqual(await subjects(p, '草稿'), ['草稿 3', '草稿 2', '草稿 1', '起點']); // 回到原本所在的分支
    await start(); await git.resolveConflict(p.dir, { path: 'a', choice: 'theirs' }); let r = await full.continueOp(p.dir, { identity }); // 第一個選自己的，第三個就不會再衝突
    assert.deepEqual([r.conflict, r.branch, r.before], [false, '草稿', drafts[2]]); assert.equal(await p.read('a'), L('二')); assert.ok(p.has('b')); await p.done();
    ({ p, drafts } = await make()); await start(); await full.skipOp(p.dir, { identity }); s = await state(p); assert.deepEqual([s.op.step, s.op.theirs], [3, '草稿 3']); assert.deepEqual(s.op.files, [{ path: 'a', done: false }]);
    await git.resolveConflict(p.dir, { path: 'a', choice: 'ours' }); r = await full.continueOp(p.dir, { identity }); assert.equal(r.conflict, false); assert.deepEqual(await subjects(p), ['草稿 2', 'main 改', '起點']); assert.equal((await state(p)).op, null);
    await p.done();
  });
  it('整理提交：改順序、合併、移除、改說明', async () => {
    const p = await project(process.platform === 'win32' ? "引'號 中文" : "引'號 \"中文\""); await git.initRepo(p.dir); const c = [];
    for (const n of ['一', '二', '三', '四']) { await p.write(n, n); c.push((await git.commit(p.dir, { message: n, identity: { name: `作者${n}`, email: 'w@example.invalid' } })).sha); }
    const plan = await full.planHistory(p.dir, { sha: c[1] }); assert.deepEqual(plan.commits.map((x) => x.message), ['四', '三', '二']); assert.equal(plan.base, c[0]);
    const when = async (sha) => (await git.run(p.dir, ['show', '-s', '--format=%ad', sha])).stdout;
    const r = await full.editHistory(p.dir, { sha: c[1], identity, steps: [{ sha: c[3], action: 'pick', message: '四（改過）\n\n補充說明' }, { sha: c[1], action: 'squash' }, { sha: c[2], action: 'drop' }] });
    assert.deepEqual(await subjects(p), ['四（改過）', '一']); assert.deepEqual([p.has('二'), p.has('三'), p.has('四')], [true, false, true]);
    const top = await git.getCommit(p.dir, { sha: r.after }); assert.equal(top.author, '作者四'); assert.equal(top.message, '四（改過）\n\n補充說明'); assert.equal(await when(r.after), await when(c[3]));
    await full.undoMove(p.dir, r); assert.deepEqual(await subjects(p), ['四', '三', '二', '一']); assert.equal(fs.existsSync(path.join(p.dir, '.git/gitsimple-todo')), false);
    // 從最早的提交開始整理
    const keep = (sha, message) => ({ sha, action: 'pick', message }); await full.editHistory(p.dir, { sha: c[0], identity, steps: [keep(c[0], '壹'), keep(c[1]), keep(c[2]), keep(c[3])] }); assert.deepEqual(await subjects(p), ['四', '三', '二', '壹']);
    assert.equal((await full.editHistory(p.dir, { sha: (await p.state()).head.sha, identity, steps: [keep((await p.state()).head.sha, '四')] })).changed, false);
    await p.done();
  });
  it('整理提交：不合理的要求會擋下，衝突可以取消', async () => {
    const p = await project(); await git.initRepo(p.dir); const c = []; for (const n of ['1', '2', '3']) { await p.write('a', L(n)); c.push((await p.save(n)).sha); }
    const run = (...steps) => full.editHistory(p.dir, { sha: c[1], identity, steps });
    await assert.rejects(run({ sha: c[1], action: 'squash' }, { sha: c[2], action: 'pick' }), code('BAD_CHOICE')); await assert.rejects(run({ sha: c[1], action: 'drop' }, { sha: c[2], action: 'drop' }), code('NOTHING')); await assert.rejects(run({ sha: c[1], action: 'pick' }), code('STALE'));
    assert.equal((await run({ sha: c[2], action: 'pick' }, { sha: c[1], action: 'pick' })).conflict, true); let s = await state(p); assert.deepEqual([s.op.type, s.op.ours, s.op.theirs], ['rebase', '前面的提交', '3']);
    await full.abortOp(p.dir); s = await state(p); assert.equal(s.head.sha, c[2]); assert.equal(s.branch, 'main');
    await git.createBranch(p.dir, { name: 'x' }); await p.write('b', 'b'); await p.save('x1'); await full.mergeBranch(p.dir, { from: 'x', into: 'main', identity }); await assert.rejects(full.planHistory(p.dir, { sha: c[1] }), code('MERGES'));
    await p.done();
  });
});

describe('完整模式：合併方式、逐行追溯、檔案歷史', { concurrency: 4 }, () => {
  it('直接前進（ff）與壓成一個提交（squash）', async () => {
    const { p, first, drafts } = await forked({ draft: [{ b: '1' }, { b: '2' }] });
    let r = await full.mergeBranch(p.dir, { from: '草稿', into: 'main', style: 'ff', identity }); assert.equal(r.after, drafts[1]); await full.undoMove(p.dir, r); assert.equal((await p.state()).head.sha, first);
    r = await full.mergeBranch(p.dir, { from: '草稿', into: 'main', style: 'squash', identity }); const c = await git.getCommit(p.dir, { sha: r.after }); assert.equal(c.isMerge, false); assert.equal(c.message, '合併「草稿」到「main」（壓成一個提交）\n\n- 草稿 1\n- 草稿 2'); assert.equal(await p.read('b'), '2');
    assert.equal((await full.mergeBranch(p.dir, { from: '草稿', into: 'main', style: 'squash', identity })).changed, false); assert.equal((await state(p)).op, null);
    await p.done();
  });
  it('壓成一個提交時衝突', async () => {
    const { p, tip } = await forked({ main: { a: L('main') }, draft: [{ a: L('草稿'), b: 'b' }] }); await git.switchBranch(p.dir, { name: '草稿' });
    const go = () => full.mergeBranch(p.dir, { from: '草稿', into: 'main', style: 'squash', identity });
    assert.equal((await go()).conflict, true); assert.deepEqual([(await state(p)).op.type, (await state(p)).op.theirs], ['squash', '草稿']); await full.abortOp(p.dir); let s = await state(p); assert.deepEqual([s.op, s.branch, s.files.length], [null, '草稿', 0]);
    await go(); await git.resolveConflict(p.dir, { path: 'a', choice: 'theirs' }); assert.equal((await state(p)).op.type, 'squash'); const r = await full.continueOp(p.dir, { identity }); assert.equal(r.before, tip); s = await state(p); assert.equal(s.op, null); assert.equal(s.files.length, 0); assert.match(s.head.subject, /壓成一個提交/); assert.equal(s.head.isMerge, false);
    await p.done();
  });
  it('一般合併的衝突也能用共同流程完成與復原', async () => {
    const { p, tip } = await forked({ main: { a: L('main') }, draft: [{ a: L('草稿') }] }); assert.equal((await full.mergeBranch(p.dir, { from: '草稿', into: 'main', identity })).conflict, true);
    const s = await state(p); assert.deepEqual([s.op.type, s.op.ours, s.op.theirs, s.merge.label], ['merge', 'main', '草稿', '草稿']); await git.resolveConflict(p.dir, { path: 'a', choice: 'both' }); assert.ok(p.has('a（草稿）'));
    const r = await full.continueOp(p.dir, { identity }); assert.deepEqual([r.type, r.before, r.branch], ['merge', tip, 'main']); await full.undoMove(p.dir, r); assert.equal(p.has('a（草稿）'), false);
    await p.done();
  });
  it('逐行追溯與檔案歷史（跟著改名）', async () => {
    const p = await project(); await git.initRepo(p.dir); await p.write('舊名.txt', L('x')); const a = await p.save('一'); await p.write('其他', '1'); await p.save('無關'); fs.renameSync(path.join(p.dir, '舊名.txt'), path.join(p.dir, '新名.txt')); await p.save('改名'); await p.write('新名.txt', L('改這行')); const b = await p.save('改內容');
    let r = await full.blame(p.dir, { path: '新名.txt' }); assert.equal(r.lines.length, 19); assert.deepEqual([r.lines[9].sha, r.lines[9].text, r.lines[9].subject, r.lines[9].author], [b.sha, '改這行', '改內容', '測試者']); assert.equal(r.lines[0].sha, a.sha);
    await p.write('新名.txt', L('改這行', '還沒提交')); r = await full.blame(p.dir, { path: '新名.txt' }); assert.deepEqual([r.lines[0].pending, r.lines[1].pending], [true, false]); assert.equal((await full.blame(p.dir, { sha: b.sha, path: '新名.txt' })).lines[0].pending, false);
    assert.deepEqual((await git.getLog(p.dir, { file: '新名.txt' })).commits.map((c) => c.subject), ['改內容', '改名', '一']);
    await p.write('x.bin', Buffer.from([0, 1, 10, 0])); await full.stage(p.dir, {}); await full.commitStaged(p.dir, { identity }); await assert.rejects(full.blame(p.dir, { path: 'x.bin' }), code('BINARY'));
    await p.done();
  });
  it('還沒加入版本的新檔案不會擋住切換，但同名時會保護', async () => {
    const { p } = await forked({ draft: [{ b: '草稿的 b' }] }); await p.write('筆記', 'n'); await assert.rejects(git.switchBranch(p.dir, { name: '草稿' }), code('DIRTY'));
    await git.switchBranch(p.dir, { name: '草稿', loose: true }); assert.equal(await p.read('筆記'), 'n'); await git.switchBranch(p.dir, { name: 'main', loose: true });
    await p.write('b', '我自己的'); await assert.rejects(git.switchBranch(p.dir, { name: '草稿', loose: true }), code('CLOBBER')); assert.equal(await p.read('b'), '我自己的');
    await p.write('a', '改'); await assert.rejects(git.switchBranch(p.dir, { name: '草稿', loose: true }), code('DIRTY'));
    await p.done();
  });
  it('其他工具做到一半的重排，也能在這裡取消', async () => {
    const { p } = await forked({ main: { a: L('main') }, draft: [{ a: L('草稿') }] }); await git.switchBranch(p.dir, { name: '草稿' }); await git.run(p.dir, ['rebase', 'main'], { ok: [1], env: { GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: 'x@x' } });
    const s = await p.state(); assert.deepEqual([s.op.type, s.op.ours, s.op.branch, s.traveling, s.otherOp], ['rebase', 'main', '草稿', false, false]); await full.abortOp(p.dir); assert.equal((await p.state()).branch, '草稿'); assert.equal((await p.state()).op, null);
    await p.done();
  });
});

describe('完整模式：遠端', { concurrency: 4 }, () => {
  async function shared() {
    const p = await project(); const bare = path.join(p.root, '雲端.git'); await git.run(p.root, ['init', '-q', '--bare', '-b', 'main', bare]); const url = pathToFileURL(bare).href;
    await git.initRepo(p.dir); await p.write('a', L('x')); await p.save('起點'); await full.addRemote(p.dir, { name: 'origin', url }); await full.push(p.dir, {});
    const { dir: other } = await git.clone({ url, parent: p.root });
    const theirs = async (file, body, msg) => { fs.writeFileSync(path.join(other, file), body); await git.commit(other, { message: msg, identity }); await full.push(other, {}); };
    return { p, url, bare, other, theirs };
  }
  it('抓取、拉取（直接前進、合併、重排）與推送', async () => {
    const { p, theirs, bare } = await shared(); let s = await state(p); assert.deepEqual(s.tracking.main, { remote: 'origin', name: 'main', ahead: 0, behind: 0, gone: false });
    await theirs('b', '1', '他的 1'); assert.equal((await full.fetchRemotes(p.dir)).changed, 1); assert.equal((await full.fetchRemotes(p.dir)).changed, 0); s = await state(p); assert.equal(s.tracking.main.behind, 1); assert.equal(p.has('b'), false);
    let r = await full.pull(p.dir, { identity }); assert.deepEqual([r.downloaded, r.changed], [1, true]); assert.ok(p.has('b')); assert.equal((await full.pull(p.dir, { identity })).downloaded, 0);
    await p.write('c', '1'); await p.save('我的 1'); await theirs('b', '2', '他的 2'); await assert.rejects(full.push(p.dir, {}), code('REJECTED'));
    await assert.rejects(full.pull(p.dir, { identity }), code('DIVERGED')); r = await full.pull(p.dir, { mode: 'merge', identity }); assert.equal((await subjects(p))[0], '合併 origin/main 的更新'); await full.undoMove(p.dir, r);
    r = await full.pull(p.dir, { mode: 'rebase', identity }); assert.deepEqual((await subjects(p)).slice(0, 2), ['我的 1', '他的 2']); r = await full.push(p.dir, {}); assert.deepEqual([r.uploaded, r.remote, r.name], [1, 'origin', 'main']);
    assert.equal((await git.run(bare, ['log', '-1', '--format=%s'])).stdout.trim(), '我的 1');
    await p.done();
  });
  it('拉取時衝突，用重排處理', async () => {
    const { p, theirs } = await shared(); await theirs('a', L('他的'), '他的'); await p.write('a', L('我的')); await p.save('我的'); await p.write('新檔', '不影響');
    assert.equal((await full.pull(p.dir, { mode: 'rebase', identity })).conflict, true); let s = await state(p); assert.deepEqual([s.op.type, s.op.ours, s.op.theirs], ['rebase', 'origin/main', '我的']);
    await git.resolveConflict(p.dir, { path: 'a', choice: 'picks', picks: ['both'] }); await full.continueOp(p.dir, { identity }); assert.equal(await p.read('a'), L('他的\n我的')); s = await state(p); assert.deepEqual([s.op, s.tracking.main.ahead, s.tracking.main.behind], [null, 1, 0]);
    await p.done();
  });
  it('改寫歷史後強制推送；別人又推送時會拒絕', async () => {
    const { p, theirs, bare } = await shared(); await p.write('b', '1'); await p.save('要改的'); await full.push(p.dir, {});
    await assert.rejects(full.commitStaged(p.dir, { amend: true, message: '改好', identity }), code('PUSHED')); await full.commitStaged(p.dir, { amend: true, force: true, message: '改好', identity });
    assert.deepEqual([(await state(p)).tracking.main.ahead, (await state(p)).tracking.main.behind], [1, 1]); await assert.rejects(full.push(p.dir, {}), code('REJECTED'));
    await full.push(p.dir, { force: true }); assert.equal((await git.run(bare, ['log', '-1', '--format=%s'])).stdout.trim(), '改好');
    const { other } = { other: path.join(p.root, '雲端') }; await full.fetchRemotes(other); await git.run(other, ['reset', '-q', '--hard', 'origin/main']); await theirs('z', 'z', '別人的');
    await full.commitStaged(p.dir, { amend: true, force: true, message: '再改', identity }); await assert.rejects(full.push(p.dir, { force: true }), code('STALE_REMOTE')); assert.equal((await git.run(bare, ['log', '-1', '--format=%s'])).stdout.trim(), '別人的');
    await p.done();
  });
  it('推送其他分支與標籤、刪除遠端分支、管理多個遠端', async () => {
    const { p, url, bare } = await shared(); await git.createBranch(p.dir, { name: '草稿' }); await p.write('d', 'd'); await p.save('d'); await git.switchBranch(p.dir, { name: 'main' }); await full.push(p.dir, { name: '草稿' });
    let s = await state(p); assert.equal(s.tracking['草稿'].name, '草稿'); assert.deepEqual(s.remoteBranches.map((b) => b.name).sort(), ['main', '草稿'].sort());
    await git.addTag(p.dir, { name: 'v1', sha: s.head.sha, identity }); await full.pushTags(p.dir, {}); assert.equal((await git.run(bare, ['tag'])).stdout.trim(), 'v1');
    await full.deleteRemoteBranch(p.dir, { remote: 'origin', name: '草稿' }); s = await state(p); assert.deepEqual(s.remoteBranches.map((b) => b.name), ['main']); assert.equal(s.tracking['草稿'].gone, true); assert.equal(s.branches.length, 2);
    await assert.rejects(full.deleteRemoteBranch(p.dir, { remote: 'origin', name: 'main' }), code('DEFAULT_BRANCH'));
    await assert.rejects(full.addRemote(p.dir, { name: 'Origin', url }), code('EXISTS')); await assert.rejects(full.addRemote(p.dir, { name: 'x', url: '亂打' }), code('BAD_URL')); assert.equal((await full.addRemote(p.dir, { name: '備份 二', url })).name, '備份-二');
    s = await state(p); assert.deepEqual(s.remotes.map((r) => r.name).sort(), ['origin', '備份-二'].sort()); await full.setRemoteUrl(p.dir, { name: '備份-二', url }); await full.removeRemote(p.dir, { name: '備份-二' }); assert.equal((await state(p)).remotes.length, 1); await assert.rejects(full.removeRemote(p.dir, { name: '沒有' }), code('NO_REMOTE'));
    await p.done();
  });
});
