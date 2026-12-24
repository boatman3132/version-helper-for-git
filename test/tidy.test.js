'use strict';
/** 整理提交時，「併入前一個」遇到前一個提交消失、或互相抵銷的情況 */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { git, identity, project, code } = require('./helpers');
const full = require('../src/core/full');

/** commits：[[說明, { 檔名: 內容（null 是刪除） }], ...] */
async function make(commits) {
  const p = await project(); await git.initRepo(p.dir);
  for (const [message, files] of commits) {
    for (const [f, c] of Object.entries(files)) if (c === null) fs.unlinkSync(path.join(p.dir, f)); else await p.write(f, c);
    await p.save(message);
  }
  return p;
}
/** 由舊到新，每個提交的說明和改到的檔案 */
const history = async (p) => (await git.run(p.dir, ['log', '--reverse', '--name-only', '--format=@%s'])).stdout.split('@').slice(1).map((x) => { const [s, ...f] = x.split('\n').filter(Boolean); return `${s}：${f.join('、')}`; });
const sha = async (p, title) => (await git.run(p.dir, ['log', '--all', '--format=%H', `--grep=^${title}$`])).stdout.trim().split('\n').at(-1);
const tidy = async (p, from, steps) => full.editHistory(p.dir, { sha: await sha(p, from), identity, steps: await Promise.all(steps.map(async ([title, action]) => ({ sha: await sha(p, title), action }))) });
const choose = async (p, choice) => { for (const f of (await git.getState(p.dir)).op.files.filter((x) => !x.done)) await git.resolveConflict(p.dir, { path: f.path, choice, trash: p.trash }); };

describe('整理提交：併入前一個', { concurrency: true }, () => {
  for (const before of [[], [['底', { z: '底' }]]]) {
    const where = before.length ? '前面還有其他提交' : '從第一個提交開始'; const kept = before.length ? ['底：z'] : [];
    const abcd = [...before, ['甲', { a: '1' }], ['乙', { a: '2' }], ['丙', { c: '1' }], ['丁', { c: '2' }], ['戊', { e: '1' }]];
    const order = [['乙', 'pick'], ['丙', 'squash'], ['丁', 'squash'], ['甲', 'pick'], ['戊', 'pick']];
    it(`${where}：前一個被略過或變成空的，就自己獨立，不會併到範圍以外的提交`, async () => {
      for (const how of ['skipOp', 'continueOp']) {
        const p = await make(abcd); const base = before.length && await sha(p, '底');
        assert.equal((await tidy(p, '甲', order)).conflict, true); if (how === 'continueOp') await choose(p, 'ours');
        const r = await full[how](p.dir, { identity, trash: p.trash }); assert.equal(r.conflict, false);
        assert.deepEqual(await history(p), [...kept, '丙：c', '甲：a', '戊：e']); assert.equal(await p.read('c'), '2'); if (base) assert.equal(await sha(p, '底'), base);
        const s = await git.getState(p.dir); assert.equal(s.op, null); assert.deepEqual(s.changes, []);
        await full.undoMove(p.dir, { ...r, mode: 'hard' }); assert.deepEqual(await history(p), [...kept, '甲：a', '乙：a', '丙：c', '丁：c', '戊：e']);
        await p.done();
      }
    });
    it(`${where}：保留衝突的內容時，照樣併在一起`, async () => {
      const p = await make(abcd); await tidy(p, '甲', order); await choose(p, 'theirs');
      let r = await full.continueOp(p.dir, { identity, trash: p.trash }); for (let i = 0; r.conflict && i < 5; i++) { await choose(p, 'theirs'); r = await full.continueOp(p.dir, { identity, trash: p.trash }); }
      assert.deepEqual((await history(p)).slice(0, kept.length + 1), [...kept, '乙：a、c']); await p.done();
    });
    it(`${where}：併在一起剛好互相抵銷時，留下提交並繼續做完`, async () => {
      const p = await make([...before, ['甲', { a: '1' }], ['乙', { a: null, k: '1' }], ['丙', { k: null }], ['丁', { d: '1' }]]);
      const r = await tidy(p, '甲', [['甲', 'pick'], ['乙', 'squash'], ['丙', 'squash'], ['丁', 'pick']]);
      assert.equal(r.conflict, false); assert.deepEqual(await history(p), [...kept, '甲：', '丁：d']); assert.deepEqual((await git.getState(p.dir)).changes, []); await p.done();
    });
    it(`${where}：換順序後自動變成空的，併入它的提交不會跑到更前面`, async () => {
      const p = await make([...before, ['甲', { a: '1' }], ['乙', { a: '2' }], ['丙', { a: '1' }], ['丁', { d: '1' }]]); const first = await sha(p, '甲');
      const r = await tidy(p, '乙', [['丙', 'pick'], ['丁', 'squash'], ['乙', 'pick']]);
      assert.equal(r.conflict, false); assert.deepEqual(await history(p), [...kept, '甲：a', '丙：d', '乙：a']); assert.equal(await sha(p, '甲'), first); await p.done();
    });
  }
  it('從第一個提交開始整理時，電腦沒有設定 Git 的名字也能完成，而且原本的作者不變', async () => {
    const other = { name: '小華', email: 'h@example.invalid' };
    const who = async (p) => (await git.run(p.dir, ['log', '--reverse', '--format=%s %an <%ae>'])).stdout.trim().split('\n');
    const [mine, hers] = [identity, other].map((x) => `${x.name} <${x.email}>`);
    for (const [change, expected] of [
      [([a, b, c]) => [{ ...a, message: '新說明' }, b, c], [`新說明 ${hers}`, `乙 ${mine}`, `丙 ${hers}`]],
      [([a, b, c]) => [a, { ...b, action: 'squash' }, c], [`甲 ${hers}`, `丙 ${hers}`]],
      [([a, b, c]) => [a, { ...b, action: 'drop' }, c], [`甲 ${hers}`, `丙 ${hers}`]],
      [([a, b, c]) => [b, a, c], [`乙 ${mine}`, `甲 ${hers}`, `丙 ${hers}`]],
    ]) {
      const p = await project(); await git.initRepo(p.dir); const steps = [];
      for (const [message, by] of [['甲', other], ['乙', identity], ['丙', other]]) { await p.write(message, message); steps.push({ sha: (await git.commit(p.dir, { message, identity: by })).sha, action: 'pick' }); }
      const r = await full.editHistory(p.dir, { sha: steps[0].sha, identity, steps: change(steps) });
      assert.equal(r.conflict, false); assert.deepEqual(await who(p), expected); assert.equal((await git.getState(p.dir)).op, null); await p.done();
    }
  });
  it('從第一個提交開始整理時，不會讓所有提交都消失', async () => {
    for (const how of ['skipOp', 'continueOp']) {
      const p = await make([['甲', { a: '1' }], ['乙', { a: '2' }]]);
      assert.equal((await tidy(p, '甲', [['乙', 'pick'], ['甲', 'drop']])).conflict, true); if (how === 'continueOp') await choose(p, 'ours');
      await assert.rejects(full[how](p.dir, { identity, trash: p.trash }), code('NOTHING')); assert.equal((await git.getState(p.dir)).op.type, 'rebase');
      await git.resolveConflict(p.dir, { path: 'a', choice: 'theirs', trash: p.trash }); // 改選另一份之後可以完成
      assert.equal((await full.continueOp(p.dir, { identity, trash: p.trash })).conflict, false); assert.deepEqual(await history(p), ['乙：a']); assert.equal(await p.read('a'), '2'); await p.done();
    }
  });
  it('移除夾在中間的提交時，也不會併到不相干的提交', async () => {
    const p = await make([['底', { z: '1' }], ['甲', { a: '1' }], ['乙', { a: '2' }], ['丙', { b: '1' }], ['丁', { c: '1' }]]);
    await tidy(p, '甲', [['乙', 'pick'], ['丙', 'drop'], ['丁', 'squash'], ['甲', 'pick']]); const r = await full.skipOp(p.dir, { identity, trash: p.trash });
    assert.equal(r.conflict, false); assert.deepEqual(await history(p), ['底：z', '丁：c', '甲：a']); await p.done();
  });
});
