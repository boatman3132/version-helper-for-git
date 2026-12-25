'use strict';
/**
 * 讀出 PDF 的文字，整理成一段一段，交給 office.js 比較哪裡不一樣。
 * PDF 只記得每個字印在哪裡，沒有「段落」，所以要從位置推算：哪些字在同一行、哪幾行是同一段、哪些是每頁重複的頁首和頁尾。
 *
 * 解讀檔案用的是 Mozilla 的 pdf.js（Firefox 內建的 PDF 閱讀器）。只讀取，不會改動檔案，也不會執行 PDF 裡的程式。
 */
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { T } = require('./lang');

let loading;
function library() {
  return loading ??= (async () => {
    const root = path.dirname(require.resolve('pdfjs-dist/package.json'));
    // 只讀文字，用不到畫圖的功能。少了那些功能時它會一直提醒，載入時先不要顯示
    const { log, warn } = console;
    console.log = console.warn = () => {};
    try {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.min.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.join(root, 'legacy/build/pdf.worker.min.mjs')).href;
      return { pdfjs, cMapUrl: `${root}/cmaps/` }; // 沒有內嵌字型的中文 PDF，要靠這些對照表才知道是什麼字
    } finally { Object.assign(console, { log, warn }); }
  })();
}

/* ───────────── 文字 ───────────── */

/** 出現最多次的；依照 keysOf 回傳的 [[分類, 內容], …] 分組 */
const most = (list) => { const n = new Map(); let best; for (const v of list) { n.set(v, (n.get(v) ?? 0) + 1); if (!(n.get(best) >= n.get(v))) best = v; } return best; };
const group = (list, keysOf) => { const out = new Map(); for (const v of list) for (const [k, x] of keysOf(v)) if (out.has(k)) out.get(k).push(x); else out.set(k, [x]); return out; };

// 有些字型讓「長」和部首的「⻑」共用同一個字形，匯出的 PDF 就會記成部首。看起來一樣，但比對時是不同的字
// 直書用的標點也一樣，例如「︔」和「；」
const TWINS = new Map(('⺎兀⺐尢⺒巳⺓幺⺟母⺠民⺩王⺬示⻁虎⻄西⻅见⻆角⻉贝⻋车⻑長⻓长⻔门⻘青⻙韦⻚页⻛风⻜飞⻝食⻢马⻣骨⻤鬼⻥鱼⻦鸟⻧卤⻨麦⻩黄⻪黾⻫斉⻬齐⻭歯⻮齿⻯竜⻰龙⻱龜⻲亀⻳龟'
  + '︐，︑、︒。︓：︔；︕！︖？︗〖︘〗︙…︰：︱—︲–︳＿︵（︶）︷｛︸｝︹〔︺〕︻【︼】︽《︾》︿〈﹀〉﹁「﹂」﹃『﹄』﹇［﹈］').match(/../gu).map((s) => [...s]));
/** 項目符號和核取方塊常常用符號字型（Symbol、Wingdings）。有的軟體記成一般字型沒有的代碼，有的只記下字型裡的位置，讀出來會是英文字母，例如 ● 變成 l */
const SIGNS = { '·': '•', '§': '▪', l: '●', n: '■', u: '◆', w: '◆', q: '❑', v: '❖', 'Ø': '➢', 'ü': '✓', 'û': '✗', 'þ': '☑', 'ý': '☒', '¨': '☐', o: '☐' };
const clean = (s) => s.replace(/\u00ad$/, '-').replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '')
  .replace(/[\u2e80-\u2fd5\ufe10-\ufe19\ufe30-\ufe48]/g, (c) => TWINS.get(c) ?? c.normalize('NFKC'))
  .replace(/[\uf900-\ufaff]|\ud87e[\udc00-\ude1d]/g, (c) => c.normalize('NFC'))
  .replace(/[\uf000-\uf0ff]/g, (c) => SIGNS[String.fromCharCode(c.charCodeAt(0) - 0xf000)] ?? '◆');
const SIGN = new RegExp(`^[${Object.keys(SIGNS).join('')}]+$`);

const NUMERALS = '〇一二三四五六七八九';
function toNumber(s) {
  if (/^\d+$/.test(s)) return Number(s);
  if (/^[ivxl]+$/i.test(s)) return [...s.toLowerCase()].reduce((n, c, i, all) => { const [v, next] = [c, all[i + 1]].map((x) => ({ i: 1, v: 5, x: 10, l: 50 })[x] ?? 0); return n + (v < next ? -v : v); }, 0);
  const m = /^(?:([一二三四五六七八九]?)百零?)?(?:([一二三四五六七八九]?)十)?([一二三四五六七八九]?)$/.exec(s);
  const digit = (c) => (c === '' ? 1 : c ? NUMERALS.indexOf(c) : 0);
  return m && s ? digit(m[1]) * 100 + digit(m[2]) * 10 + (m[3] ? digit(m[3]) : 0) : NaN;
}

/* ───────────── 行 ───────────── */

/** 編號和項目符號，例如「一、」「(2)」「1.3」「第 5 條」「•」 */
const NUMBERS = '(?:\\d{1,4}(?:[-.]\\d{1,3})+[)）、.]?(?!\\S)|\\d{1,4}(?:[-.]\\d{1,3})+[)）、]|[(（[【]?(?:\\d{1,3}|[一二三四五六七八九十壹貳參叁肆伍陸柒捌玖拾]{1,3}|[a-z]|[甲乙丙丁戊己庚辛壬癸]|[ivx]{1,4})(?:[)）\\]】、]|[.．](?!\\d))|第\\s*[\\d一二三四五六七八九十百]+\\s*[條章節點項款課篇]|[•●○■□◆◇▪▲△※➢❖✓✗☐☑☒*❑\ufdd2‧·–-]|[①-⑳㈠-㈩])';
const [ITEM, MARKER] = [new RegExp(`^${NUMBERS}`, 'i'), new RegExp(`^${NUMBERS}\\s*$`, 'i')];
const SOUND = /^[\u3040-\u30ff\u3105-\u312f\u02c7\u02c9-\u02cb\u02d9\s]+$/; // 注音符號和日文假名
const ONE = /^[\u2e80-\u9fff\uf900-\ufaff\ufe10-\ufe4f\uff01-\uff60\u{20000}-\u{3ffff}]$/u; // 一個中文字或全形標點
const below = ({ transform: [, , , size, x, y] }, next) => next && next.transform[0] > 0 && [...next.str.trim()].length < 3 && Math.abs(next.transform[4] - x) < 0.3 * size && y - next.transform[5] > 0.8 * size && y - next.transform[5] < 1.5 * size;

/** 一頁的文字 → 一行一行。x、end 是開頭和結尾，s 是在頁面的哪個高度（直書時是左右），都從閱讀的方向來看。plain 收集不是符號字型的字型 */
function linesOf({ items, styles }, page, view, plain) {
  const lines = [];
  const tags = []; // 有些 PDF 會標明哪些是頁首和頁尾（Artifact）
  let last = null;
  items.forEach((it, i) => {
    if (it.type) { if (it.type === 'endMarkedContent') tags.pop(); else tags.push(it.tag === 'Artifact'); return; }
    let str = clean(it.str);
    const [a, b, c, d, e, f] = it.transform;
    const size = Math.hypot(c, d);
    if (!str || !size) return;
    if (!str.trim()) { if (last) last.space = true; return; }
    const wide = Math.hypot(a, b) || 1;
    // 直書有兩種記法：字型註明是直的；或是一個字一個字分開放，下一個字就在正下方
    const one = ONE.test(str.trim()) && a > 0 && !b && (lines.at(-1)?.turn === -90 || below(it, items.slice(i + 1, i + 6).find((n) => n.str?.trim())));
    const tall = one || styles[it.fontName]?.vertical;
    const [ux, uy, nx, ny] = tall ? [-c / size, -d / size, -a / wide, -b / wide] : [a / wide, b / wide, -c / size, -d / size];
    const [x, s, length] = [e * ux + f * uy - (one ? 0.88 * size : 0), e * nx + f * ny, one ? size : tall ? it.height : it.width];
    const turn = Math.round((Math.atan2(uy, ux) * 180) / Math.PI);
    if (last && last.str === str && Math.abs(last.x - x) < size * 0.2 && Math.abs(last.s - s) < size * 0.2) return; // 用重複印幾次來加粗的字
    let line = lines.at(-1);
    const gap = line ? x - line.end : 0;
    const up = line ? (line.s - s) / line.size : 0; // 高出幾個字
    if (line?.turn === turn && SOUND.test(str) && size < 0.65 * line.size && up > 0.6 && up < 1.8 && gap < size && x + length > line.x - size) { // 標在字上面的注音
      (line.sounds ??= []).push(str.trim());
      last = null;
      return;
    }
    const big = Math.max(size, line?.size ?? 0);
    const raised = line && Math.min(size, line.size) < 0.8 * big && gap > -0.5 * big && gap < (/^\d{1,3}$/.test(line.text) ? 2 : 0.5) * big; // 緊接著的小字，可能是註腳的編號，會高出大半個字
    if (!line || line.turn !== turn || Math.abs(line.s - s) >= (raised ? 0.75 : 0.5) * big || gap < -1.1 * line.size) { // 連續的標點會擠在一起，所以可以往回一點
      const [across, down] = [[ux, uy], [nx, ny]].map(([m, n]) => { const all = [view[0], view[2]].flatMap((p) => [view[1], view[3]].map((q) => p * m + q * n)); return [Math.min(...all), Math.max(...all)]; }); // 頁面的範圍
      line = { text: '', x, end: x, s, size, turn, page, across, top: s - down[0], bottom: down[1] - s, mark: size, extra: tags.includes(true) };
      lines.push(line);
    } else if (gap > 1.5 * size && !MARKER.test(line.text)) { line.text = `${line.text.trimEnd()}　　`; (line.cells ??= [line.x]).push(x); }
    else if ((gap > 0.25 * size || last?.space || (line.size < 0.85 * size && /^\d{1,3}$/.test(line.text))) && !/\s$/.test(line.text)) line.text += ' ';
    // 符號字型裡的字母：單獨放在一行的開頭，或是中文裡不會單獨出現的字。要看完整份文件才能確定是不是符號字型
    const letters = str.trim();
    if (letters.length > 1 ? !SIGN.test(letters) : /[\d\u2e80-\uffff]/.test(letters)) plain.add(it.fontName);
    else if (letters.length === 1 && SIGN.test(letters) && (!line.text || letters > '\x7f')) { (line.signs ??= []).push([it.fontName, letters]); str = str.replace(letters, '\ufdd2'); }
    const ref = size < 0.8 * line.size && line.s - s > 0.15 * line.size && /^\d{1,3}$/.test(letters); // 縮小又往上的數字，可能是註腳的編號
    line.text += ref ? `\ufdd0${letters}\ufdd1` : str;
    line.end = Math.max(line.end, x + length);
    if (size > line.size) [line.size, line.s] = [size, s];
    last = { str: clean(it.str), x, s };
  });
  for (const l of lines) l.text = l.text.trim().replace(/(?:[.．·…‥]\s?){4,}/g, '……'); // 目錄裡的虛線，長度會跟著文字改變
  return lines;
}

/* ───────────── 每頁重複的文字 ───────────── */

const NUMBER = /\d{1,4}|(?<=第\s*)[一二三四五六七八九十百]{1,5}(?=\s*頁)|^[ivxl]{1,7}$/gi;
const ONLY_NUMBER = /^[-－–—―─~～‧·•|\s]*(?:第|p(?:age)?\.?)?\s*(?:\d{1,4}|[一二三四五六七八九十百]{1,5}(?=\s*頁)|[ivxl]{1,7})\s*頁?(?:[\s/，,（(]*(?:of|共)?\s*第?\s*\d{1,4}\s*頁?\s*[)）]?)?[-－–—―─~～‧·•|\s]*$/i;
const halfDigits = (s) => s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
/** 內文的字有多大：用得最多的大小 */
function usualSize(lines) {
  const sizes = new Map();
  for (const l of lines) sizes.set(l.size, (sizes.get(l.size) ?? 0) + l.text.length);
  return [...sizes].reduce((p, q) => (q[1] > p[1] ? q : p), [0, 0])[0];
}
const keyAt = (place, key) => `${place}\u0001${key}`;

/** 找出哪些位置的文字每頁都重複：頁首、頁尾、頁碼、浮水印 */
function repeatedPlaces(lines, total) {
  const places = new Map(); // 在不同頁的同一個位置、一樣大的字
  for (const l of lines) {
    const edge = l.top < l.bottom ? l.top : -l.bottom;
    l.outer = Math.min(l.top, l.bottom) < (l.top + l.bottom) * 0.1 || l.turn % 90 !== 0; // 在最上面、最下面，或是斜的
    l.style = [l.turn, Math.round(l.size * 2)].join();
    l.at = [l.style, Math.floor((edge + 0.37) / 2)].join();
    // 頁碼：和頁數差多少。每一頁都差一樣多，才是頁碼
    const text = halfDigits(l.text);
    l.keys = [...text.matchAll(NUMBER)].map((m) => `${text.slice(0, m.index)}\ufdd3${text.slice(m.index + m[0].length)}\u0001${toNumber(m[0]) - l.page}`);
    if (places.has(l.at)) places.get(l.at).push(l); else places.set(l.at, [l]);
  }
  const usual = usualSize(lines);
  const found = new Set();
  for (const [at, list] of places) {
    if (!list[0].outer && list[0].size < 2 * usual) continue; // 不在邊緣的，只有特別大的字才可能是浮水印
    const pages = new Map();
    for (const l of list) for (const k of [l.text, ...l.keys]) { if (!pages.has(k)) pages.set(k, new Set()); pages.get(k).add(l.page); }
    const again = list.map((l) => l.keys.concat(l.text).filter((k) => pages.get(k).size > 1));
    const count = again.filter((k) => k.length).length;
    const spread = new Set(list.filter((l, i) => again[i].length).map((l) => l.page)).size;
    if (!count || count < list.length * 0.6 || (!list[0].outer && spread < Math.max(2, total * 0.6))) continue;
    if (list[0].outer) found.add(at);
    for (const k of again.flat()) { found.add(keyAt(at, k)); if (list[0].outer) found.add(keyAt(list[0].style, k)); } // 有幾頁的紙張或邊界不同時，位置會不一樣
  }
  return found;
}
/** 把每頁重複的文字從內文裡拿出來。它們會夾在內文中間，內文往後移一頁時，看起來就像到處都改了 */
function takeRepeated(lines, places, total) {
  const out = new Map();
  const body = lines.filter((l) => {
    const alone = l.outer && ONLY_NUMBER.test(halfDigits(l.text)) && l.keys.find((k) => k.endsWith('\u00010'));
    const known = l.keys.concat(l.text).find((k) => places.has(keyAt(l.at, k)) || (l.outer && places.has(keyAt(l.style, k))));
    if (!l.extra && !alone && !known && !(l.outer && places.has(l.at))) return true;
    const key = l.keys.includes(known) ? known : alone;
    const text = key ? key.split('\u0001')[0].replace(/(\/\s*共?\s*|of\s+|共\s*)(\d+)/i, (m, before, n) => (Number(n) === total ? `${before}\ufdd3` : m)) : l.text;
    out.set(text, { text: text.replace(/[\ufdd0\ufdd1]/g, '').replaceAll('\ufdd3', T`［頁碼］`) });
    return false;
  });
  for (const l of body) out.delete(l.text);
  return [body, [...out.values()]];
}
/** 表格換頁時會重複印出標題列。找出有哪些：[在第幾行, 第一次出現在第幾行] */
function repeatedHeadings(lines) {
  const seen = new Map(); // 文字 → 第一次出現在第幾行
  return lines.flatMap((l, i) => {
    const at = seen.get(l.text);
    if (at === undefined) seen.set(l.text, i);
    if (at === undefined || !l.cells || l.page === lines[i - 1].page) return [];
    const { above, cells } = lines[at];
    return above?.cells?.length === cells.length && cells.every((x, k) => Math.abs(x - above.cells[k]) < 5 * l.size) ? [] : [[i, at]]; // 上面還有同一個表格的列，就只是內容剛好相同
  });
}
/** 重複的標題列只留第一次的。標題有幾列：每一頁都一樣多，所以看最少的，後面剛好相同的列才不會被當成標題 */
function dropHeadings(docs) {
  const found = docs.map(repeatedHeadings);
  const rows = new Map(); // 標題的第一列 → 有幾列
  docs.forEach((lines, k) => found[k].forEach(([i, at]) => {
    let n = 1;
    while (n < 3 && at + n < i && lines[i + n]?.page === lines[i].page && lines[i + n].text === lines[at + n].text) n++;
    rows.set(lines[i].text, Math.min(rows.get(lines[i].text) ?? n, n));
  }));
  return docs.map((lines, k) => {
    const gone = new Set(found[k].flatMap(([i]) => Array.from({ length: rows.get(lines[i].text) }, (_, n) => i + n)));
    return lines.filter((l, i) => !gone.has(i));
  });
}

/**
 * Excel 的工作表太寬時會分成左右好幾頁，後面的頁可以重複印出最前面幾欄（例如座號和姓名），而且會放在其他欄的前面。
 * 前面的頁已經有了，所以拿掉，換頁時順序才不會亂掉。特徵是位置和前面某一頁相同，但少了後面的格子。
 */
function dropTitleColumns(lines) {
  const seen = new Map(); // 位置和文字 → 第一次出現在第幾頁。少了後面的格子的，另外記
  const note = (key, page) => { if (!seen.has(key)) seen.set(key, page); };
  const runs = []; // 連續的好幾行
  let last = -1;
  lines.forEach((l, i) => {
    const place = (text) => [l.turn, l.x.toFixed(), l.s.toFixed(), text].join();
    const cut = seen.get(place(`${l.text}…`)) < l.page;
    if (cut || seen.get(place(l.text)) < l.page) {
      if (last !== i - 1 || lines[last].page !== l.page || l.s < lines[last].s - 3 * l.size) runs.push({ list: [], cut: 0 }); // 回到最上面，就是另外幾欄了
      runs.at(-1).list.push(l); runs.at(-1).cut += cut; last = i;
    }
    note(place(l.text), l.page);
    for (let at = l.cells ? l.text.indexOf('　　') : -1, n = 0; at >= 0 && n < 20; at = l.text.indexOf('　　', at + 2), n++) note(place(`${l.text.slice(0, at)}…`), l.page);
  });
  const columns = runs.filter((r) => r.list.length > 1 && r.cut >= r.list.length / 2);
  if (columns.reduce((n, r) => n + r.cut, 0) < 5) return lines;
  const gone = new Set(columns.flatMap((r) => r.list));
  return lines.filter((l) => !gone.has(l));
}

/**
 * 註腳：每一頁最下面、比內文小、用縮小的編號開頭的文字。它跟著頁面走，不能算在內文的順序裡。
 * 編號會自動重排，所以不比較編號。
 */
function takeNotes(lines) {
  const usual = usualSize(lines);
  const numbered = (l) => l.mark < l.size * 0.85 && /^\d{1,3}(?!\d)/.exec(l.text)?.[0];
  const big = new Map(); // 每一頁最後一行一般大小的文字
  lines.forEach((l, i) => { if (l.size >= usual * 0.95) big.set(l.page, i); });
  const [notes, pages] = [new Set(), new Map()]; // 每一頁的註腳從哪個高度開始、有哪些編號
  lines.forEach((l, i) => {
    if (big.get(l.page) > i) return;
    const n = numbered(l);
    if (!pages.has(l.page) && n) pages.set(l.page, { s: l.s, numbers: new Set() });
    if (!(l.s >= pages.get(l.page)?.s)) return;
    notes.add(l);
    if (n) { pages.get(l.page).numbers.add(n); [l.first, l.text] = [true, l.text.slice(n.length).trimStart()]; }
  });
  // 拿掉內文裡的編號，一個編號只有一個。單位後面的可能是平方（m²），所以先找別的
  const marks = group(lines, (l) => (notes.has(l) ? [] : [...l.text.matchAll(/\ufdd0(\d+)\ufdd1/g)].map((m) => [`${l.page},${m[1]}`, { l, at: m.index, unit: /(?:^|[^a-z])(?:[kcdm]?m|[a-z])$/i.test(l.text.slice(0, m.index)) }])));
  for (const [page, { numbers }] of pages) for (const n of numbers) {
    const list = marks.get(`${page},${n}`) ?? [];
    const m = list.find((v) => !v.unit) ?? list[0];
    if (m) (m.l.drop ??= new Set()).add(m.at);
  }
  for (const l of lines) l.text = l.text.replace(/\ufdd0(\d+)\ufdd1/g, (m, n, at) => (l.drop?.has(at) ? '' : n));
  return [lines.filter((l) => !notes.has(l)), [...notes]];
}

/* ───────────── 段落 ───────────── */

const STOP = /[。！？!?：:；;.]['"”’」』）)]*$/;
const ENTRY = /……\s*[-\dA-Za-z]{1,8}$/; // 目錄的一行：虛線後面是頁碼
const MIN_WIDTH = 10; // 一行至少要有幾個字寬，才算是會自動換行的文字
const LETTER = '\\p{Script=Latin}\\p{Script=Greek}\\p{Script=Cyrillic}'; // 用空格分開每個字的文字
/** 這一行開頭不能拆開的部分有多寬（幾個字）。標點不能放在行首，所以前面的字會一起換到下一行 */
const START = new RegExp(`^[（「『《〈【〔“‘([]*(?:[${LETTER}\\p{N}@:/._%+-]+|.)[，。、；：！？）」』》〉】〕”’…,.;:!?)\\]]*`, 'u');
const widthOf = (s) => [...START.exec(s)?.[0] ?? ''].reduce((n, c) => n + (c.charCodeAt(0) < 0x2000 ? 0.62 : 1), 0);

const [HYPHEN, BEFORE, AFTER] = [`[${LETTER}]-$`, `[${LETTER}\\p{N}.,;:!?)%]$`, `^[${LETTER}\\p{N}(]`].map((s) => new RegExp(s, 'u'));
/** 把下一行接到後面。中文直接相連，英文補上空格；拆成兩行的網址不補 */
function join(a, b) {
  const end = a.slice(-200);
  if (HYPHEN.test(end) && /^\p{Ll}/u.test(b)) return a.slice(0, -1) + b;
  const address = /(?:\/\/|www\.|@)\S*$/.test(end);
  return a + (!address && BEFORE.test(end) && AFTER.test(b) ? ' ' : '') + b;
}
/** 把幾行接成一段。pages：從第幾個字開始是第幾頁 */
function build(lines) {
  let text = '';
  const pages = [];
  for (const l of lines) {
    text = text ? join(text, l.text) : l.text;
    if (pages.at(-1)?.[1] !== l.page) pages.push([text.length - l.text.length, l.page]);
  }
  return { text, page: pages[0][1], pages, sounds: lines.flatMap((l) => l.sounds ?? []).join(' ') };
}

/** 把因為寫滿而換行的幾行放在同一段，包含跨頁的。回傳 [{ lines, sure 確定是新的一段 }] */
function paragraphs(lines) {
  // 右邊界：開頭位置差不多的行，結尾最遠到哪裡。要有幾行都到那裡才算，不然可能只是剛好比較長
  const [left, far] = [new Map(), new Map()]; // 最左邊的行從哪裡開始；每一頁最右邊的行從哪裡開始
  const where = (l) => `${l.turn},${l.page}`;
  for (const l of lines) { left.set(l.turn, Math.min(left.get(l.turn) ?? Infinity, l.x)); far.set(where(l), Math.max(far.get(where(l)) ?? -Infinity, l.x)); }
  const margin = (l) => l.across[0] + l.across[1] - left.get(l.turn); // 左右的邊界一樣寬的話，右邊界在哪裡
  const column = (l, k = 0) => `${l.turn},${Math.round(l.x / 12) + k}`;
  // 右邊還有別的欄時，另外算一次。同一份文件裡，可能有些頁分成兩欄，有些頁沒有
  const columns = group([...group(lines, (l) => [[`${where(l)},${Math.round(l.x / 12)}`, l]]).values()].filter((list) => list.length > 2), ([l]) => [[where(l), l]]);
  const beside = (l) => { const next = (columns.get(where(l)) ?? []).filter((c) => c.x > l.end && c.s <= l.s + l.size).map((c) => c.x); return next.length ? `|${Math.round(Math.min(...next) / 24)}` : ''; };
  for (const l of lines) l.beside = beside(l);
  const right = new Map([...group(lines, (l) => [-2, -1, 0, 1, 2].flatMap((k) => [[column(l, k), l], ...(l.beside ? [[column(l, k) + l.beside, l]] : [])]))].map(([c, list]) => {
    const ends = list.map((l) => l.end).sort((p, q) => q - p);
    const few = Math.max(1, Math.ceil(ends.length * 0.08) - 1);
    const edge = ends.find((v, i) => v - ends[i + few] < 12);
    const [from, to] = list[0].across;
    const full = list.filter((l) => edge - l.end < 2 * l.size);
    if (c.includes('|') && full.length < list.length * 0.4) return [c]; // 不像是寫滿一欄的文字
    // 可能只是剛好一樣長：沒有比較短的行，而且右邊空著很多；或是每一行都是完整的句子
    const doubt = (full.length > list.length * 0.9 && edge < margin(list[0]) - 0.2 * (to - from) && !list.some((l) => far.get(where(l)) > edge)) || full.filter((l) => STOP.test(l.text)).length > full.length / 2;
    return [c, doubt ? NaN : edge];
  }));
  // 這一頁同一欄有更長的行，就不是那麼窄
  const longest = new Map([...group(lines.filter((l) => !l.cells), (l) => [-2, -1, 0, 1, 2].map((k) => [`${l.page} ${column(l, k)}${l.beside}`, l.end]))].map(([key, ends]) => [key, ends.reduce((a, b) => Math.max(a, b))]));
  const edgeOf = (l) => {
    const edge = right.get(column(l) + l.beside) ?? right.get(column(l)) ?? margin(l);
    return longest.get(`${l.page} ${column(l)}${l.beside}`) > edge + 2 * l.size ? margin(l) : edge;
  };
  const usual = new Map([...group(lines.map((l, i) => [l, lines[i - 1]]), ([l, p]) => { // 一般的行距
    const step = Math.round(2 * (l.s - p?.s)) / 2;
    return p?.page === l.page && step > 0 && step < 4 * l.size ? [[Math.round(l.size), step]] : [];
  })].map(([size, steps]) => [size, most(steps)]));
  const low = new Map(); // 每一頁最下面一行的位置
  for (const l of lines) low.set(l.page, Math.max(low.get(l.page) ?? -Infinity, l.s));

  const out = [];
  let [p, prev, x, rest] = [null, null]; // 目前的段落、上一行、第一行和後面幾行開頭的位置
  const [SAME, NEW, UNSURE] = [0, 1, 2];
  const relation = (l) => {
    if (l.first || l.turn !== prev.turn || Math.abs(l.size - prev.size) > 0.15 * prev.size || l.cells || prev.cells || ITEM.test(l.text) || ENTRY.test(prev.text)) return NEW;
    const edge = edgeOf(prev);
    if (!(edge - prev.x > MIN_WIDTH * l.size) || p.lines.length > 200) return UNSURE;
    if (edge - prev.end >= (widthOf(l.text) + 1) * l.size) return NEW; // 上一行還有空位，是自己換行的
    const step = l.s - prev.s;
    if (l.page !== prev.page) return SAME;
    if (step < -2 * prev.size) return low.get(l.page) - prev.s < 2 * prev.size ? SAME : UNSURE; // 換到下一欄
    if (step <= 0 || step > 1.25 * (usual.get(Math.round(l.size)) ?? step)) return NEW;
    const indent = (l.x - (rest ?? x)) / l.size;
    return (rest === undefined ? indent < 0.6 || (ITEM.test(p.lines[0].text) && indent < 6) : Math.abs(indent) < 0.6) ? SAME : NEW;
  };
  for (const l of lines) {
    if (!l.text) continue;
    const how = p ? relation(l) : NEW;
    if (how === SAME) {
      p.lines.push(l);
      if (l.page !== prev.page || l.s < prev.s) [x, rest] = [l.x]; else rest ??= l.x;
    } else { out.push(p = { lines: [l], sure: how === NEW }); [x, rest] = [l.x]; }
    prev = l;
  }
  return out;
}

/* ───────────── 註解和表單 ───────────── */

const MARKS = { Highlight: () => T`螢光標示`, Underline: () => T`底線`, StrikeOut: () => T`刪除線`, Squiggly: () => T`波浪底線` };
function readExtras(list, page, notes, fields) {
  const at = { page, pages: [[0, page]] };
  for (const a of list) {
    if (a.subtype === 'Widget') {
      const name = a.fieldName || a.id;
      const box = a.checkBox || a.radioButton;
      const label = clean((a.alternativeText || name.split('.').pop()).trim());
      const value = box ? (a.fieldValue && a.fieldValue !== 'Off' && a.fieldValue === (a.checkBox ? a.exportValue : a.buttonValue) ? '☑' : '') : [a.fieldValue].flat().filter((v) => typeof v === 'string').join(T`、`).trim();
      if (value && !a.password) fields.set(box ? `${name}\u0001${a.id}` : name, { text: box ? `${value} ${label}` : T`${label}：${clean(value).replace(/\r\n?/g, '\n')}`, ...at });
    } else if (a.subtype !== 'Link' && a.subtype !== 'Popup') {
      const text = clean(a.contentsObj?.str ?? '').replace(/\r\n?/g, '\n').trim();
      const on = MARKS[a.subtype] && clean([a.overlaidText].flat().join('')).trim();
      if (text || on) notes.push({ text: [MARKS[a.subtype] && T`［${MARKS[a.subtype]()}］`, on && T`「${on}」`, text].filter(Boolean).join(''), ...at });
    }
  }
}

/* ───────────── 對外 ───────────── */

const USUAL = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Hangul}\u0021-\u00bf\u2000-\u2bff\u3000-\u33ff\u4e00-\u9fff\uf900-\ufaff\ufe10-\uffef\u{20000}-\u{3ffff}]/u;
/** 有些 PDF 沒有記下每個字形是什麼字，讀出來會是亂碼：混雜很多種文字，或是照著編號的順序出現 */
function garbled(lines) {
  const odd = new Map(); // 少見的文字，依照所屬的範圍分開數
  const order = new Set(); // 每個字第一次出現的順序
  let [n, lost] = [0, 0]; // lost：檔案自己說不知道是什麼字，讀出來是 �
  for (const l of lines) for (const c of l.text) {
    if (c.trim() && n < 20000) { n++; if (c === '\ufffd') lost++; const code = c.codePointAt(0); order.add(code); if (!USUAL.test(c)) odd.set(code >> 7, (odd.get(code >> 7) ?? 0) + 1); }
  }
  const mixed = [...odd.values()].sort((a, b) => b - a).slice(4).reduce((a, b) => a + b, 0); // 真的用那種文字寫的，會集中在少數幾個範圍
  const codes = [...order];
  return Math.max(mixed, lost) > n * 0.1 || (codes.length > 40 && codes.filter((c, i) => c === codes[i - 1] + 1).length > codes.length * 0.4);
}

/** why 是讀不出來的原因：locked 有密碼、damaged 損壞、scan 讀不到文字、broken 其實不是 PDF。只有其中一份讀不出來時，side 是 before 或 after */
const unreadable = (why) => Object.assign(new Error(why), { why });

/** 讀出一份 PDF：{ total 有幾頁, lines 每一行, notes 註解, fields 表單 }。還沒有檔案時是空的 */
async function readPdf(buf) {
  const out = { total: 0, lines: [], notes: [], fields: [] };
  const plain = new Set();
  if (!buf?.length) return out;
  if (!buf.subarray(0, 1024).includes('%PDF-')) throw unreadable('broken');
  const { pdfjs, cMapUrl } = await library();
  const task = pdfjs.getDocument({ data: new Uint8Array(buf), cMapUrl, cMapPacked: true, verbosity: 0, useSystemFonts: false, disableFontFace: true, useWasm: false });
  try {
    const pdf = await task.promise.catch((e) => { throw unreadable(e?.name === 'PasswordException' ? 'locked' : 'damaged'); });
    out.total = pdf.numPages;
    const fields = new Map();
    for (let no = 1; no <= out.total; no++) {
      const page = await pdf.getPage(no).catch(() => null); // 只壞掉幾頁時，其他頁還是看得到
      if (!page) continue;
      for (const l of linesOf(await page.getTextContent({ includeMarkedContent: true }), no, page.view, plain)) out.lines.push(l);
      readExtras(await page.getAnnotations().catch(() => []), no, out.notes, fields);
      page.cleanup();
    }
    out.fields = [...fields.values()];
    for (const l of out.lines) for (const [font, c] of l.signs ?? []) l.text = l.text.replace('\ufdd2', plain.has(font) ? c : c === 'o' ? '○' : SIGNS[c]);
    if ((!out.lines.length && !out.fields.length && !out.notes.length) || garbled(out.lines)) throw unreadable('scan');
    return out;
  } finally { await task.destroy(); }
}

/** 讀出兩份 PDF。skip：讀不出來的當作沒有內容。total 有幾頁、blank 沒有文字的頁、parts：[內文, 頁首和頁尾, 註腳, 註解, 表單]。內文和註腳還要用 build 接成一段一段，其他的是 { text, page 在第幾頁 } */
async function readPdfs(files, skip) {
  const docs = [];
  for (const f of files) docs.push(await readPdf(f).catch((e) => (skip ? readPdf() : e)));
  const failed = docs.filter((d) => d instanceof Error);
  if (failed.length) throw Object.assign(failed.at(-1), { side: failed.length === 1 && files.every((f) => f?.length) ? (docs[0] === failed[0] ? 'before' : 'after') : undefined });
  for (const d of docs) {
    d.lines = dropTitleColumns(d.lines);
    d.lines.forEach((l, i, all) => { if (all[i - 1]?.page === l.page) l.above = all[i - 1]; });
  }
  // 只有一頁時看不出哪些是頁首，要參考另一份
  const places = new Set(docs.flatMap((d) => [...repeatedPlaces(d.lines, d.total)]));
  const bodies = docs.map((d) => takeRepeated(d.lines, places, d.total));
  const texts = dropHeadings(bodies.map(([body]) => body));
  return docs.map(({ total, notes, fields }, i) => {
    const [rest, repeated] = bodies[i];
    const [body, foot] = takeNotes(texts[i]);
    const written = new Set(rest.map((l) => l.page));
    const blank = Array.from({ length: total }, (_, i) => i + 1).filter((no) => !written.has(no));
    return { total, blank, parts: [paragraphs(body), repeated, paragraphs(foot), notes, fields] };
  });
}

module.exports = { readPdfs, build };
