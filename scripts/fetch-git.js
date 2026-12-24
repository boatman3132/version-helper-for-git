'use strict';
/** 下載指定平台的 Git（版本與 dugite 相同，會核對 sha256），放到 vendor/git-<平台>。用法：node scripts/fetch-git.js win32-x64 */
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const key = process.argv[2] ?? 'win32-x64';
  const entry = require('dugite/script/embedded-git.json')[key];
  if (!entry) throw new Error(`沒有 ${key} 的 Git`);
  const root = path.join(__dirname, '..', 'vendor');
  const dest = path.join(root, `git-${key}`);
  const mark = path.join(root, `git-${key}.sha256`);
  if (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') === entry.checksum) return console.log(`${key} 的 Git 已準備好`);
  fs.mkdirSync(root, { recursive: true });
  const res = await fetch(entry.url);
  if (!res.ok) throw new Error(`下載失敗：${res.status}`);
  const data = Buffer.from(await res.arrayBuffer());
  const sum = createHash('sha256').update(data).digest('hex');
  if (sum !== entry.checksum) throw new Error(`檔案驗證失敗：${sum}`);
  const file = path.join(root, entry.name);
  fs.writeFileSync(file, data);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest);
  execFileSync('tar', ['-xzf', entry.name, '-C', `git-${key}`], { cwd: root });
  fs.rmSync(file);
  fs.writeFileSync(mark, entry.checksum);
  console.log(`已下載 ${key} 的 Git，驗證碼正確`);
})().catch((e) => { console.error(e.message); process.exit(1); });
