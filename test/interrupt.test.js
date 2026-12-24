'use strict';
/* 處理衝突到一半時，使用者又改了別的檔案：不論取消、略過或繼續，都不能弄丟 */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { git, identity, project } = require('./helpers');
const full = require('../src/core/full');

/** a 兩邊都改（會衝突）、b 只有草稿改（自動合併）、c 誰都沒改 */
async function stuck() {
  const p = await project(); await git.initRepo(p.dir);
  await p.write('a', '1\n'); await p.write('b', '1\n'); await p.write('c', '1\n'); await p.write('d', '1\n'); await p.save('起點');
  await git.createBranch(p.dir, { name: '草稿' }); await p.write('a', '草稿\n'); await p.write('b', '草稿\n'); await p.save('草稿改');
  await git.switchBranch(p.dir, { name: 'main' }); await p.write('a', '主線\n'); await p.save('主線改');
  return p;
}
const files = async (p) => [await p.read('a'), await p.read('b'), await p.read('c')].map((s) => s.trim());
const changed = async (p) => (await git.getState(p.dir, { full: true })).files.map((f) => [f.path, f.staged, f.unstaged]).sort(([a], [b]) => (a < b ? -1 : 1));
/** 垃圾桶裡的檔案內容 */
const binned = (p) => p.trashed.flatMap((d) => fs.readdirSync(d, { recursive: true }).filter((f) => fs.statSync(path.join(d, f)).isFile()).map((f) => [f, fs.readFileSync(path.join(d, f), 'utf8').trim()]));

const START = {
  '合併': (p) => full.mergeBranch(p.dir, { from: '草稿', into: 'main', identity }),
  '壓成一個提交': (p) => full.mergeBranch(p.dir, { from: '草稿', into: 'main', style: 'squash', identity }),
  '套用': async (p) => full.cherryPick(p.dir, { sha: (await git.getState(p.dir)).branches.find((b) => b.name === '草稿').sha, identity }),
  '重排': (p) => full.rebase(p.dir, { from: 'main', onto: '草稿', identity }),
  '放回': async (p) => {
    await p.write('a', '收起\n'); await p.write('b', '草稿\n'); const { sha } = await full.stashSave(p.dir, { identity });
    await p.write('a', '後來\n'); await p.save('後來改'); return full.stashApply(p.dir, { sha, identity });
  },
};

describe('處理到一半時另外改過的檔案', { concurrency: 4 }, () => {
  for (const [name, start] of Object.entries(START)) {
    it(`取消${name}：無關的修改原封不動`, async () => {
      const p = await stuck();
      assert.equal((await start(p)).conflict, true);
      const before = (await p.read('b')).trim();
      await p.write('c', '我另外改的\n'); await p.write('新的', 'n'); fs.unlinkSync(path.join(p.dir, 'd'));
      const r = await full.abortOp(p.dir, { trash: p.trash });
      assert.equal(r.lost ?? 0, 0); assert.deepEqual(binned(p), []);
      assert.equal((await files(p))[2], '我另外改的'); assert.equal(await p.read('新的'), 'n'); assert.equal(p.has('d'), false);
      assert.deepEqual(await changed(p), [['c', null, 'modified'], ['d', null, 'deleted'], ['新的', null, 'new']]);
      assert.equal((await git.getState(p.dir)).op, null); assert.ok(before);
      await p.done();
    });
    it(`取消${name}：同一個檔案也被改掉時，使用者的那一份在垃圾桶`, async () => {
      const p = await stuck();
      await start(p);
      await git.resolveConflict(p.dir, { path: 'a', choice: name === '重排' ? 'ours' : 'theirs' }); await p.write('a', '選好後又改\n'); await p.write('b', '我又改了 b\n');
      const r = await full.abortOp(p.dir, { trash: p.trash });
      assert.equal(r.lost, 2);
      assert.deepEqual(binned(p).sort(), [['a', '選好後又改'], ['b', '我又改了 b']]);
      assert.deepEqual(await changed(p), []);
      assert.deepEqual((await files(p)).slice(0, 2), [name === '放回' ? '後來' : '主線', '1']);
      await p.done();
    });
  }
  it('重新存檔但內容沒變，也能取消', async () => {
    for (const start of Object.values(START)) {
      const p = await stuck(); await start(p);
      for (const f of ['b', 'c']) await p.resave(f);
      await full.abortOp(p.dir, { trash: p.trash }); assert.deepEqual(await changed(p), []); assert.deepEqual(binned(p), []);
      await p.done();
    }
  });
  it('繼續重排：無關的修改不會混進提交，也不會消失', async () => {
    const p = await stuck(); await START['重排'](p);
    await git.resolveConflict(p.dir, { path: 'a', choice: 'theirs' }); await p.write('a', '自己再調整\n'); await p.write('c', '我另外改的\n'); fs.unlinkSync(path.join(p.dir, 'd'));
    const r = await full.continueOp(p.dir, { identity, trash: p.trash }); assert.equal(r.conflict, false); assert.equal(r.lost ?? 0, 0);
    assert.deepEqual(await changed(p), [['c', null, 'modified'], ['d', null, 'deleted']]); assert.equal((await files(p))[0], '自己再調整');
    const top = await git.getCommit(p.dir, { sha: (await git.getState(p.dir)).head.sha }); assert.deepEqual(top.files.map((f) => f.path), ['a']);
    await p.done();
  });
  it('略過提交：無關的修改也留著', async () => {
    const p = await stuck(); await START['重排'](p); await p.write('c', '我另外改的\n');
    const r = await full.skipOp(p.dir, { identity, trash: p.trash }); assert.equal(r.conflict, false);
    assert.deepEqual(await files(p), ['草稿', '草稿', '我另外改的']); assert.deepEqual(await changed(p), [['c', null, 'modified']]);
    await p.done();
  });
  it('沒辦法用垃圾桶時，改存成旁邊的另一個檔案', async () => {
    const p = await stuck(); await START['合併'](p); await p.write('b', '我又改了 b\n');
    const r = await full.abortOp(p.dir, { trash: async () => { throw new Error('沒有垃圾桶'); } });
    assert.equal(r.lost, 1); assert.equal((await files(p))[1], '1');
    const copy = fs.readdirSync(p.dir).find((f) => f.startsWith('b（')); assert.ok(copy); assert.equal(await p.read(copy), '我又改了 b\n');
    await p.done();
  });
  it('重排的取消不會蓋掉後來新增的同名檔案', async () => {
    const p = await project(); await git.initRepo(p.dir);
    await p.write('a', '1\n'); await p.save('起點');
    await git.createBranch(p.dir, { name: '草稿' }); await p.write('a', '草稿\n'); await p.save('草稿一'); await p.write('獨有', '草稿的'); await p.save('草稿二');
    await git.switchBranch(p.dir, { name: 'main' }); await p.write('a', '主線\n'); await p.save('主線改');
    assert.equal((await full.rebase(p.dir, { from: '草稿', onto: 'main', identity })).conflict, true); assert.equal(p.has('獨有'), false);
    await p.write('獨有', '我剛寫的');
    await assert.rejects(full.abortOp(p.dir, { trash: p.trash }), (e) => e.code === 'CLOBBER'); assert.equal(await p.read('獨有'), '我剛寫的');
    fs.renameSync(path.join(p.dir, '獨有'), path.join(p.dir, '改名')); await full.abortOp(p.dir, { trash: p.trash });
    assert.equal((await git.getState(p.dir)).branch, 'main'); assert.equal(await p.read('改名'), '我剛寫的');
    await git.switchBranch(p.dir, { name: '草稿', loose: true }); assert.equal(await p.read('獨有'), '草稿的');
    await p.done();
  });
});

describe('其他保護', { concurrency: 4 }, () => {
  it('選好之後又調整的內容，會一起記進合併的版本；其他檔案不會混進去', async () => {
    const p = await stuck(); await START['合併'](p);
    await git.resolveConflict(p.dir, { path: 'a', choice: 'theirs' }); await p.write('a', '自己再調整\n'); await p.write('c', '我另外改的\n');
    const r = await full.continueOp(p.dir, { identity, trash: p.trash }); assert.equal(r.conflict, false);
    assert.deepEqual(await changed(p), [['c', null, 'modified']]);
    assert.equal((await git.run(p.dir, ['show', 'HEAD:a'])).stdout, '自己再調整\n'); assert.equal((await git.run(p.dir, ['show', 'HEAD:c'])).stdout, '1\n');
    await p.done();
  });
  it('從別的分支開始合併，取消後回到原本的分支；另外改過檔案時留在目前的分支', async () => {
    for (const edited of [false, true]) {
      const p = await stuck(); await git.createBranch(p.dir, { name: '第三個' });
      for (const style of ['no-ff', 'squash']) {
        await git.switchBranch(p.dir, { name: '第三個' });
        assert.equal((await full.mergeBranch(p.dir, { from: '草稿', into: 'main', style, identity })).conflict, true);
        if (edited) await p.write('c', '我另外改的\n');
        const r = await full.abortOp(p.dir, { trash: p.trash });
        assert.equal(r.stayed, edited ? 'main' : undefined); assert.equal((await git.getState(p.dir)).branch, edited ? 'main' : '第三個');
        if (edited) { assert.equal(await p.read('c'), '我另外改的\n'); await git.discard(p.dir, { trash: p.trash }); }
      }
      await p.done();
    }
  });
  it('做到一半當機時，下次開啟會把收在旁邊的檔案找回來', async () => {
    const p = await stuck(); assert.deepEqual(await git.recover(p.dir), []);
    for (const [bag, f] of [['gitsimple-aside/你另外改過的檔案 1', '資料/c.txt'], ['gitsimple-discard/放棄的修改 2', 'd']]) {
      const at = path.join(p.dir, '.git', bag, f); fs.mkdirSync(path.dirname(at), { recursive: true }); fs.writeFileSync(at, bag);
    }
    fs.mkdirSync(path.join(p.dir, '.git/gitsimple-aside/空的/x'), { recursive: true });
    const names = await git.recover(p.dir); assert.equal(names.length, 2);
    assert.equal(await p.read(`${names[0]}/資料/c.txt`), 'gitsimple-aside/你另外改過的檔案 1'); assert.equal(await p.read(`${names[1]}/d`), 'gitsimple-discard/放棄的修改 2');
    assert.deepEqual(await git.recover(p.dir), []); assert.deepEqual(fs.readdirSync(path.join(p.dir, '.git/gitsimple-aside')), []);
    await p.done();
  });
  it('壓成一個提交時沒有通過專案的自動檢查，會回到原本的樣子', async () => {
    const p = await stuck(); await git.createBranch(p.dir, { name: '另一個' }); await p.write('e', 'e'); await p.save('加 e'); await git.switchBranch(p.dir, { name: 'main' }); await git.createBranch(p.dir, { name: '第三個' });
    const hook = path.join(p.dir, '.git/hooks/pre-commit'); fs.mkdirSync(path.dirname(hook), { recursive: true }); fs.writeFileSync(hook, '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    await assert.rejects(full.mergeBranch(p.dir, { from: '另一個', into: 'main', style: 'squash', identity }));
    const s = await git.getState(p.dir); assert.equal(s.branch, '第三個'); assert.equal(s.op, null); assert.deepEqual(await changed(p), []); assert.equal(p.has('e'), false);
    await p.done();
  });
});

describe('自己用其他程式改過有衝突的檔案', { concurrency: 4 }, () => {
  const editedOf = async (p) => Object.fromEntries((await git.getState(p.dir)).op.files.map((f) => [f.path, !!f.edited]));
  it('選擇其中一份時，自己改的那一份移到垃圾桶', async () => {
    for (const how of [{ choice: 'ours' }, { choice: 'theirs' }, { choice: 'both' }, { choice: 'picks', picks: ['ours'] }]) {
      const p = await stuck(); await START['合併'](p); assert.deepEqual(await editedOf(p), { a: false });
      await p.write('a', '我自己改的\n'); assert.deepEqual(await editedOf(p), { a: true });
      const r = await git.resolveConflict(p.dir, { path: 'a', trash: p.trash, ...how }); assert.equal(r.lost, 1); assert.deepEqual(binned(p), [['a', '我自己改的']]);
      assert.deepEqual(await editedOf(p), { a: false }); assert.equal((await p.read('a')).trim(), how.choice === 'theirs' ? '草稿' : '主線');
      // 沒有再改過，就不會再移一次；選好之後又改，也同樣保護
      assert.equal((await git.resolveConflict(p.dir, { path: 'a', choice: 'theirs', trash: p.trash })).lost, undefined); assert.equal(p.trashed.length, 1);
      await p.write('a', '選好後又改\n'); assert.equal((await git.resolveConflict(p.dir, { path: 'a', choice: 'ours', trash: p.trash })).lost, 1); assert.deepEqual(binned(p)[1], ['a', '選好後又改']);
      await p.done();
    }
  });
  it('只是重新存檔、內容沒變時，不算改過', async () => {
    const p = await stuck(); await START['合併'](p); await p.resave('a');
    assert.deepEqual(await editedOf(p), { a: false }); assert.equal((await git.resolveConflict(p.dir, { path: 'a', choice: 'ours', trash: p.trash })).lost, undefined); assert.deepEqual(p.trashed, []); await p.done();
  });
  it('取消或略過時，自己改的內容也在垃圾桶；按過「我已經自己改好了」也一樣', async () => {
    for (const [name, start] of Object.entries(START)) for (const manual of [false, true]) for (const act of name === '重排' ? ['abortOp', 'skipOp'] : ['abortOp']) {
      const p = await stuck(); await start(p); await p.write('a', '我自己改的\n'); if (manual) await git.resolveConflict(p.dir, { path: 'a', choice: 'manual' });
      const r = await full[act](p.dir, { identity, trash: p.trash }); assert.equal(r.lost, 1, name); assert.deepEqual(binned(p), [['a', '我自己改的']]); assert.deepEqual(await changed(p), []); await p.done();
    }
  });
  it('「我已經自己改好了」會保留自己改的內容，完成後不會多移一份到垃圾桶', async () => {
    for (const [name, start] of Object.entries(START)) {
      const p = await stuck(); await start(p); await p.write('a', '我自己改的\n'); assert.deepEqual(await editedOf(p), { a: true }); await git.resolveConflict(p.dir, { path: 'a', choice: 'manual' }); assert.deepEqual(await editedOf(p), { a: false });
      const r = await full.continueOp(p.dir, { identity, trash: p.trash }); assert.equal(r.conflict, false); assert.equal(r.lost ?? 0, 0); assert.deepEqual(p.trashed, []); assert.equal(await p.read('a'), '我自己改的\n', name);
      if (name !== '放回') assert.equal((await git.run(p.dir, ['show', 'HEAD:a'])).stdout, '我自己改的\n'); await p.done();
    }
  });
  it('有衝突的檔案被換成資料夾時，選擇「刪除」不會出錯', async () => {
    const p = await stuck(); await git.createBranch(p.dir, { name: '刪除a' }); fs.unlinkSync(path.join(p.dir, 'a')); await p.save('刪除 a');
    await full.mergeBranch(p.dir, { from: '草稿', into: '刪除a', identity }); fs.rmSync(path.join(p.dir, 'a'), { force: true }); await p.write('a/裡面', '我自己放的');
    await assert.rejects(git.resolveConflict(p.dir, { path: 'a', choice: 'ours', trash: p.trash }), (e) => e.code === 'CLOBBER'); assert.equal(await p.read('a/裡面'), '我自己放的'); await p.done();
  });
});
