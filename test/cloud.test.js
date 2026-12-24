'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { git, identity, project, code, lf } = require('./helpers');

async function cloud(p) { const d = path.join(p.root, 'cloud.git'); await git.run(p.root, ['init', '-q', '--bare', '-b', 'main', d]); return pathToFileURL(d).href; }
const saveIn = async (dir, f, c, m) => { require('fs').writeFileSync(path.join(dir, f), c); return git.commit(dir, { message: m, identity }); };

describe('雲端（以本機資料夾模擬）', { concurrency: 4 }, () => {
  it('上傳、下載專案、互相同步、衝突', async () => {
    const p = await project(); const url = await cloud(p); await git.initRepo(p.dir);
    await p.write('a.txt', '1\n'); const first = await p.save('一'); await git.createBranch(p.dir, { name: '草稿' }); await p.write('b.txt', 'b'); await p.save('草'); await git.switchBranch(p.dir, { name: 'main' });
    await git.addTag(p.dir, { name: '初版', sha: first.sha, identity });
    await git.connectRemote(p.dir, { url });
    assert.equal((await p.state()).remote.ahead, 2);
    assert.equal((await git.sync(p.dir, { identity })).uploaded, 2);
    assert.equal((await p.state()).remote.ahead, 0);
    await assert.rejects(git.undoCommit(p.dir), code('PUSHED'));
    const { dir: other } = await git.clone({ url, parent: p.root });
    let o = await git.getState(other); assert.deepEqual(o.remote.onlyCloud.map((b) => b.name), ['草稿']); assert.equal(o.tags[0].name, '初版');
    await git.getCloudBranch(other, { name: '草稿' }); await git.switchBranch(other, { name: 'main' });
    await saveIn(other, 'c.txt', 'c', '他的'); await git.sync(other, { identity });
    assert.equal((await git.sync(p.dir, { identity })).downloaded, 1); assert.ok(p.has('c.txt'));
    await saveIn(other, 'a.txt', '他\n', '他改'); await git.sync(other, { identity }); await p.write('a.txt', '我\n'); await p.save('我改');
    assert.equal((await git.sync(p.dir, { identity })).conflict, true); assert.equal((await p.state()).merge.label, '雲端');
    await git.resolveConflict(p.dir, { path: 'a.txt', choice: 'ours' }); await git.finishMerge(p.dir, { identity }); await git.sync(p.dir, { identity });
    await git.sync(other, { identity }); o = await git.getState(other); assert.equal(o.remote.behind, 0); assert.equal(lf(require('fs').readFileSync(path.join(other, 'a.txt'))), '我\n');
    await git.disconnectRemote(p.dir); assert.equal((await p.state()).remote, null);
    await p.done();
  });
  it('雲端已有不相關的內容時先詢問', async () => {
    const p = await project(); const url = await cloud(p); const q = await project('別的');
    for (const x of [p, q]) { await git.initRepo(x.dir); await x.write(x === p ? 'p' : 'q', '1'); await x.save('一'); await git.connectRemote(x.dir, { url }); }
    await git.sync(q.dir, { identity });
    await assert.rejects(git.sync(p.dir, { identity }), code('UNRELATED'));
    await git.sync(p.dir, { identity, allowUnrelated: true }); assert.ok(p.has('q') && p.has('p'));
    await p.done(); await q.done();
  });
  it('網址檢查與失敗清理', async () => {
    const p = await project();
    for (const url of ['', 'ext::sh -c x', '--upload-pack=x', 'hello']) await assert.rejects(git.clone({ url, parent: p.root }), code('BAD_URL'));
    await assert.rejects(git.clone({ url: 'file:///nope/none.git', parent: p.root })); assert.equal(require('fs').existsSync(path.join(p.root, 'none')), false);
    await p.done();
  });
  it('自動在 GitHub 建立專案（假的伺服器與登入）', async () => {
    const p = await project(); await git.initRepo(p.dir);
    await git.run(p.dir, ['config', '--add', 'credential.helper', '']);
    await git.run(p.dir, ['config', '--add', 'credential.helper', '!f() { echo username=u; echo password=fake; }; f']);
    let got; let status = 201;
    const srv = http.createServer((q, r) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { got = { auth: q.headers.authorization, body: JSON.parse(b), url: q.url }; r.writeHead(status); r.end(JSON.stringify({ clone_url: 'https://github.com/u/x.git', html_url: 'https://github.com/u/x' })); }); });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const apiBase = `http://127.0.0.1:${srv.address().port}`;
    await git.createOnGitHub(p.dir, { name: '我的 proj', apiBase });
    assert.deepEqual(got, { auth: 'Bearer fake', body: { name: 'proj', private: true }, url: '/user/repos' });
    assert.equal((await p.state()).remote.url, 'https://github.com/u/x.git');
    status = 422; await assert.rejects(git.createOnGitHub(p.dir, { name: 'proj', apiBase }), code('EXISTS'));
    srv.close(); await p.done();
  });
});
