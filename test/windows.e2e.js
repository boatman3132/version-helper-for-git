'use strict';
/**
 * 在 Windows 上真的安裝、更新、用右鍵選單開啟、再移除：npm run test:windows
 * 安裝上一個公開的版本，讓它從這台電腦上假的下載頁，更新成 dist/ 裡的版本。
 * 後面加上 github，改成安裝倒數第二個公開的版本，從真正的 GitHub 更新到最新的公開版本。
 * 會動到這個帳號安裝的 App 和設定，所以只在 GitHub 的自動測試裡執行（有 CI 這個環境變數）。
 * 前面加上 SHOTS=資料夾，會存下整個螢幕的畫面。
 */
const real = { ...process.env }; // helpers 會換掉使用者資料夾，啟動 App 時要用原本的
const { _electron } = require('playwright-core');
const asar = require('@electron/asar');
const assert = require('node:assert/strict');
const { execFileSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { version: built, build } = require('../package.json');
const { updateFile } = require('../src/core/platform');
const { isNewer, SOURCE } = require('../src/core/update');
const { serve } = require('./fake-release');
const { git, identity: me } = require('./helpers');

const SHOTS = process.env.SHOTS && path.resolve(process.env.SHOTS);
const GITHUB = process.argv[2] === 'github';
const data = path.join(real.APPDATA ?? '', build.productName);
const updates = path.join(real.LOCALAPPDATA ?? '', 'version-helper-update');
const KEYS = ['Directory\\shell\\GitSimple', 'Directory\\Background\\shell\\GitSimple'].map((k) => `HKCU:\\Software\\Classes\\${k}`);
const LABEL = 'Open with Version Helper'; // 自動測試的 Windows 是英文的
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
async function until(what, f, seconds = 90) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(300)) { const r = await f(); if (r) return r; }
  throw new Error(`等不到：${what}`);
}
/** 執行 PowerShell，回傳 JSON 的結果。args 會變成 $a，不用處理引號 */
function ps(script, ...args) {
  const code = `$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8; $a=ConvertFrom-Json $env:PS_ARGS; $r=@(& { ${script} }); ConvertTo-Json -InputObject $r -Depth 4 -Compress`;
  return JSON.parse(execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(code, 'utf16le').toString('base64')], { encoding: 'utf8', env: { ...real, PS_ARGS: JSON.stringify(args) } }).trim() || '[]');
}
const settings = () => { try { return JSON.parse(fs.readFileSync(path.join(data, 'settings.json'), 'utf8')); } catch { return {}; } };
/** 右鍵選單的文字和指令；沒有的話是空的 */
const menus = () => ps('foreach ($k in $a) { if (Test-Path $k) { @{ text = (Get-Item $k).GetValue(""); icon = (Get-Item $k).GetValue("Icon"); run = (Get-Item "$k\\command").GetValue("") } } }', ...KEYS);
const exeFile = () => /^"([^"]+)" "%V"$/.exec(menus()[0]?.run)?.[1];
const running = (exe) => ps('Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -eq $a[0] -and $_.CommandLine -notmatch "--type=" } | ForEach-Object { $_.ProcessId }', exe);
const versionOf = (exe) => { asar.uncacheAll(); return JSON.parse(asar.extractFile(path.join(path.dirname(exe), 'resources/app.asar'), 'package.json')).version; }; // 更新後檔案換過了，不能用上次讀到的
const screen = (name) => SHOTS && ps('Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[Windows.Forms.SystemInformation]::VirtualScreen; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen($b.Location,[Drawing.Point]::Empty,$b.Size); $i.Save($a[0])', path.join(SHOTS, `${name}.png`));
/** 安裝程式打開的 App 沒有測試用的連線，所以像螢幕報讀軟體一樣，讀出視窗裡的文字 */
const words = (pid) => ps(`Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes; $ui=[Windows.Automation.AutomationElement]; $all=[Windows.Automation.Condition]::TrueCondition
  foreach ($w in $ui::RootElement.FindAll('Children', (New-Object Windows.Automation.PropertyCondition($ui::ProcessIdProperty, [int]$a[0])))) { foreach ($e in $w.FindAll('Descendants', $all)) { $e.Current.Name; $v=$null; if ($e.TryGetCurrentPattern([Windows.Automation.ValuePattern]::Pattern, [ref]$v)) { $v.Current.Value } } }`, pid).filter(Boolean);
async function sees(exe, ...want) {
  let got = [];
  await until(`視窗裡的文字 ${want.join('、')}`, () => { const [pid] = running(exe); got = pid ? words(pid) : []; return want.every((x) => got.some((s) => s.includes(x))); }).catch((e) => { throw Object.assign(e, { got }); });
}
const stop = async (exe) => { for (const pid of running(exe)) try { process.kill(pid); } catch { /* 剛好自己關閉了 */ } await until('App 關閉', () => !running(exe).length, 20); };

const headers = real.GH_TOKEN ? { Authorization: `Bearer ${real.GH_TOKEN}` } : {};
async function releases() {
  const res = await fetch(SOURCE.replace('/latest', '?per_page=20'), { headers }); assert.ok(res.ok, `查不到公開的版本：${res.status}`);
  return (await res.json()).filter((r) => !r.draft && !r.prerelease).map((r) => ({ version: r.tag_name.slice(1), files: r.assets })).sort((a, b) => (isNewer(a.version, b.version) ? -1 : 1));
}
async function installer({ version, files }, root) {
  const name = updateFile(version, 'win32'); const file = path.join(root, name);
  if (!fs.existsSync(file)) { const res = await fetch(files.find((f) => f.name === name).browser_download_url); assert.ok(res.ok); fs.writeFileSync(file, Buffer.from(await res.arrayBuffer())); }
  return file;
}
/** 安裝好，並確認右鍵選單 */
function install(file, version) {
  execFileSync(file, ['/S'], { env: real });
  const exe = exeFile(); assert.ok(exe && fs.existsSync(exe), '安裝後找不到 App'); assert.equal(versionOf(exe), version);
  for (const m of menus()) assert.deepEqual([m.icon, m.run], [exe, `"${exe}" "%V"`]); assert.equal(menus().length, 2);
  return exe;
}
/** 移除之後，App 和右鍵選單都不見，使用者的設定留著 */
async function uninstall(exe) {
  const kept = fs.readFileSync(path.join(data, 'settings.json'), 'utf8');
  const [file] = ps('Get-ChildItem "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall" | Where-Object { $_.GetValue("DisplayName") -like "$($a[0])*" } | ForEach-Object { $_.GetValue("UninstallString") }', build.productName).map((s) => /^"([^"]+)"/.exec(s)[1]);
  execFileSync(file, ['/S'], { env: real });
  await until('移除完成', () => !fs.existsSync(exe) && !menus().length); assert.equal(fs.readFileSync(path.join(data, 'settings.json'), 'utf8'), kept);
}
async function folder(root, name) {
  const dir = path.join(root, name); fs.mkdirSync(dir); await git.initRepo(dir);
  fs.writeFileSync(path.join(dir, 'a.txt'), '1\n'); await git.commit(dir, { message: '初稿', identity: me }); fs.writeFileSync(path.join(dir, 'a.txt'), '2\n');
  return dir;
}
const prepare = (more) => { for (const d of [data, updates]) fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(data); fs.writeFileSync(path.join(data, 'settings.json'), JSON.stringify({ identity: me, lang: 'zh-TW', ...more })); };
/** 更新之後：新版自己打開、設定還在、更新檔清掉了 */
async function updated(exe, to, dir) {
  await until('新版打開', () => settings().version === to && running(exe).length === 1, 180);
  assert.equal(versionOf(exe), to); assert.equal(exeFile(), exe, '安裝位置不變'); assert.deepEqual(menus().map((m) => m.text), [LABEL, LABEL]); // 0.4.0 以前固定是中文
  await until('清掉安裝檔', () => !fs.existsSync(updates) || !fs.readdirSync(updates).length, 20);
  const s = settings(); assert.deepEqual([s.identity, s.recent, s.update], [me, [dir], {}], '設定要留著');
}

(async () => {
  if (process.platform !== 'win32' || !real.CI) { console.log('這個測試會真的安裝和移除 App，只在 GitHub 的 Windows 自動測試裡執行'); return; }
  assert.equal(menus().length, 0, '這台電腦已經安裝過'); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'gs-win-')));
  const all = await releases(); const to = GITHUB ? all[0].version : built; const from = all.find((r) => isNewer(to, r.version));
  const file = await installer(from, root); const dir = await folder(root, '旅遊 手冊');
  const site = GITHUB ? null : await serve({ version: to, file: path.join(__dirname, '../dist', updateFile(to)) });
  const env = { ...real, ...(site && { GIT_SIMPLE_UPDATE: site.url }) }; delete env.ELECTRON_RUN_AS_NODE;

  { // 打開時詢問 → 更新 → 自己重新打開，回到同一個專案，打到一半的說明還在
    prepare({ recent: [dir] }); const exe = install(file, from.version);
    const e = await _electron.launch({ executablePath: exe, args: [], env }); const w = await e.firstWindow(); w.setDefaultTimeout(30e3);
    const press = (name) => w.locator('dialog').getByRole('button', { name }).click();
    if (site) site.hold = true; // 還沒打好字之前，先不要下載完
    await w.locator('dialog').getByText(`你現在用的是 ${from.version} 版`).waitFor(); await press('更新');
    await w.getByRole('button', { name: /^旅遊 手冊/ }).click(); await w.fill('#message', '打到一半'); if (site) site.hold = false;
    await w.locator('#update', { hasText: '新版本準備好了' }).waitFor({ timeout: 600e3 }); await w.click('#update'); screen('1準備好了');
    const closed = e.waitForEvent('close'); await press('重新開啟並更新'); await closed; const start = Date.now();
    await updated(exe, to, dir); const took = Date.now() - start;
    await sees(exe, '旅遊 手冊', '打到一半'); screen('2更新後');
    console.log(`✔ 按下更新：${from.version} → ${to}，重新打開花了 ${(took / 1000).toFixed(1)} 秒`);

    // App 開著時，從檔案總管的右鍵選單開啟另一個資料夾；再試一次 App 沒有開著的時候
    const verbs = (d) => ps('(New-Object -ComObject Shell.Application).Namespace($a[0]).Self.Verbs() | ForEach-Object { $_.Name }', d);
    const invoke = (d) => ps('(New-Object -ComObject Shell.Application).Namespace($a[0]).Self.InvokeVerb("GitSimple"); Start-Sleep 2', d);
    const second = await folder(root, '第二個 資料夾 (1)'); assert.ok(verbs(second).includes(LABEL), `右鍵選單：${verbs(second)}`);
    invoke(second); await until('開啟第二個資料夾', () => settings().recent[0] === second); await sees(exe, '第二個 資料夾 (1)'); assert.equal(running(exe).length, 1, '不會多開一個'); screen('3右鍵開啟');
    await stop(exe); invoke(dir); await until('開啟原本的資料夾', () => settings().recent[0] === dir); await sees(exe, '旅遊 手冊');
    // 在資料夾裡面的空白處按右鍵：檔案總管會把 %V 換成那個資料夾
    const [, app, rest] = /^"([^"]+)" (.+)$/.exec(menus()[1].run); spawn(app, [rest.replace('%V', second)], { windowsVerbatimArguments: true, env: real, detached: true, stdio: 'ignore' }).unref();
    await until('從空白處開啟', () => settings().recent[0] === second);
    console.log(`✔ 右鍵選單「${LABEL}」`);
    await stop(exe); await uninstall(exe); console.log('✔ 移除');
  }
  { // 選了自動更新：在背景下載 → 關閉 → 下次打開時已經是新版
    prepare({ recent: [dir], updates: 'auto' }); const exe = install(file, from.version); const open = () => spawn(exe, [], { env, detached: true, stdio: 'ignore' }).unref();
    open(); await until('下載好', () => settings().update?.ready?.version === to, 600); await stop(exe);
    const start = Date.now(); open(); await updated(exe, to, dir); console.log(`✔ 自動更新：${from.version} → ${to}，打開並換上新版花了 ${((Date.now() - start) / 1000).toFixed(1)} 秒`);
    await sees(exe, '旅遊 手冊'); await stop(exe); await uninstall(exe);
  }
  site?.close(); fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }); process.exit(0);
})().catch((e) => { try { screen('失敗'); } catch { /* 沒有畫面 */ } console.error('✘', e, settings()); process.exit(1); });
