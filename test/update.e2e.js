'use strict';
/**
 * 用打包好的 App 真的更新一次（只能在 Mac 執行，要先打包）：npm run test:update
 * 把成品複製一份、改成很舊的版本，讓它從這台電腦上假的下載頁，更新成 dist/ 裡的正式版本。
 * 公開新版本之後，再用 npm run test:update -- github，從真正的 GitHub 更新一次。
 * 前面加上 SHOTS=資料夾，會存下更新後的畫面。
 */
const { _electron, chromium } = require('playwright-core');
const asar = require('@electron/asar');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { version, build } = require('../package.json');
const { updateFile } = require('../src/core/platform');
const { serve } = require('./fake-release');
const { git, identity: me } = require('./helpers');

const { SHOTS } = process.env;
const GITHUB = process.argv[2] === 'github';
const dist = path.join(__dirname, '../dist');
const NAME = `${build.productName}.app`;
const OLD = '0.0.1'.padEnd(version.length, '0'); // 長度要和目前的版本一樣，才能直接改在檔案裡
const pack = (app) => fs.readFileSync(path.join(app, 'Contents/Resources/app.asar'));
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
async function until(what, f, seconds = 60) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(100)) { const r = await f(); if (r) return r; }
  throw new Error(`等不到：${what}`);
}

/** 把打包好的 App 複製一份，改成舊的版本 */
function oldApp(root) {
  const app = path.join(root, '應用程式', NAME);
  fs.mkdirSync(path.dirname(app));
  execFileSync('cp', ['-cR', path.join(dist, 'mac-arm64', NAME), app]);
  const file = path.join(app, 'Contents/Resources/app.asar');
  const [data, info] = [fs.readFileSync(file), asar.extractFile(file, 'package.json')];
  const old = Buffer.from(info.toString().replace(`"version": "${version}"`, `"version": "${OLD}"`));
  assert.ok(old.length === info.length && !old.equals(info));
  old.copy(data, data.indexOf(info));
  fs.writeFileSync(file, data);
  for (const key of ['CFBundleShortVersionString', 'CFBundleVersion']) execFileSync('plutil', ['-replace', key, '-string', OLD, path.join(app, 'Contents/Info.plist')]);
  execFileSync('codesign', ['--force', '-s', '-', app], { stdio: 'ignore' });
  return app;
}

async function setup(name, settings) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'gs-real-')));
  const [app, data, dir] = [oldApp(root), path.join(root, 'data'), path.join(root, '旅遊 手冊')];
  fs.mkdirSync(data); fs.mkdirSync(dir);
  await git.initRepo(dir); fs.writeFileSync(path.join(dir, 'a.txt'), '1\n'); await git.commit(dir, { message: '初稿', identity: me }); fs.writeFileSync(path.join(dir, 'a.txt'), '2\n');
  fs.writeFileSync(path.join(data, 'settings.json'), JSON.stringify({ identity: me, recent: [dir], ...settings }));
  for (const d of ['old', 'new/以前的.app']) { fs.mkdirSync(path.join(data, 'update', d), { recursive: true }); fs.copyFileSync(path.join(app, 'Contents/Resources/app.asar'), path.join(data, 'update', d, 'app.asar')); } // 以前更新時留下的檔案
  const site = GITHUB ? null : await serve({ version, file: path.join(dist, updateFile(version)) });
  const t = {
    root, app, data, dir, site,
    settings: () => { try { return JSON.parse(fs.readFileSync(path.join(data, 'settings.json'), 'utf8')); } catch { return {}; } },
    /** 這一份 App 的主程式。位置是剛剛才產生的，不會和其他 App 混在一起 */
    running: () => spawnSync('pgrep', ['-f', `^${app}/Contents/MacOS/`], { encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean).map(Number),
    /** 連到已經打開的 App 的視窗 */
    connect: async () => {
      const page = await until('App 的視窗', async () => {
        try { // 重新打開後，連線的位置會改變，所以每次都要重新讀取
          t.browser = await chromium.connectOverCDP(`http://127.0.0.1:${fs.readFileSync(path.join(data, 'DevToolsActivePort'), 'utf8').split('\n')[0]}`);
          return t.browser.contexts()[0]?.pages()[0];
        } catch { return null; }
      });
      page.setDefaultTimeout(8000);
      return page;
    },
    /** 更新之後的 App 要和正式版本完全一樣，而且沒有留下用不到的檔案 */
    check: async (page) => {
      await until('更新完的紀錄', () => t.settings().version === version);
      assert.equal(execFileSync('plutil', ['-extract', 'CFBundleShortVersionString', 'raw', path.join(app, 'Contents/Info.plist')], { encoding: 'utf8' }).trim(), version);
      execFileSync('codesign', ['--verify', '--deep', '--strict', app]);
      if (!GITHUB) assert.ok(pack(app).equals(pack(path.join(dist, 'mac-arm64', NAME))), '內容和正式版本不同');
      assert.deepEqual(fs.readdirSync(path.dirname(app)), [NAME]);
      const left = () => fs.readdirSync(path.join(data, 'update'));
      await until('清掉舊版', () => left().length === 0, 10).catch((e) => { if (process.env.KEEP) { console.log(root); process.exit(1); } throw Object.assign(e, { left: left() }); });
      const s = t.settings(); assert.deepEqual([s.identity, s.recent, s.update], [me, [dir], {}], '設定要留著');
      assert.equal(t.running().length, 1, '只有新版在執行');
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
    },
    stop: async (how = 'SIGTERM') => { for (const pid of t.running()) process.kill(pid, how); await until('App 關閉', () => !t.running().length, 15); },
    end: async () => { await t.browser?.close().catch(() => {}); await t.stop('SIGKILL'); site?.close(); fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }); },
  };
  return t;
}

const SETTINGS = { 自動更新: { updates: 'auto' } };
const flows = {
  /** 打開時詢問 → 更新 → 重新開啟，回到同一個專案 */
  async 按下更新(t) {
    const env = { ...process.env, ...(t.site && { GIT_SIMPLE_UPDATE: t.site.url }) }; delete env.ELECTRON_RUN_AS_NODE;
    const e = await _electron.launch({ executablePath: path.join(t.app, 'Contents/MacOS', build.productName), args: [`--user-data-dir=${t.data}`], env });
    const w = await e.firstWindow(); w.setDefaultTimeout(15e3);
    if (t.site) t.site.hold = true; // 還沒打好字之前，先不要下載完
    const press = (name) => w.locator('dialog').getByRole('button', { name }).click();
    await w.locator('dialog').getByText(`你現在用的是 ${OLD} 版`).waitFor(); await press('更新');
    await w.getByRole('button', { name: /^旅遊 手冊/ }).click(); await w.fill('#message', '打到一半'); if (t.site) t.site.hold = false;
    await w.locator('#update', { hasText: '新版本準備好了' }).waitFor({ timeout: 600e3 }); await w.click('#update');
    const closed = e.waitForEvent('close'); await press('重新開啟並更新'); await closed;
    const start = Date.now(); const page = await t.connect();
    await page.waitForFunction(() => document.querySelector('#message')?.value === '打到一半'); const took = Date.now() - start;
    assert.equal(await page.locator('#project').textContent(), '旅遊 手冊');
    await t.check(page);
    return `重新打開花了 ${(took / 1000).toFixed(1)} 秒`;
  },
  /** 選了自動更新：從 Finder 打開 → 在背景下載 → 關閉 → 下次打開時已經是新版 */
  async 自動更新(t) {
    const open = () => execFileSync('open', ['-n', ...(t.site ? ['--env', `GIT_SIMPLE_UPDATE=${t.site.url}`] : []), t.app, '--args', `--user-data-dir=${t.data}`, '--remote-debugging-port=0']);
    open(); let page = await t.connect();
    await until('下載好', () => t.settings().update?.ready?.version === version, 600);
    await page.locator('#update', { hasText: '新版本準備好了' }).waitFor(); assert.equal(await page.locator('dialog').count(), 0, '不會跳出視窗');
    await t.browser.close(); await t.stop(); fs.rmSync(path.join(t.data, 'DevToolsActivePort'), { force: true });
    const start = Date.now(); open(); await until('換成新版', () => t.settings().version === version); page = await t.connect();
    await page.getByText('選一個資料夾').waitFor(); const took = Date.now() - start;
    await t.check(page);
    return `打開並換上新版花了 ${(took / 1000).toFixed(1)} 秒`;
  },
};

(async () => {
  if (process.platform !== 'darwin') { console.log('這個測試只能在 Mac 執行'); return; }
  for (const [name, flow] of Object.entries(flows)) {
    const t = await setup(name, SETTINGS[name]);
    try { console.log(`✔ ${name}：${OLD} → ${version}，${await flow(t)}`); } finally { await t.end(); }
  }
})().catch((e) => { console.error('✘', e); process.exit(1); });
