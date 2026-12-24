'use strict';
/** 說明書寫到的按鈕、圖片和連結要和 App 一致。步驟本身由 npm run docs 實際操作一遍 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PDF, slug } = require('../scripts/docs');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const guide = read('docs/guide.md');

test('說明書：寫到的按鈕和文字，簡單模式的畫面上都有', () => {
  const app = read('src/renderer/app.js');
  /** 有些名稱是組合出來的，例如 `完成${name}` */
  const composed = [...app.matchAll(/`([^`$]{2,}\$\{[^`]*)`/g)].map((m) => new RegExp(`^${m[1].split(/\$\{[^}]*\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+')}$`));
  const others = ['完成', '強制打開', '其他資訊', '仍要執行', '⋯']; // Mac 和 Windows 自己的按鈕，以及圖示
  const labels = [...new Set([...guide.matchAll(/\*\*「(.+?)」\*\*/g)].map((m) => m[1]))].filter((x) => !others.includes(x));
  assert.ok(labels.length > 25, `只找到 ${labels.length} 個`);
  assert.deepEqual(labels.filter((x) => !['\'', '`'].some((q) => app.includes(q + x)) && !composed.some((t) => t.test(x))), []);
});

test('說明書：圖片都在，也沒有多餘的', () => {
  const used = [...guide.matchAll(/<img src="guide\/(.+?)" width="\d+" alt=".+?">/g)].map((m) => m[1]);
  assert.deepEqual(used.sort(), fs.readdirSync(path.join(root, 'docs/guide')).filter((f) => f.endsWith('.png')).sort());
});

test('說明書：目錄和章節相符', () => {
  const toc = [...guide.matchAll(/^(\d+)\. \[(.+?)\]\(#(.+?)\)$/gm)].map(([, no, title, link]) => [`${no}. ${title}`, link]);
  assert.deepEqual(toc, [...guide.matchAll(/^## (.+)$/gm)].map(([, title]) => [title, slug(title)]));
});

test('說明書：下載頁的連結都有檔案，PDF 是目前的版本', () => {
  const links = [...read('README.md').matchAll(/\]\((?:https:\/\/github\.com\/boatman3132\/version-helper-for-git\/raw\/main\/)?(docs\/[^)]+)\)/g)].map((m) => decodeURI(m[1]));
  for (const f of ['docs/guide.md', `docs/${PDF}`]) assert.ok(links.includes(f), `README 沒有連到 ${f}`);
  for (const f of links) assert.ok(fs.existsSync(path.join(root, f)), `找不到 ${f}`);
  const title = Buffer.from(`（${require('../package.json').version} 版）`, 'utf16le').swap16().toString('hex').toUpperCase();
  assert.ok(fs.readFileSync(path.join(root, 'docs', PDF)).includes(title), '版本不同了，請執行 npm run docs');
});
