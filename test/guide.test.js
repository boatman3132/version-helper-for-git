'use strict';
/** 說明書寫到的按鈕、圖片和連結要和 App 一致，其他語言的翻譯也要和原文對得上。步驟本身由 npm run docs 實際操作一遍 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Lang = require('../src/core/lang');
const Words = require('../src/core/words');
const { CODES, SOURCE, place, slug } = require('../scripts/docs');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const { version } = require('../package.json');
const others = CODES.filter((x) => x !== SOURCE);
/** 每種語言的說明書和 README */
const docs = Object.fromEntries(CODES.map((code) => { const dir = path.relative(root, place(code).dir).replaceAll('\\', '/'); return [code, { ...place(code), folder: dir, guide: read(`${dir}/guide.md`), readmeFile: code === SOURCE ? 'README.md' : `${dir}/README.md`, readme: read(code === SOURCE ? 'README.md' : `${dir}/README.md`) }]; }));
const dict = (code) => (code === SOURCE ? {} : JSON.parse(read(`src/lang/${code}.json`)));
const sample = (code) => JSON.parse(read(`scripts/docs/${code}.json`));
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SYSTEM = ['完成', '強制打開', '其他資訊', '仍要執行', '⋯']; // Mac 和 Windows 自己的按鈕，以及圖示

test.afterEach(() => Lang.use(SOURCE));

/** 說明書裡用按鈕的樣子標出來的文字，依照出現的順序。前後緊接著文字時，Markdown 的 ** 沒有作用，所以翻譯裡有些寫成 <strong> */
function labels(code) {
  Lang.use(code, dict(code));
  const [open, close] = Lang.T`「${'|'}」`.split('|').map(escape);
  return [...docs[code].guide.matchAll(new RegExp(`(?:\\*\\*|<strong>)${open}([^*<]+?)${close}(?:\\*\\*|</strong>)`, 'g'))].map((m) => m[1]);
}

test('說明書：寫到的按鈕和文字，簡單模式的畫面上都有', () => {
  const app = read('src/renderer/app.js');
  /** 有些名稱是組合出來的，例如 `完成${name}` */
  const composed = [...app.matchAll(/`([^`$]{2,}\$\{[^`]*)`/g)].map((m) => new RegExp(`^${m[1].split(/\$\{[^}]*\}/).map(escape).join('.+')}$`));
  const found = [...new Set(labels(SOURCE))].filter((x) => !SYSTEM.includes(x));
  assert.ok(found.length > 25, `只找到 ${found.length} 個`);
  assert.deepEqual(found.filter((x) => !['\'', '`'].some((q) => app.includes(q + x)) && !composed.some((t) => t.test(x))), []);
});

test('說明書的翻譯：寫到的按鈕和文字，和 App 在那種語言裡顯示的相同', () => {
  const source = [...new Set(labels(SOURCE))].filter((x) => !SYSTEM.includes(x));
  for (const code of others) {
    const found = new Set(labels(code)); const words = dict(code);
    Lang.use(code, words);
    /** 這個名稱在 App 裡的翻譯。原文可能有好幾種意思（「刪除#狀態」），所以會有好幾個；括號裡的補充說明，說明書沒有寫 */
    const names = (zh) => {
      const [, act, rest] = /^(完成|取消)合併(.*)$/.exec(zh) ?? [];
      if (act) return [Lang.T([act, rest], words['合併#動作的名稱'])];
      const [, before, n, after] = /^(\D*)(\d+)(\D*)$/.exec(zh) ?? [];
      if (n) return [Lang.T([before, after], +n)]; // 有數字的，App 是把數字填進去的
      return Object.entries(words).filter(([k]) => k.replace(/(?:（.*|#.*)$/, '') === zh).map(([, v]) => v.replace(/\s*[（(].*$/, ''));
    };
    for (const zh of source) assert.ok(names(zh).some((x) => found.has(x)), `${code} 的說明書沒有寫到「${zh}」（${names(zh).join('、')}）`);
    const all = new Set(source.flatMap(names));
    assert.ok([...found].filter((x) => !all.has(x)).length <= SYSTEM.length, `${code} 的說明書有 App 裡沒有的按鈕：${[...found].filter((x) => !all.has(x)).join('、')}`);
  }
});

test('說明書和 README 的翻譯：章節、表格、圖片和步驟的數量和原文相同', () => {
  const shape = (s) => s.split('\n').map((x) => /^(#{1,3}|\||\d+\. |-|>|<\w+)/.exec(x)?.[0] ?? '').filter(Boolean).join(' ');
  for (const code of others) for (const f of ['guide', 'readme']) assert.equal(shape(docs[code][f].replace(/^<strong>/gm, '')), shape(docs[SOURCE][f]), `${code} 的 ${f} 和原文的結構不同`);
});

test('說明書：圖片都在，也沒有多餘的', () => {
  for (const { dir, folder, guide, image } of Object.values(docs)) {
    const used = [...guide.matchAll(/<img src="guide\/([^"]+)" width="\d+" alt="[^"]+">/g)].map((m) => m[1]);
    assert.deepEqual(used.sort(), fs.readdirSync(path.join(dir, 'guide')).filter((f) => f.endsWith(`.${image}`)).sort(), folder);
  }
});

test('說明書：目錄和章節相符', () => {
  for (const { folder, guide } of Object.values(docs)) {
    const toc = [...guide.matchAll(/^(\d+)\. \[(.+?)\]\(#(.+?)\)$/gm)].map(([, no, title, link]) => [`${no}. ${title}`, link]);
    assert.deepEqual(toc, [...guide.matchAll(/^## (.+)$/gm)].map(([, title]) => [title, slug(title)]), folder);
  }
});

test('說明書和 README：連結的檔案都在，每種語言之間都可以切換', () => {
  const here = 'https://github.com/boatman3132/version-helper-for-git/';
  for (const [code, d] of Object.entries(docs)) for (const [f, text] of [[`${d.folder}/guide.md`, d.guide], [d.readmeFile, d.readme]]) {
    const links = [...text.matchAll(/\]\(([^)]+)\)|<img src="([^"]+)"/g)].map((m) => m[1] ?? m[2]);
    const files = links.map((x) => { const [, to, anchor] = /^([^#]*)#?(.*)$/.exec(x); return x.startsWith(here) ? [/^(?:raw|blob)\/main\/(.+)$/.exec(to.slice(here.length))?.[1], anchor] : /^https?:/.test(x) ? [] : [to ? path.posix.join(path.dirname(f), to) : f, anchor]; }).filter(([to]) => to);
    for (const [to, anchor] of files) {
      assert.ok(fs.existsSync(path.join(root, decodeURI(to))), `${f} 連到不存在的 ${to}`);
      if (anchor) assert.ok([...read(decodeURI(to)).matchAll(/^#+ (.+)$/gm)].some((m) => slug(m[1]) === anchor), `${f} 連到的 ${to} 沒有「${anchor}」這一節`);
    }
    const to = files.map(([x]) => decodeURI(x));
    for (const x of others.concat(SOURCE)) if (x !== code) assert.ok(to.includes(f === d.readmeFile ? docs[x].readmeFile : `${docs[x].folder}/guide.md`), `${f} 沒有連到 ${x} 的版本`);
    if (f === d.readmeFile) for (const x of ['guide.md', d.pdf]) assert.ok(to.includes(`${d.folder}/${x}`), `${f} 沒有連到 ${d.folder}/${x}`);
    if (f === d.readmeFile) for (const x of ['mac-arm64.dmg', 'win-x64.exe']) assert.ok(links.includes(`${here}releases/download/v${version}/VersionHelper-${version}-${x}`), `${f} 的下載連結不是 ${version}`);
  }
});

test('說明書：PDF 是目前的版本', () => {
  for (const [code, { dir, folder, pdf }] of Object.entries(docs)) {
    const name = code === SOURCE ? `（${version} 版）` : sample(code)['版本小幫手 使用說明書（{0} 版）'].replace('{0}', version);
    // 只有英文字母的標題，PDF 會直接寫出來；其他的寫成 UTF-16 的代碼
    const titles = [Buffer.from(name, 'utf16le').swap16().toString('hex').toUpperCase(), `/Title (${name.replace(/[()\\]/g, '\\$&')})`];
    const file = fs.readFileSync(path.join(dir, pdf));
    assert.ok(titles.some((t) => file.includes(t)), `${folder} 的版本不同了，請執行 npm run docs`);
  }
});

test('說明書的翻譯：示範用的文字沒有漏掉，搜尋日期的寫法也真的可以用', () => {
  const quoted = /[「“„«]\s*([^「」“”„«»]+?)\s*[」”“»]/g;
  for (const code of CODES) {
    if (code !== SOURCE) assert.deepEqual(Object.keys(sample(code)), Object.keys(sample('en')), code);
    const line = docs[code].guide.split('\n').find((x) => x.startsWith('- **') && /12\/24|24\/12|24\.12/.test(x));
    const dates = [...line.matchAll(quoted)].map((m) => m[1]);
    assert.equal(dates.length, 3, code);
    Lang.use(code, dict(code));
    for (const x of dates) { const found = Words.parse(x); assert.ok(found.length === 1 && found[0].when, `${code} 的「${x}」搜尋不到日期`); }
  }
});
