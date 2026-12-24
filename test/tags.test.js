'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { git, identity, project, code } = require('./helpers');
const full = require('../src/core/full');

/** 一個連到雲端（以本機資料夾模擬）的專案，裡面有三個版本；another：在另一台電腦下載同一個專案 */
async function shared() {
  const p = await project(); const bare = path.join(p.root, 'cloud.git'); await git.run(p.root, ['init', '-q', '--bare', '-b', 'main', bare]); const url = pathToFileURL(bare).href;
  await git.initRepo(p.dir); const shas = [];
  for (const n of ['1', '2', '3']) { await p.write('a.txt', `${n}\n`); shas.push((await p.save(`版本${n}`)).sha); }
  await git.connectRemote(p.dir, { url });
  const sync = (dir = p.dir) => git.sync(dir, { identity });
  const tag = (name, sha = shas[0], dir = p.dir) => git.addTag(dir, { name, sha, identity });
  const tags = async (dir = p.dir) => Object.fromEntries((await git.getState(dir)).tags.map((t) => [t.name, shas.indexOf(t.sha) + 1]));
  const cloud = async () => Object.fromEntries((await git.run(bare, ['for-each-ref', '--format=%(refname:strip=2) %(*objectname)', 'refs/tags'])).stdout.split('\n').filter(Boolean).map((l) => { const [n, sha] = l.split(' '); return [n, shas.indexOf(sha) + 1]; }));
  const another = async (name = '另一台') => { const parent = path.join(p.root, name); fs.mkdirSync(parent); return (await git.clone({ url, parent })).dir; };
  return { p, bare, url, shas, sync, tag, tags, cloud, another };
}

describe('標籤', { concurrency: 4 }, () => {
  it('刪除後可以救回來，版本和檔案都不受影響', async () => {
    const { p, shas, tag, tags } = await shared(); await tag('客戶 確認版', shas[1]); await tag('初版');
    const r = await git.deleteTag(p.dir, { name: '客戶-確認版' }); assert.deepEqual(await tags(), { 初版: 1 }); assert.equal((await git.getLog(p.dir)).commits.length, 3); assert.equal((await p.state()).changes.length, 0);
    await assert.rejects(git.deleteTag(p.dir, { name: '客戶-確認版' }), code('NO_TAG'));
    await git.undeleteTag(p.dir, r); assert.deepEqual(await tags(), { '客戶-確認版': 2, 初版: 1 }); assert.equal((await git.run(p.dir, ['tag', '-l', '--format=%(contents:subject)', '客戶-確認版'])).stdout.trim(), '客戶 確認版');
    await git.deleteTag(p.dir, r); await tag('客戶 確認版', shas[2]); await assert.rejects(git.undeleteTag(p.dir, r), code('EXISTS')); assert.equal((await tags())['客戶-確認版'], 3);
    await p.done();
  });
  it('有版本只靠標籤留著時，先提醒才刪除', async () => {
    const { p, tag, tags, shas } = await shared(); await git.createBranch(p.dir, { name: '草稿' }); await p.write('b', '1'); const b = await p.save('草稿一'); await p.write('b', '2'); const c = await p.save('草稿二'); await tag('留著', c.sha); await tag('也留著', b.sha);
    await git.switchBranch(p.dir, { name: 'main' }); await git.deleteBranch(p.dir, { name: '草稿' }); assert.equal((await git.getLog(p.dir)).commits.length, 5);
    await assert.rejects(git.deleteTag(p.dir, { name: '留著' }), (e) => code('ONLY_TAG')(e) && e.data.count === 1); await git.deleteTag(p.dir, { name: '也留著' });
    await assert.rejects(git.deleteTag(p.dir, { name: '留著' }), (e) => e.data.count === 2); await assert.rejects(full.dropTag(p.dir, { name: '留著' }), code('ONLY_TAG')); assert.deepEqual(Object.keys(await tags()), ['留著']);
    await git.deleteTag(p.dir, { name: '留著', force: true }); assert.deepEqual((await git.getLog(p.dir)).commits.map((x) => x.sha), [...shas].reverse());
    await p.done();
  });
  it('同步時，刪掉的標籤雲端和其他電腦也會刪除，而且不會再回來', async () => {
    const { p, sync, tag, tags, cloud, another } = await shared(); await tag('甲'); await tag('乙'); let r = await sync(); assert.equal(r.tags.changed, true); assert.deepEqual(await cloud(), { 甲: 1, 乙: 1 }); assert.equal((await sync()).tags.changed, false);
    const other = await another(); assert.equal((await p.state()).remote.tags, 0);
    await git.deleteTag(p.dir, { name: '甲' }); assert.equal((await p.state()).remote.tags, 1); assert.deepEqual(await cloud(), { 甲: 1, 乙: 1 });
    r = await sync(); assert.deepEqual(r.tags, { changed: true, removed: [], again: [], clash: [], refused: [] }); assert.deepEqual([await tags(), await cloud()], [{ 乙: 1 }, { 乙: 1 }]); assert.equal((await p.state()).remote.tags, 0);
    r = await sync(other); assert.deepEqual(r.tags.removed.map((t) => t.name), ['甲']); assert.deepEqual(await tags(other), { 乙: 1 }); await sync(); assert.deepEqual([await tags(), await cloud()], [{ 乙: 1 }, { 乙: 1 }]);
    // 另一台電腦想留著的話，救回來之後會再上傳
    await git.undeleteTag(other, r.tags.removed[0]); assert.equal((await git.getState(other)).remote.tags, 1); await sync(other); await sync(); assert.deepEqual([await tags(), await cloud()], [{ 甲: 1, 乙: 1 }, { 甲: 1, 乙: 1 }]);
    await p.done();
  });
  it('別的電腦又把刪掉的標籤傳上去（例如還在用舊版），會再拿掉，不會一直跑回來', async () => {
    const { p, shas, sync, tag, tags, cloud, another } = await shared(); await tag('甲'); await tag('乙'); await sync(); const other = await another(); fs.rmSync(path.join(other, '.git/gitsimple.json')); // 0.4.0 以前沒有記錄
    const { id } = await git.deleteTag(p.dir, { name: '甲' }); assert.deepEqual((await sync()).tags.again, []); await git.run(other, ['push', '-q', '--follow-tags', 'origin', 'main']); assert.deepEqual(await cloud(), { 甲: 1, 乙: 1 });
    let r = await sync(); assert.deepEqual(r.tags, { changed: true, removed: [], again: [{ name: '甲', id }], clash: [], refused: [] }); assert.deepEqual([await tags(), await cloud(), (await p.state()).remote.tags], [{ 乙: 1 }, { 乙: 1 }, 0]); assert.equal((await sync()).tags.changed, false);
    // 剛更新到新版的電腦，第一次同步還會再傳一次；之後兩邊就都沒有了
    await sync(other); assert.deepEqual(await cloud(), { 甲: 1, 乙: 1 }); await sync(); r = await sync(other); assert.deepEqual(r.tags.removed.map((t) => t.name), ['甲']); await sync(); assert.deepEqual([await tags(), await tags(other), await cloud()], [{ 乙: 1 }, { 乙: 1 }, { 乙: 1 }]);
    // 同一個名稱可以再用，會正常上傳
    await tag('甲', shas[1]); assert.equal((await p.state()).remote.tags, 1); await sync(); assert.equal((await p.state()).remote.tags, 0); await sync(other); await sync(); assert.deepEqual([await tags(), await tags(other), await cloud()], [{ 甲: 2, 乙: 1 }, { 甲: 2, 乙: 1 }, { 甲: 2, 乙: 1 }]);
    await p.done();
  });
  it('再刪除一次之後反悔，救回來的標籤會留著；名稱已經改放到別的版本時，雲端以新的為準', async () => {
    const { p, shas, bare, sync, tag, tags, cloud, another } = await shared(); await git.addTag(p.dir, { name: '客戶 確認版', sha: shas[0], identity }); const name = '客戶-確認版'; await sync(); const other = await another(); fs.rmSync(path.join(other, '.git/gitsimple.json'));
    const old = () => git.run(other, ['push', '-q', '--follow-tags', 'origin', 'main']); const show = async (dir) => (await git.run(dir, ['for-each-ref', '--format=%(contents) %(taggername) %(taggeremail)', 'refs/tags'])).stdout; const was = await show(p.dir);
    await git.deleteTag(p.dir, { name }); await sync(); await old(); let r = await sync(); await git.undeleteTag(p.dir, r.tags.again[0]); assert.equal((await p.state()).remote.tags, 1); assert.equal(await show(p.dir), was);
    for (let i = 0; i < 2; i++) { await sync(); await old(); assert.deepEqual([await tags(), await cloud()], [{ [name]: 1 }, { [name]: 1 }]); }
    await git.deleteTag(p.dir, { name }); await sync(); await old(); await tag(name, shas[2]); r = await sync(); assert.deepEqual([r.tags.again, await tags(), await cloud()], [[], { [name]: 3 }, { [name]: 3 }]);
    assert.match((await git.run(bare, ['fsck', '--strict'])).stderr, /^(?!.*(error|bad))/s); await p.done();
  });
  it('刪過的標籤用其他軟體原封不動放回來，可以正常同步，也可以再刪除', async () => {
    const { p, sync, tag, tags, cloud, another } = await shared(); await tag('甲'); await sync(); const other = await another(); const { id } = await git.deleteTag(p.dir, { name: '甲' }); await sync(); await git.run(p.dir, ['update-ref', 'refs/tags/甲', id]);
    for (let i = 0; i < 2; i++) { assert.deepEqual((await sync()).tags.again, []); await sync(other); assert.deepEqual([await tags(), await tags(other), await cloud()], [{ 甲: 1 }, { 甲: 1 }, { 甲: 1 }]); }
    await git.deleteTag(p.dir, { name: '甲' }); assert.equal((await p.state()).remote.tags, 1); await sync(); await sync(other); assert.deepEqual([await tags(), await tags(other), await cloud(), (await p.state()).remote.tags], [{}, {}, {}, 0]);
    await p.done();
  });
  it('在自己的那一份刪掉的標籤，換成連接別人的專案時，不會跟著刪除', async () => {
    const { p, bare, sync, tag, tags } = await shared(); await tag('甲'); await sync(); const team = path.join(p.root, '別人的.git'); await git.run(p.root, ['clone', '-q', '--bare', bare, team]);
    await git.deleteTag(p.dir, { name: '甲' }); await sync(); assert.deepEqual(await tags(), {}); await git.connectRemote(p.dir, { url: pathToFileURL(team).href });
    for (let i = 0; i < 2; i++) { const r = await sync(); assert.deepEqual([r.tags.again, await tags(), (await git.run(team, ['tag'])).stdout.trim()], [[], { 甲: 1 }, '甲']); }
    await p.done();
  });
  it('刪除後又出現在雲端的標籤：有版本只靠它留著，或是別人用其他軟體重新加上的，就不再刪除', async () => {
    const { p, bare, shas, sync, tag, tags, cloud, another } = await shared(); await git.createBranch(p.dir, { name: '草稿' }); await p.write('b', '1'); const b = await p.save('草稿'); await tag('留著', b.sha); await git.switchBranch(p.dir, { name: 'main' }); await sync(); const other = await another();
    await git.deleteTag(p.dir, { name: '留著' }); await sync(); assert.deepEqual(await cloud(), {}); await git.deleteBranch(p.dir, { name: '草稿', force: true }); await git.run(bare, ['branch', '-q', '-D', '草稿']); await git.run(other, ['push', '-q', 'origin', 'refs/tags/留著']);
    for (let i = 0; i < 2; i++) { await sync(); assert.deepEqual(Object.keys(await cloud()), ['留著']); }
    await git.run(p.dir, ['tag', '別人的', shas[0]]); await git.run(p.dir, ['push', '-q', 'origin', 'refs/tags/別人的']); await sync(); await git.deleteTag(p.dir, { name: '別人的' }); await sync(); assert.deepEqual(Object.keys(await cloud()), ['留著']);
    await git.run(bare, ['tag', '別人的', shas[0]]); await sync(); assert.deepEqual([await tags(), Object.keys(await cloud()).length], [{ 別人的: 1 }, 2]);
    await p.done();
  });
  it('刪除後反悔：不管同步過沒有，都能救回來', async () => {
    const { p, sync, tag, tags, cloud } = await shared(); await tag('甲'); await sync();
    let r = await git.deleteTag(p.dir, { name: '甲' }); await git.undeleteTag(p.dir, r); assert.equal((await p.state()).remote.tags, 0); await sync(); assert.deepEqual([await tags(), await cloud()], [{ 甲: 1 }, { 甲: 1 }]);
    r = await git.deleteTag(p.dir, { name: '甲' }); await sync(); assert.deepEqual(await cloud(), {}); await git.undeleteTag(p.dir, r); await sync(); assert.deepEqual([await tags(), await cloud()], [{ 甲: 1 }, { 甲: 1 }]);
    await p.done();
  });
  it('同一個名稱改放到別的版本，雲端和其他電腦也會跟著換', async () => {
    const { p, shas, sync, tag, tags, cloud, another } = await shared(); await tag('最終版'); await sync(); const other = await another();
    await git.deleteTag(p.dir, { name: '最終版' }); await tag('最終版', shas[1]); await git.deleteTag(p.dir, { name: '最終版' }); await tag('最終版', shas[2]);
    assert.equal((await sync()).tags.changed, true); assert.deepEqual(await cloud(), { 最終版: 3 }); const r = await sync(other); assert.deepEqual([r.tags.changed, r.tags.removed], [true, []]); assert.deepEqual(await tags(other), { 最終版: 3 }); assert.deepEqual(await tags(), { 最終版: 3 });
    // 兩邊各自加了同名的標籤：都不動，只在第一次說一聲。把這裡的刪掉，就會換成雲端上的
    await tag('撞名', shas[0]); assert.deepEqual((await sync()).tags.clash, []); await tag('撞名', shas[1], other); for (const clash of [['撞名'], []]) assert.deepEqual((await sync(other)).tags.clash, clash);
    assert.equal((await tags(other)).撞名, 2); assert.equal((await cloud()).撞名, 1); assert.deepEqual((await sync()).tags.clash, []); assert.equal((await tags()).撞名, 1);
    await git.deleteTag(other, { name: '撞名' }); assert.equal((await git.getState(other)).remote.tags, 0); await sync(other); assert.deepEqual([(await tags(other)).撞名, (await cloud()).撞名], [1, 1]);
    // 還沒同步就加上、刪除，又再加上同名的，也算是等待更新
    await tag('反覆', shas[0]); await git.deleteTag(p.dir, { name: '反覆' }); assert.equal((await p.state()).remote.tags, 0); await tag('反覆', shas[1]); assert.equal((await p.state()).remote.tags, 1); await sync(); assert.deepEqual([(await cloud()).反覆, (await p.state()).remote.tags], [2, 0]);
    await p.done();
  });
  it('雲端重新建立、換網址時，標籤不會被當成有人刪掉', async () => {
    const { p, bare, sync, tag, tags, cloud } = await shared(); await tag('甲'); await sync();
    fs.rmSync(bare, { recursive: true }); await git.run(p.root, ['init', '-q', '--bare', '-b', 'main', bare]); await sync(); assert.deepEqual([await tags(), await cloud()], [{ 甲: 1 }, { 甲: 1 }]);
    const next = path.join(p.root, '新的.git'); await git.run(p.root, ['clone', '-q', '--bare', '--no-tags', bare, next]); await git.connectRemote(p.dir, { url: pathToFileURL(next).href }); await sync(); assert.deepEqual(await tags(), { 甲: 1 }); assert.equal((await git.run(next, ['tag'])).stdout.trim(), '甲');
    await p.done();
  });
  it('雲端不允許刪除時會說明，標籤會留著', async () => {
    const { p, bare, sync, tag, tags, cloud } = await shared(); await tag('甲'); await tag('乙'); await sync();
    fs.mkdirSync(path.join(bare, 'hooks'), { recursive: true }); fs.writeFileSync(path.join(bare, 'hooks/update'), '#!/bin/sh\ncase "$1" in refs/tags/甲) exit 1;; esac\n', { mode: 0o755 });
    await git.deleteTag(p.dir, { name: '甲' }); await git.deleteTag(p.dir, { name: '乙' }); let r = await sync(); assert.deepEqual([r.tags.refused, await cloud()], [['甲'], { 甲: 1 }]);
    r = await sync(); assert.deepEqual([r.tags.refused, r.tags.changed, await tags(), await cloud()], [[], true, { 甲: 1 }, { 甲: 1 }]);
    await assert.rejects(full.dropTag(p.dir, { name: '甲', remote: true }), code('TAG_REFUSED')); assert.deepEqual(await tags(), { 甲: 1 });
    await p.done();
  });
  it('同步途中停下來處理衝突、或連不上雲端，刪掉的標籤也不會回來', async () => {
    const { p, bare, sync, tag, tags, cloud, another } = await shared(); await tag('甲'); await sync(); const other = await another();
    fs.writeFileSync(path.join(other, 'a.txt'), '他\n'); await git.commit(other, { message: '他改', identity }); await sync(other); await p.write('a.txt', '我\n'); await p.save('我改'); await git.deleteTag(p.dir, { name: '甲' });
    fs.renameSync(bare, `${bare}x`); await assert.rejects(sync()); fs.renameSync(`${bare}x`, bare); assert.deepEqual(await tags(), {});
    assert.equal((await sync()).conflict, true); assert.deepEqual([await tags(), await cloud()], [{}, { 甲: 1 }]); await git.resolveConflict(p.dir, { path: 'a.txt', choice: 'ours' }); await git.finishMerge(p.dir, { identity });
    assert.equal((await p.state()).remote.tags, 1); await sync(); assert.deepEqual([await tags(), await cloud()], [{}, {}]); await sync(other); assert.deepEqual(await tags(other), {});
    await p.done();
  });
  it('只靠標籤留著的版本，不會因為別的電腦刪除標籤就消失', async () => {
    const { p, sync, tag, tags, cloud, another } = await shared(); await git.createBranch(p.dir, { name: '草稿' }); await p.write('b', '1'); const b = await p.save('草稿'); await tag('留著', b.sha); await git.switchBranch(p.dir, { name: 'main' }); await sync();
    const other = await another(); await git.deleteTag(other, { name: '留著' }); await sync(other); assert.deepEqual(await cloud(), {});
    await git.deleteBranch(p.dir, { name: '草稿' }); await git.run(p.dir, ['update-ref', '-d', 'refs/remotes/origin/草稿']); await git.run(path.join(p.root, 'cloud.git'), ['branch', '-D', '草稿']);
    const r = await sync(); assert.deepEqual([r.tags.removed, Object.keys(await tags()), await cloud()], [[], ['留著'], {}]); assert.equal((await p.state()).remote.tags, 0);
    await p.done();
  });
  it('完整模式：抓取、拉取不會帶回刪掉的標籤；推送時不會把別人刪掉的再放回去', async () => {
    const { p, sync, tag, tags, cloud, another } = await shared(); await tag('甲'); await tag('乙'); await sync(); const other = await another();
    await git.deleteTag(p.dir, { name: '甲' }); await full.fetchRemotes(p.dir); await full.pull(p.dir, { identity }); assert.deepEqual(await tags(), { 乙: 1 }); await full.push(p.dir, {}); assert.deepEqual(await cloud(), { 乙: 1 });
    await tag('丙', undefined, other); const r = await full.push(other, {}); assert.deepEqual(r.tags.removed.map((t) => t.name), ['甲']); assert.deepEqual([await tags(other), await cloud()], [{ 乙: 1, 丙: 1 }, { 乙: 1, 丙: 1 }]);
    await p.done();
  });
  it('完整模式：連遠端一起刪除，或只刪除這裡的', async () => {
    const { p, shas, sync, tag, tags, cloud, url } = await shared(); await tag('甲'); await tag('乙'); await tag('沒上傳'); await sync(); await full.addRemote(p.dir, { name: '備份', url }); await git.run(p.dir, ['push', '-q', 'origin', ':refs/tags/沒上傳']);
    const r = await full.dropTag(p.dir, { name: '甲', remote: true }); await full.dropTag(p.dir, { name: '沒上傳', remote: true }); assert.deepEqual([await tags(), await cloud()], [{ 乙: 1 }, { 乙: 1 }]); await full.fetchRemotes(p.dir); assert.deepEqual(await tags(), { 乙: 1 });
    await full.push(p.dir, {}); for (let i = 0; i < 2; i++) { await git.run(p.dir, ['push', '-q', 'origin', `${r.id}:refs/tags/甲`]); await full.fetchRemotes(p.dir); assert.deepEqual([await tags(), await cloud()], [{ 乙: 1 }, { 甲: 1, 乙: 1 }]); assert.deepEqual((await full.push(p.dir, {})).tags.again, [{ name: '甲', id: r.id }]); assert.deepEqual(await cloud(), { 乙: 1 }); }
    await git.undeleteTag(p.dir, r); await full.push(p.dir, {}); assert.deepEqual([await tags(), await cloud()], [{ 甲: 1, 乙: 1 }, { 甲: 1, 乙: 1 }]);
    await full.dropTag(p.dir, { name: '乙' }); assert.deepEqual([await tags(), await cloud()], [{ 甲: 1 }, { 甲: 1, 乙: 1 }]); await full.fetchRemotes(p.dir); assert.deepEqual(await tags(), { 甲: 1, 乙: 1 });
    await full.dropTag(p.dir, { name: '乙' }); await tag('乙', shas[1]); await tag('丁'); await assert.rejects(full.pushTags(p.dir, {}), (e) => code('TAG_CLASH')(e) && /「乙」/.test(e.message)); assert.deepEqual(await cloud(), { 甲: 1, 乙: 1, 丁: 1 });
    await p.done();
  });
  it('只列出有標籤的版本', async () => {
    const { p, shas, tag } = await shared(); const log = async () => (await git.getLog(p.dir, { ref: ':tags' })).commits.map((c) => c.sha); assert.deepEqual(await log(), []);
    const at = (n) => { const d = `${1700000000 + n} +0800`; return { env: { GIT_AUTHOR_DATE: d, GIT_COMMITTER_DATE: d, GIT_AUTHOR_NAME: 'a', GIT_AUTHOR_EMAIL: 'a@a', GIT_COMMITTER_NAME: 'a', GIT_COMMITTER_EMAIL: 'a@a' } }; };
    for (const n of [1, 2]) { await git.run(p.dir, ['commit', '-q', '--allow-empty', '-m', `舊${n}`], at(n)); shas.push((await git.run(p.dir, ['rev-parse', 'HEAD'])).stdout.trim()); }
    await tag('最早', shas[3]); await tag('現在', shas[2]); await tag('也是最早', shas[3]); await tag('第二早', shas[4]); assert.deepEqual(await log(), [shas[2], shas[4], shas[3]]);
    await p.done();
  });
});
