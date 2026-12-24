'use strict';
/** 核對 Mac 與 Windows 的成品：版本相同、程式內容相同、內建的 Git 完整，自動更新用的檔案可以使用 */
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const asar = require('@electron/asar');
const { updateFile, prepareUpdate } = require('../src/core/platform');
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const { version, build } = require('../package.json');
const readmes = ['README.md', ...fs.readdirSync(path.join(root, 'docs')).map((x) => `docs/${x}/README.md`).filter((f) => fs.existsSync(path.join(root, f)))].map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8')]);
const hash = (b) => createHash('sha256').update(b).digest('hex');
const walk = (d, base = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name), base) : [path.relative(base, path.join(d, e.name)).split(path.sep).join('/')])).sort();

// 讀 PDF 的套件只放用得到的檔案。升級之後檔名可能會變，所以要確認都在，也沒有多放
const PDFJS = 'node_modules/pdfjs-dist';
const reader = ['legacy/build/pdf.min.mjs', 'legacy/build/pdf.worker.min.mjs', ...walk(path.join(root, PDFJS, 'cmaps')).filter((f) => f.endsWith('.bcmap')).map((f) => `cmaps/${f}`)].map((f) => `${PDFJS}/${f}`);
const src = Object.fromEntries([...walk(path.join(root, 'src')).filter((f) => !f.endsWith('.DS_Store')).map((f) => `src/${f}`), ...reader].map((f) => [f, hash(fs.readFileSync(path.join(root, f)))]));
const targets = [
  { name: 'Mac', file: `VersionHelper-${version}-mac-arm64.dmg`, res: `mac-arm64/${build.productName}.app/Contents/Resources`, git: 'node_modules/dugite/git', gcm: 'libexec/git-core/git-credential-manager' },
  { name: 'Windows', file: `VersionHelper-${version}-win-x64.exe`, res: 'win-unpacked/resources', git: 'vendor/git-win32-x64', gcm: 'ucrt64/bin/git-credential-manager.exe' },
];
for (const t of targets) {
  const res = path.join(dist, t.res);
  const pack = path.join(res, 'app.asar');
  assert.equal(JSON.parse(asar.extractFile(pack, 'package.json')).version, version, `${t.name} 版本不同`);
  const inside = asar.listPackage(pack, {}).map((f) => f.replace(/^[\\/]/, '').replaceAll('\\', '/')).filter((f) => (f.startsWith('src/') || f.startsWith(PDFJS)) && /\.\w+$/.test(f) && f !== `${PDFJS}/package.json`).sort();
  assert.deepEqual(inside, Object.keys(src).sort(), `${t.name} 的程式檔案不一致`);
  for (const f of inside) assert.equal(hash(asar.extractFile(pack, f)), src[f], `${t.name} 的 ${f} 不是最新版本`);
  assert.deepEqual(walk(path.join(res, 'git')), walk(path.join(root, t.git)), `${t.name} 內建的 Git 不完整`);
  assert.ok(fs.existsSync(path.join(res, 'git', t.gcm)), `${t.name} 缺少登入元件`);
  assert.deepEqual(walk(path.join(res, 'licenses')), ['LICENSE.txt', 'THIRD-PARTY-NOTICES.txt', ...walk(path.join(root, 'build/licenses'))].sort(), `${t.name} 缺少授權文件`);
  for (const [f, text] of readmes) assert.ok(text.includes(`/releases/download/v${version}/${t.file}`), `${f} 的 ${t.name} 下載連結不是 ${version}`);
  const out = path.join(dist, t.file);
  assert.ok(fs.statSync(out).mtimeMs >= fs.statSync(pack).mtimeMs, `${t.name} 安裝檔不是最新的`);
  console.log(`✔ ${t.name}：版本 ${version}，${inside.length} 個程式檔案一致，Git 與授權文件完整，安裝檔 ${(fs.statSync(out).size / 1e6).toFixed(0)} MB`);
}
const exe = path.join(dist, 'win-unpacked/VersionHelper.exe');
const fd = fs.openSync(exe, 'r'); const b = Buffer.alloc(4096); fs.readSync(fd, b, 0, 4096, 0); fs.closeSync(fd);
assert.equal(b.readUInt16LE(b.readUInt32LE(0x3c) + 4), 0x8664, 'Windows 執行檔不是 x64');
console.log('✔ Windows 執行檔格式為 64 位元');

// 自動更新時，App 會用固定的檔名到下載頁找檔案。Windows 用的就是安裝檔；Mac 是另一個壓縮檔，用 App 更新時的同一套檢查核對一次
assert.equal(updateFile(version, 'win32'), targets[1].file);
(async () => {
  const zip = path.join(dist, updateFile(version, 'darwin'));
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-verify-'));
  try {
    await prepareUpdate(zip, temp, version);
    const pack = (app) => hash(fs.readFileSync(path.join(app, 'Contents/Resources/app.asar')));
    assert.equal(pack(path.join(temp, 'new', `${build.productName}.app`)), pack(path.join(dist, 'mac-arm64', `${build.productName}.app`)), 'Mac 自動更新用的檔案和安裝檔的內容不同');
    console.log(`✔ Mac 自動更新用的檔案：內容和安裝檔相同，${(fs.statSync(zip).size / 1e6).toFixed(0)} MB`);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
})();
