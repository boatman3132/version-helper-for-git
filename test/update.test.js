'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const u = require('../src/core/update');
const platform = require('../src/core/platform');
const { serve, NOTES } = require('./fake-release');
const { code } = require('./helpers');

const mac = process.platform === 'darwin';
const temp = (t) => { const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'gs-update-'))); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const until = async (f, what = '狀態') => { for (let i = 0; i < 300; i++) { if (f()) return; await new Promise((r) => { setTimeout(r, 10); }); } assert.fail(`等不到${what}`); };
/** 一個完整的更新環境：假的下載頁、設定，以及記下所有狀態 */
async function setup(t, { site: opts, current = '0.4.0', saved = {}, ...more } = {}) {
  const root = temp(t); const site = await serve(opts); t.after(site.close);
  const box = { saved: { ...saved } }; const seen = [];
  const make = (extra) => u.createUpdater({ current, app: path.join(root, 'App.app'), dir: path.join(root, 'update'), fetch, source: () => site.url, real: false,
    settings: () => structuredClone(box.saved), save: (p) => { box.saved = JSON.parse(JSON.stringify({ ...box.saved, ...p })); }, notify: (s) => seen.push(s), ...more, ...extra });
  return { root, site, box, seen, make, up: make(), dir: path.join(root, 'update'), files: () => (fs.existsSync(path.join(root, 'update')) ? fs.readdirSync(path.join(root, 'update')).sort() : []) };
}

test('版本的新舊', () => {
  for (const [a, b] of [['0.4.1', '0.4.0'], ['0.10.0', '0.9.9'], ['1.0.0', '0.99.99'], ['0.4.10', '0.4.9']]) { assert.equal(u.isNewer(a, b), true, `${a} > ${b}`); assert.equal(u.isNewer(b, a), false); }
  assert.equal(u.isNewer('0.4.0', '0.4.0'), false);
});

test('從 GitHub 的回答找出新版本，兩個平台各用各的檔案', () => {
  const asset = (name) => ({ name, state: 'uploaded', size: 10, digest: `sha256:${'a'.repeat(64)}`, browser_download_url: `https://github.com/boatman3132/version-helper-for-git/releases/download/v0.5.0/${name}` });
  const release = (more) => ({ tag_name: 'v0.5.0', draft: false, prerelease: false, body: NOTES, assets: ['VersionHelper-0.5.0-mac-arm64.dmg', 'VersionHelper-0.5.0-mac-update.zip', 'VersionHelper-0.5.0-win-x64.exe'].map(asset), ...more });
  const find = (r, on, current = '0.4.0') => u.readRelease(r, current, { on });
  assert.equal(find(release(), 'darwin').file, 'VersionHelper-0.5.0-mac-update.zip');
  assert.equal(find(release(), 'win32').file, 'VersionHelper-0.5.0-win-x64.exe');
  for (const on of ['darwin', 'win32']) {
    assert.equal(find(release(), on, '0.5.0'), null, '已經是最新的');
    assert.equal(find(release(), on, '0.6.0'), null, '比 GitHub 上的還新');
    assert.equal(find(release({ draft: true }), on), null); assert.equal(find(release({ prerelease: true }), on), null);
    assert.equal(find(release({ tag_name: 'nightly' }), on), null); assert.equal(find({}, on), null); assert.equal(find(null, on), null);
    const broken = (patch) => release({ assets: release().assets.map((a) => ({ ...a, ...patch })) });
    assert.equal(find(broken({ digest: null }), on), null, '沒有辦法核對的檔案不使用');
    assert.equal(find(broken({ state: 'starter' }), on), null, '還沒上傳完');
    assert.equal(find(broken({ browser_download_url: 'https://example.invalid/x' }), on), null, '只從自己的下載頁下載');
    assert.equal(find(broken({ browser_download_url: 'https://github.com/someone/else/releases/download/v0.5.0/x' }), on), null);
  }
  assert.equal(find(release({ assets: [asset('VersionHelper-0.5.0-win-x64.exe')] }), 'darwin'), null, '還沒有這個平台的檔案');
});

test('發布說明只取「這個版本改了什麼」，轉成純文字', () => {
  assert.deepEqual(u.readNotes(NOTES), [{ t: '#', text: '歷史紀錄更好找' }, { t: '-', text: '可以輸入文字尋找版本，詳細用法請看說明書。' }, { t: '-', text: '重要的版本會用 標籤 標示出來。' }, { t: '#', text: '修正的問題' }, { t: '-', text: '檔案很多時，畫面不會再停住。' }]);
  assert.deepEqual(u.readNotes('## 這個版本改了什麼\r\n\r\n- 一\r\n- 二'), [{ t: '-', text: '一' }, { t: '-', text: '二' }]);
  assert.deepEqual(u.readNotes('沒有這一段'), []); assert.deepEqual(u.readNotes(null), []);
});

test('打開時詢問 → 下載 → 準備好；過程中畫面會收到進度', async (t) => {
  const { up, site, seen, box, files } = await setup(t);
  await up.watch(true);
  assert.deepEqual({ ...up.state(), notes: up.state().notes.length, size: up.state().size }, { status: 'found', ask: true, blocked: null, version: '9.9.9', size: 3e6, notes: 5, current: '0.4.0', prefer: 'ask' });
  up.accept(); up.accept(); // 連按兩次也只下載一次
  await until(() => up.state().status === 'ready');
  assert.equal(up.state().ask, true, '準備好了要通知使用者'); assert.deepEqual(files(), [site.name]);
  assert.equal(box.saved.update.ready.version, '9.9.9'); assert.equal(box.saved.updates, undefined, '沒有勾選就不會改設定');
  const steps = seen.filter((s) => s.status === 'downloading').map((s) => s.percent); assert.deepEqual(steps, [...steps].sort((a, b) => a - b)); assert.ok(steps.length > 5 && steps.at(-1) === 100);
  assert.deepEqual(site.asked, ['/latest', `/files/${site.name}`]);
  for (const h of site.seen) assert.deepEqual([h.cookie, h.authorization, h['user-agent']], [undefined, undefined, 'VersionHelper'], '不會帶任何帳號資料');
});

test('先不要：一週內打開時不再問，但提示還在；之後會再問，更新的版本也會馬上問', async (t) => {
  const { up, make, box, site } = await setup(t);
  await up.watch(true); up.later(); assert.equal(up.state().ask, false); assert.equal(up.state().status, 'found');
  let next = make(); await next.watch(true); assert.equal(next.state().ask, false); assert.equal(next.state().status, 'found');
  box.saved.update.later.until = Date.now() - 1; next = make(); await next.watch(true); assert.equal(next.state().ask, true);
  next.later(); site.publish('9.9.10'); next = make(); await next.watch(true); assert.equal(next.state().version, '9.9.10'); assert.equal(next.state().ask, true);
});

test('開著的時候每天查一次，不會跳出詢問；一小時內重開視窗不重查', async (t) => {
  const { up, site } = await setup(t); t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  await up.watch(false); assert.equal(up.state().status, 'found'); assert.equal(up.state().ask, false);
  t.mock.timers.tick(23 * 3600e3); await up.watch(false); assert.equal(site.asked.length, 1); t.mock.timers.tick(2 * 3600e3); await up.watch(false); assert.equal(site.asked.length, 2);
  await up.watch(true); assert.equal(site.asked.length, 2); t.mock.timers.tick(2 * 3600e3); await up.watch(true); assert.equal(site.asked.length, 3); assert.equal(up.state().ask, true);
});

test('自動更新：不用詢問就在背景下載；斷線時不打擾，下次接著下載', async (t) => {
  const { up, make, site, files, seen } = await setup(t, { site: { seconds: 0.2 }, saved: { updates: 'auto' } });
  site.cut = 1e6; await up.watch(true); await until(() => up.state().status === 'downloading'); await until(() => up.state().status === 'found'); assert.equal(up.state().ask, false); assert.deepEqual(files(), [`${site.name}.part`]);
  site.cut = Infinity; const next = make(); await next.watch(true); await until(() => next.state().status === 'ready'); assert.equal(next.state().ask, false, '不會跳出視窗');
  assert.match(site.asked.at(-1), / bytes=\d+-$/); assert.ok(Number(site.asked.at(-1).match(/=(\d+)/)[1]) > 0); assert.ok(!seen.some((s) => s.ask || s.status === 'failed'));
});

test('不要檢查：完全不連線；下載到一半關掉會停止並刪除檔案', async (t) => {
  const off = await setup(t, { saved: { updates: 'off' } }); await off.up.watch(true); await off.up.watch(false); assert.deepEqual(off.site.asked, []);
  assert.equal((await off.up.check()).status, 'found', '自己按「檢查更新」還是可以查');
  const { up, box, files } = await setup(t, { site: { seconds: 2 } }); await up.watch(true); up.accept(); await until(() => up.state().percent > 5);
  await up.setPrefer('off'); assert.deepEqual([up.state().status, up.state().prefer, box.saved.updates, files()], ['none', 'off', 'off', []]);
  await assert.rejects(up.setPrefer('x'), code('BAD_CHOICE'));
  // 準備好之後才關掉：下次打開也不會換上
  const c = await setup(t); await c.up.watch(true); c.up.accept(); await until(() => c.up.state().status === 'ready'); await c.up.setPrefer('off'); assert.equal(await c.make().apply({}), false); assert.deepEqual(c.files(), []);
  // 關掉之後自己檢查、自己下載的，下次打開還是要換上
  await c.up.check(); c.up.accept(); await until(() => c.up.state().status === 'ready'); assert.equal(await c.make().apply({}), true);
});

test('查不到新版本時：自動檢查不打擾，自己按的話會說明原因', async (t) => {
  const { up, site } = await setup(t);
  for (const status of [403, 429, 500, 503]) { site.status = status; await up.watch(true); assert.equal(up.state().status, 'none'); await assert.rejects(up.check(), code('BUSY')); }
  site.status = 200; site.page = '<html>請先登入無線網路</html>'; await assert.rejects(up.check(), code('BUSY'), '網路登入頁不能當成已經是最新版'); site.page = null;
  site.status = 404; assert.equal((await up.check()).status, 'none', '還沒有發布任何版本'); site.status = 200;
  assert.equal((await up.check()).status, 'found'); site.close();
  const gone = await setup(t); gone.site.close(); await gone.up.watch(true); assert.equal(gone.up.state().status, 'none'); await assert.rejects(gone.up.check(), code('OFFLINE'));
});

test('下載中斷：說明原因，再試一次會接著下載', async (t) => {
  const { up, site, files } = await setup(t, { site: { seconds: 0.2 } }); await up.watch(true); site.cut = 2e6;
  up.accept(); await until(() => up.state().status === 'failed'); assert.match(up.state().message, /斷線/);
  assert.deepEqual(files(), [`${site.name}.part`]); site.cut = Infinity; up.accept(); await until(() => up.state().status === 'ready'); assert.ok(Number(/bytes=(\d+)-/.exec(site.asked.at(-1))?.[1]) > 1e6); assert.deepEqual(files(), [site.name]);
});

test('對方不能接著下載時，從頭開始；下載頁的檔案不見了會說明', async (t) => {
  const { up, site } = await setup(t); await up.watch(true); site.cut = 1e6; up.accept(); await until(() => up.state().status === 'failed');
  site.cut = Infinity; site.range = false; up.accept(); await until(() => up.state().status === 'ready');
  const b = await setup(t); await b.up.watch(true); b.site.gone = true; b.up.accept(); await until(() => b.up.state().status === 'failed');
});

test('檔案和 GitHub 上的不一樣時不使用，也不會留下來', async (t) => {
  for (const body of [Buffer.alloc(3e6, 1), Buffer.alloc(4e6, 1)]) {
    const { up, site, files, box } = await setup(t); await up.watch(true); const good = site.body; site.body = body;
    up.accept(); await until(() => up.state().status === 'failed'); assert.match(up.state().message, /不一樣/); assert.deepEqual(files(), []); assert.equal(box.saved.update?.ready, undefined);
    site.body = good; up.accept(); await until(() => up.state().status === 'ready');
  }
});

test('很久沒有收到資料就當作斷線；取消下載會馬上停', async (t) => {
  const dir = temp(t); const site = await serve(); t.after(site.close); const info = u.readRelease(await (await fetch(site.url)).json(), '0.4.0', { files: 'http://127.0.0.1' });
  site.cut = 1e6; site.stall = true; const start = Date.now(); await assert.rejects(u.download(info, dir, { fetch, stall: 200 }), code('OFFLINE')); assert.ok(Date.now() - start < 3000);
  const b = await setup(t, { site: { seconds: 5 } }); await b.up.watch(true); b.up.accept(); await until(() => b.up.state().percent > 5); const at = Date.now(); b.up.cancel(); await until(() => b.up.state().status === 'found'); assert.ok(Date.now() - at < 1000); assert.equal(b.up.state().ask, false);
});

test('空間不夠時先說明，不會下載到一半才失敗', async (t) => {
  const { up, site } = await setup(t); await up.watch(true); const fsp = require('node:fs/promises'); t.mock.method(fsp, 'statfs', async () => ({ bavail: 10, bsize: 4096 }));
  up.accept(); await until(() => up.state().status === 'failed'); assert.match(up.state().message, /空間不夠.*1 GB/); assert.deepEqual(site.asked, ['/latest']);
});

test('下次打開時換上新版；只會試一次，沒有成功就請使用者自己下載', async (t) => {
  const { up, make, box, dir } = await setup(t); await up.watch(true); up.accept(); await until(() => up.state().status === 'ready');
  assert.equal(await make().apply({ dir: '/專案' }), true); assert.deepEqual(box.saved.update.back, { dir: '/專案' }); assert.equal(box.saved.update.ready, undefined);
  // 新版打開：回到原本的地方，清掉用不到的檔案
  fs.mkdirSync(path.join(dir, 'old')); const fresh = make({ current: '9.9.9' }); box.saved.version = '0.4.0'; assert.equal(await fresh.apply({}), false);
  assert.deepEqual(await fresh.settle(), { updated: '9.9.9', back: { dir: '/專案' } }); await until(() => fs.readdirSync(dir).length === 0, '清理'); assert.equal(box.saved.version, '9.9.9'); assert.deepEqual(await fresh.settle(), { updated: null, back: undefined });
  // 檔案被動過：不安裝，照常打開舊版
  const b = await setup(t); await b.up.watch(true); b.up.accept(); await until(() => b.up.state().status === 'ready'); fs.appendFileSync(path.join(b.dir, b.site.name), 'x'); const again = b.make(); assert.equal(await again.apply({}), false); assert.equal(b.box.saved.update.back, undefined);
  await again.watch(true); assert.equal(again.state().blocked, null); again.accept(); await until(() => again.state().status === 'ready');
});

test('App 啟動時的整理：第一次使用不會說已更新；還沒下載完的新版留著', async (t) => {
  const { up, box, dir } = await setup(t); fs.mkdirSync(dir); for (const f of ['VersionHelper-9.9.9-win-x64.exe.part', 'VersionHelper-0.3.0-win-x64.exe', 'VersionHelper-0.4.0-mac-update.zip', 'x']) fs.writeFileSync(path.join(dir, f), 'x'); fs.mkdirSync(path.join(dir, 'new'));
  assert.deepEqual(await up.settle(), { updated: null, back: undefined }); assert.equal(box.saved.version, '0.4.0'); await until(() => fs.readdirSync(dir).length === 1, '清理'); assert.deepEqual(fs.readdirSync(dir), ['VersionHelper-9.9.9-win-x64.exe.part']);
});

test('Windows：用安裝程式更新的方式啟動；沒辦法啟動時會說明', { skip: process.platform === 'win32' }, async (t) => {
  // 用另一個程序假裝成 Windows，檢查實際執行的指令
  const dir = temp(t); const exe = path.join(dir, 'setup.exe'); fs.writeFileSync(exe, `#!/bin/sh\necho "$@" "$(pwd)" > '${dir}/ran'\n`, { mode: 0o755 });
  const js = `Object.defineProperty(process,'platform',{value:'win32'});process.env.LOCALAPPDATA='C:/Users/x/AppData/Local';const p=require(${JSON.stringify(path.join(__dirname, '../src/core/platform.js'))});(async()=>{const o=[p.cannotUpdate('C:/x','C:/y'),p.updateDir('C:/Roaming'),await p.prepareUpdate('x','y','1.0.0')??null];await p.installUpdate(${JSON.stringify(exe)},${JSON.stringify(dir)},{});await p.installUpdate('${dir}/沒有這個',${JSON.stringify(dir)},{}).catch((e)=>o.push(e.code));console.log(JSON.stringify(o))})()`;
  assert.deepEqual(JSON.parse(execFileSync(process.execPath, ['-e', js], { encoding: 'utf8' })), [null, 'C:/Users/x/AppData/Local/version-helper-update', null, 'ENOENT']);
  await until(() => fs.existsSync(path.join(dir, 'ran')) && fs.readFileSync(path.join(dir, 'ran'), 'utf8').endsWith('\n'), '安裝程式'); assert.equal(fs.readFileSync(path.join(dir, 'ran'), 'utf8').trim(), `--updated ${dir}`);
});

/** 只有外殼的小 App，用來測試更換 */
function tinyApp(file, version, { id = 'tw.git-simple.app', system = '13.0', text = version } = {}) {
  fs.mkdirSync(path.join(file, 'Contents/MacOS'), { recursive: true });
  fs.writeFileSync(path.join(file, 'Contents/MacOS/run'), `#!/bin/sh\necho ${text}\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(file, 'Contents/Info.plist'), `<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>CFBundleExecutable</key><string>run</string><key>CFBundleIdentifier</key><string>${id}</string><key>CFBundleShortVersionString</key><string>${version}</string><key>LSMinimumSystemVersion</key><string>${system}</string></dict></plist>`);
  execFileSync('codesign', ['--force', '-s', '-', file], { stdio: 'ignore' });
}
const zipped = (dir, version, opts) => { const from = path.join(dir, `src-${Math.random()}`); tinyApp(path.join(from, '版本小幫手 for Git.app'), version, opts); const out = `${from}.zip`; execFileSync('ditto', ['-ck', '--keepParent', path.join(from, '版本小幫手 for Git.app'), out]); return out; };
const says = (app) => execFileSync(path.join(app, 'Contents/MacOS/run'), { encoding: 'utf8' }).trim();

test('Mac：解開、核對、換上新版；失敗時舊版還在', { skip: !mac }, async (t) => {
  const root = temp(t); const [app, dir] = [path.join(root, 'Apps/我改過名字 的 App.app'), path.join(root, 'data/update')]; tinyApp(app, '0.4.0'); fs.mkdirSync(dir, { recursive: true });
  const prepare = (opts, version = '9.9.9') => platform.prepareUpdate(zipped(root, '9.9.9', opts), dir, version);
  await assert.rejects(prepare({ id: 'com.example.other' }), /不是正確/); await assert.rejects(prepare({}, '9.9.8'), /不是正確/); await assert.rejects(prepare({ system: '99.1' }), (e) => e.code === 'OLD_SYSTEM' && e.message === 'macOS 99.1');
  fs.writeFileSync(path.join(root, 'bad.zip'), 'x'); await assert.rejects(platform.prepareUpdate(path.join(root, 'bad.zip'), dir, '9.9.9'));
  await prepare(); const next = path.join(dir, 'new/版本小幫手 for Git.app'); assert.equal(says(next), '9.9.9');
  // 準備好之後被改過：不會換上
  fs.appendFileSync(path.join(next, 'Contents/MacOS/run'), 'echo x\n'); await assert.rejects(platform.installUpdate('', dir, { app })); assert.equal(says(app), '0.4.0');
  // 換到一半失敗：還原成舊版
  await prepare(); const real = fs.renameSync; let n = 0; t.mock.method(fs, 'renameSync', (a, b) => { if (++n === 2) throw Object.assign(new Error('x'), { code: 'EPERM' }); return real(a, b); }); await assert.rejects(platform.installUpdate('', dir, { app }), { code: 'EPERM' }); t.mock.restoreAll(); assert.equal(says(app), '0.4.0'); assert.ok(!fs.existsSync(path.join(dir, 'old')));
});

test('Mac：不能更換的位置', { skip: !mac }, (t) => {
  const root = temp(t); const app = path.join(root, 'Apps/A.app'); tinyApp(app, '0.4.0'); const why = (a = app) => platform.cannotUpdate(a, root);
  assert.equal(why(), null); assert.equal(why('/private/var/folders/x/AppTranslocation/ABC/d/A.app'), 'moved'); 
  // 直接從下載的磁碟映像檔裡打開
  const [dmg, at] = [path.join(root, 'a.dmg'), path.join(root, 'mount')]; fs.mkdirSync(at); execFileSync('hdiutil', ['create', '-quiet', '-fs', 'HFS+', '-srcfolder', path.dirname(app), dmg]); execFileSync('hdiutil', ['attach', '-quiet', '-nobrowse', '-readonly', '-mountpoint', at, dmg]);
  try { assert.equal(why(path.join(at, 'A.app')), 'moved'); } finally { execFileSync('hdiutil', ['detach', '-quiet', '-force', at]); }
  fs.chmodSync(path.dirname(app), 0o555); assert.equal(why(), 'permission'); fs.chmodSync(path.dirname(app), 0o755);
});

test('Mac：完整流程，從下載到換上新版', { skip: !mac }, async (t) => {
  const box = temp(t); const { up, root, make, site } = await setup(t, { site: { file: zipped(box, '9.9.9') }, real: true }); const app = path.join(root, 'App.app'); tinyApp(app, '0.4.0');
  assert.ok(site.name.endsWith('mac-update.zip')); await up.watch(true); assert.equal(up.state().blocked, null); up.accept(); await until(() => up.state().status === 'ready'); assert.equal(says(app), '0.4.0', '還沒換');
  assert.equal(await make().apply({ dir: '/專案' }), true); assert.equal(says(app), '9.9.9'); assert.equal(says(path.join(root, 'update/old')), '0.4.0', '新版打開之前，舊版先留著');
  assert.deepEqual(await make({ current: '9.9.9' }).settle(), { updated: null, back: { dir: '/專案' } }); await until(() => fs.readdirSync(path.join(root, 'update')).length === 0, '清理'); assert.equal(says(app), '9.9.9');
});
