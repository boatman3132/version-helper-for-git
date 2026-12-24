'use strict';
/* 檔案被換成同名的資料夾（或反過來）時，不論做什麼動作，都不能弄丟裡面的新內容 */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { git, identity, project } = require('./helpers');
const full = require('../src/core/full');

const MINE = '我剛寫的';
/** 這段內容還找不找得到：專案資料夾、垃圾桶 */
function alive(p) {
  const seen = (root) => fs.existsSync(root) && fs.readdirSync(root, { recursive: true, withFileTypes: true }).some((e) => {
    const f = path.join(e.parentPath, e.name);
    return e.isFile() && !f.includes(`${path.sep}.git${path.sep}`) && fs.readFileSync(f, 'utf8') === MINE;
  });
  return [p.dir, ...p.trashed].some(seen);
}
/** 名單：檔案 → 資料夾；資料/一.txt：資料夾 → 檔案 */
const SWAPS = {
  '檔案變成資料夾': { path: '名單', swap: async (p) => { fs.unlinkSync(path.join(p.dir, '名單')); await p.write('名單/新.txt', MINE); } },
  '資料夾變成檔案': { path: '資料/一.txt', swap: async (p) => { fs.rmSync(path.join(p.dir, '資料'), { recursive: true }); await p.write('資料', MINE); } },
};
async function base() {
  const p = await project(); await git.initRepo(p.dir);
  await p.write('名單', '1\n'); await p.write('資料/一.txt', '1\n'); await p.write('a', '1\n'); await p.save('起點');
  await git.createBranch(p.dir, { name: '草稿' }); await p.write('a', '草稿\n'); await p.save('草稿改');
  await git.switchBranch(p.dir, { name: 'main' }); await p.write('a', '主線\n'); await p.save('主線改');
  return p;
}
const conflictWith = (start) => async (p) => assert.equal((await start(p)).conflict, true);
const ACTIONS = {
  '放棄一個檔案': [null, (p, s) => git.discard(p.dir, { paths: [s.path], trash: p.trash })],
  '全部放棄': [null, (p) => git.discard(p.dir, { trash: p.trash })],
  '放棄未暫存的修改': [null, (p, s) => full.discardFiles(p.dir, { paths: [s.path], trash: p.trash })],
  '收起修改': [null, (p) => full.stashSave(p.dir, { identity })],
  '收起修改（不含新檔案）': [null, (p) => full.stashSave(p.dir, { untracked: false, identity })],
  '取消合併': [conflictWith((p) => full.mergeBranch(p.dir, { from: '草稿', into: 'main', identity })), (p) => full.abortOp(p.dir, { trash: p.trash })],
  '取消重排': [conflictWith((p) => full.rebase(p.dir, { from: 'main', onto: '草稿', identity })), (p) => full.abortOp(p.dir, { trash: p.trash })],
  '略過提交': [conflictWith((p) => full.rebase(p.dir, { from: 'main', onto: '草稿', identity })), (p) => full.skipOp(p.dir, { identity, trash: p.trash })],
  '繼續重排': [conflictWith((p) => full.rebase(p.dir, { from: 'main', onto: '草稿', identity })), async (p) => { await git.resolveConflict(p.dir, { path: 'a', choice: 'theirs' }); return full.continueOp(p.dir, { identity, trash: p.trash }); }],
};

describe('同名的檔案和資料夾', { concurrency: 4 }, () => {
  for (const [how, s] of Object.entries(SWAPS)) for (const [name, [before, action]] of Object.entries(ACTIONS)) {
    it(`${how}：${name}`, async () => {
      const p = await base(); await before?.(p); await s.swap(p); assert.ok(alive(p));
      const err = await action(p, s).then(() => null, (e) => e);
      assert.ok(alive(p), `新內容不見了（${err?.message ?? '沒有錯誤'}）`);
      if (err) { assert.ok(err instanceof git.FriendlyError, err.stack); assert.equal(err.code, 'CLOBBER', err.message); }
      if (name === '全部放棄') { assert.equal(err, null); assert.equal((await p.read(s.path)).trim(), '1'); }
      await p.done();
    });
  }
  // 新檔案已經暫存（完整 Git 模式），或是取消提交後留下來的（兩種模式都會遇到）
  const KEPT = {
    '加入暫存區': async (p) => full.stage(p.dir, { paths: (await git.getState(p.dir)).changes.map((c) => c.path) }),
    '存了又取消': async (p) => { await p.save('換掉'); await git.undoCommit(p.dir); },
  };
  const RENAMED = { path: 'Readme.txt', swap: async (p) => { await git.run(p.dir, ['mv', 'Readme.txt', 'README.txt']); await p.write('README.txt', MINE); } };
  for (const [how, s] of Object.entries({ ...SWAPS, '只改檔名的大小寫': RENAMED })) for (const [way, keep] of Object.entries(KEPT)) {
    it(`${how}，${way}之後：只放棄原本的檔案`, async () => {
      for (const again of [false, true]) { // again：之後又改過，所以最新的內容 Git 也沒有
        const p = await project(); await git.initRepo(p.dir); await p.write('名單', '1\n'); await p.write('資料/一.txt', '1\n'); await p.write('Readme.txt', '1\n'); await p.save('起點');
        await s.swap(p); const mine = (await git.getState(p.dir)).changes.find((c) => c.kind === 'new').path;
        if (again) await p.write(mine, '第一次寫的'); await keep(p); await p.write(mine, MINE);
        const err = await git.discard(p.dir, { paths: [s.path], trash: p.trash }).then(() => null, (e) => e);
        assert.ok(alive(p), `新內容不見了（${err?.message ?? '沒有錯誤'}）`);
        if (err) { assert.equal(err.code, 'CLOBBER', err.stack); assert.equal(await p.read(mine), MINE); assert.equal(p.trashed.length, 0); }
        await git.discard(p.dir, { trash: p.trash }); // 全部放棄：新的移到垃圾桶，原本的放回來
        assert.ok(alive(p)); assert.equal((await p.read(s.path)).trim(), '1'); assert.deepEqual((await git.getState(p.dir)).changes, []); await p.done();
      }
    });
  }
  it('刪除已加入暫存區、又建立同名檔案時，收起後可以完整放回來', async () => {
    for (const untracked of [true, false]) {
      const p = await base(); fs.unlinkSync(path.join(p.dir, '名單')); await full.stage(p.dir, { paths: ['名單'] }); await p.write('名單', MINE);
      const { sha } = await full.stashSave(p.dir, { untracked, identity }); assert.equal((await p.read('名單')).trim(), '1');
      assert.equal((await full.stashApply(p.dir, { sha, identity })).conflict, false); assert.equal(await p.read('名單'), MINE); await p.done();
    }
  });
  it('兩邊一個是檔案、一個是同名資料夾而衝突時，一樣可以取消，也可以選好後完成', async () => {
    const starts = {
      '合併': (p) => full.mergeBranch(p.dir, { from: '草稿', into: 'main', identity }), '壓成一個提交': (p) => full.mergeBranch(p.dir, { from: '草稿', into: 'main', style: 'squash', identity }),
      '簡單模式合併': (p) => git.merge(p.dir, { from: '草稿', into: 'main', identity }), '套用': (p, sha) => full.cherryPick(p.dir, { sha, identity }), '重排': (p) => full.rebase(p.dir, { from: 'main', onto: '草稿', identity }),
      '放回': async (p) => { const { sha } = await full.stashSave(p.dir, { identity }); fs.rmSync(path.join(p.dir, '資料'), { recursive: true }); await p.write('資料', '主線把資料夾換成檔案'); await p.save('換成檔案'); return full.stashApply(p.dir, { sha, identity }); },
    };
    for (const [name, start] of Object.entries(starts)) for (const finish of [false, true]) {
      const p = await project(); await git.initRepo(p.dir); await p.write('資料/一.txt', '1\n'); await p.write('資料/二.txt', '1\n'); await p.write('c', '1\n'); await p.save('起點');
      if (name === '放回') await p.write('資料/一.txt', '收起\n');
      else {
        await git.createBranch(p.dir, { name: '草稿' }); await p.write('資料/一.txt', '草稿\n'); await p.save('草稿改');
        await git.switchBranch(p.dir, { name: 'main' }); fs.rmSync(path.join(p.dir, '資料'), { recursive: true }); await p.write('資料', '主線把資料夾換成檔案'); await p.save('換成檔案');
      }
      const s0 = await git.getState(p.dir); assert.equal((await start(p, s0.branches.find((b) => b.name === '草稿')?.sha)).conflict, true, name);
      await p.write('c', '另外改的\n');
      if (!finish) {
        const r = await full.abortOp(p.dir, { trash: p.trash }); assert.equal(r.lost, 0, name); assert.equal(await p.read('資料'), '主線把資料夾換成檔案');
      } else {
        for (let k = 0; k < 4; k++) {
          const { op } = await git.getState(p.dir); if (!op) break;
          for (const f of op.files.filter((x) => !x.done)) await git.resolveConflict(p.dir, { path: f.path, choice: 'ours', trash: p.trash });
          await full.continueOp(p.dir, { identity, trash: p.trash });
        }
      }
      const s = await git.getState(p.dir); assert.equal(s.op, null, name); assert.equal(await p.read('c'), '另外改的\n', name);
      if (!finish) assert.deepEqual(s.changes.map((f) => f.path), ['c'], name);
      await p.done();
    }
  });
  it('放回收起的新檔案時，位置上已經有同名的檔案或資料夾，會先提醒', async () => {
    const p = await base(); await p.write('筆記/新.txt', MINE); await p.write('名單', '一起收起\n'); const { sha } = await full.stashSave(p.dir, { identity }); assert.equal(p.has('筆記'), false);
    for (const there of ['筆記', '筆記/新.txt', '筆記/新.txt/更裡面']) {
      await p.write(there, '後來放的'); await p.write('a', '先改這個\n'); await p.save('後來放的');
      await assert.rejects(full.stashApply(p.dir, { sha, identity }), (e) => e.code === 'CLOBBER' && e.data.files[0] === there); assert.deepEqual((await git.getState(p.dir)).changes, []);
      fs.rmSync(path.join(p.dir, '筆記'), { recursive: true }); await p.save('拿掉');
    }
    // 只有空資料夾擋著時，可以直接放回
    fs.mkdirSync(path.join(p.dir, '筆記/新.txt/空的'), { recursive: true });
    assert.equal((await full.stashApply(p.dir, { sha, identity })).conflict, false); assert.equal(await p.read('筆記/新.txt'), MINE); assert.equal(await p.read('名單'), '一起收起\n'); await p.done();
  });
  it('切換、回到過去、合併、重排時，擋住位置的新檔案會先提醒', async () => {
    const p = await project(); await git.initRepo(p.dir); await p.write('a', '1\n'); await p.save('起點');
    await git.createBranch(p.dir, { name: '草稿' }); await p.write('名單', 'x'); await p.write('資料/一.txt', 'x'); await p.save('草稿改'); const { head } = await git.getState(p.dir);
    await git.switchBranch(p.dir, { name: 'main' }); await p.write('a', '2\n'); await p.save('主線改');
    for (const mine of ['名單/新.txt', '資料']) {
      await p.write(mine, MINE);
      for (const go of [() => git.switchBranch(p.dir, { name: '草稿', loose: true }), () => git.travel(p.dir, { sha: head.sha, loose: true }), () => full.mergeBranch(p.dir, { from: '草稿', into: 'main', identity }),
        () => full.rebase(p.dir, { from: 'main', onto: '草稿', identity }), () => full.cherryPick(p.dir, { sha: head.sha, identity }), () => full.reset(p.dir, { sha: head.sha, mode: 'hard' })]) {
        await assert.rejects(go(), (e) => e instanceof git.FriendlyError && e.code === 'CLOBBER' && e.message.includes(mine)); assert.equal(await p.read(mine), MINE);
      }
      fs.rmSync(path.join(p.dir, mine.split('/')[0]), { recursive: true });
    }
    await p.done();
  });
});
