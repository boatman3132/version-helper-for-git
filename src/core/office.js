'use strict';
/**
 * 讀出 Word（.docx）、Excel（.xlsx）和 PDF 的內容，找出兩份之間哪裡不一樣。
 * Word 和 Excel 檔其實是壓縮檔，裡面用 XML 存放內容，所以不需要安裝 Office，也不需要其他套件。PDF 的文字由 pdf.js 讀出來。
 *
 * 只讀取，不會改動檔案。比對的是內容（文字、圖片、儲存格），看不出字型、顏色這類格式的變化。
 */
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { inflateRawSync } = require('node:zlib');
const Lang = require('./lang');
const { followed } = require('./follow');

const { T } = Lang;

const [WORD, EXCEL, PDF] = [/^\.(docx|docm|dotx|dotm|doc)$/i, /^\.(xlsx|xlsm|xltx|xltm|xls)$/i, /^\.pdf$/i];
const MAX_PART = 200e6; // 解開後的大小上限，特製的檔案才不會把記憶體用光
const MAX_CELLS = 1e6;
const MAX_LINES = 2000;
const MAX_ROWS = 300;
const TIME_LIMIT = 30000;

/** 讀不出來的原因。why：locked 有密碼、old 舊的格式、large 內容太多、broken 其實不是這種檔案；PDF 還有 damaged 損壞、scan 沒有文字 */
class Unreadable extends Error {
  constructor(why) { super(why); this.why = why; }
}

/* ───────────── 壓縮檔與 XML ───────────── */

function openZip(buf) {
  // 舊格式（.doc、.xls）的開頭。設了密碼的新格式，外面也會包成這個樣子
  if (buf.length >= 8 && buf.readUInt32BE(0) === 0xd0cf11e0) throw new Unreadable(buf.includes(Buffer.from('EncryptedPackage', 'utf16le')) ? 'locked' : 'old');
  let end = buf.length - 22;
  for (const stop = Math.max(0, end - 65535); end >= stop && buf.readUInt32LE(end) !== 0x06054b50;) end--;
  if (end < 0 || buf.readUInt32LE(end) !== 0x06054b50) throw new Unreadable('broken');
  const parts = new Map();
  let at = buf.readUInt32LE(end + 16);
  for (let i = buf.readUInt16LE(end + 10); i > 0; i--) {
    if (buf.readUInt32LE(at) !== 0x02014b50) throw new Unreadable('broken');
    const [name, extra, note] = [28, 30, 32].map((o) => buf.readUInt16LE(at + o));
    parts.set(buf.toString('utf8', at + 46, at + 46 + name).replaceAll('\\', '/').toLowerCase(), {
      method: buf.readUInt16LE(at + 10), crc: buf.readUInt32LE(at + 16), size: buf.readUInt32LE(at + 20), local: buf.readUInt32LE(at + 42),
    });
    at += 46 + name + extra + note;
  }
  return {
    crc: (name) => parts.get(name.toLowerCase())?.crc ?? 0,
    read(name) {
      const p = name && parts.get(name.toLowerCase());
      if (!p) return '';
      const from = p.local + 30 + buf.readUInt16LE(p.local + 26) + buf.readUInt16LE(p.local + 28);
      const raw = buf.subarray(from, from + p.size);
      const data = p.method ? inflateRawSync(raw, { maxOutputLength: MAX_PART }) : raw;
      const wide = data[0] === 0xff && data[1] === 0xfe ? 'utf-16le' : data[0] === 0xfe && data[1] === 0xff ? 'utf-16be' : null;
      return wide ? new TextDecoder(wide).decode(data) : data.toString('utf8');
    },
  };
}

const ENTITIES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const plain = (s) => (s.includes('&') ? s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, hex, dec, name) => (name ? ENTITIES[name] ?? m : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec)))) : s);

/** 依序讀過整份 XML。標籤名稱不含命名空間，例如 <w:p> 是 p */
function walk(xml, { open, close, text }) {
  const re = /<(?:!--[\s\S]*?-->|!\[CDATA\[([\s\S]*?)\]\]>|\?[\s\S]*?\?>|![^>]*>|(\/?)(?:[\w.-]+:)?([\w.-]+)((?:[^<>"'/]|\/(?!>)|"[^"]*"|'[^']*')*)(\/?)>)|[^<]+/g;
  for (let m = re.exec(xml); m; m = re.exec(xml)) {
    if (m[3]) {
      if (m[2]) close?.(m[3]);
      else { open?.(m[3], m[4]); if (m[5]) close?.(m[3]); }
    } else if (m[1] !== undefined) text?.(m[1]);
    else if (m[0][0] !== '<') text?.(plain(m[0]));
  }
}

const finders = {};
/** 從標籤裡取出一個屬性，沒有就是 null */
function attr(tag, name) {
  finders[name] ??= new RegExp(`(?:^|\\s)(?:[\\w.-]+:)?${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`);
  const m = finders[name].exec(tag);
  return m && plain(m[1] ?? m[2]);
}

/** 這個部分連到哪些其他部分：代碼 → { type, part } */
function linksOf(zip, part) {
  const dir = part.slice(0, part.lastIndexOf('/') + 1);
  const out = new Map();
  walk(zip.read(`${dir}_rels/${part.slice(dir.length)}.rels`), {
    open(name, a) {
      const to = name === 'Relationship' && attr(a, 'TargetMode') !== 'External' && attr(a, 'Target');
      if (to) out.set(attr(a, 'Id'), { type: (attr(a, 'Type') ?? '').split('/').pop(), part: path.posix.normalize(to[0] === '/' ? to.slice(1) : dir + to) });
    },
  });
  return out;
}

function openOffice(buf) {
  const zip = openZip(buf);
  const main = [...linksOf(zip, '').values()].find((l) => l.type === 'officeDocument')?.part;
  if (!main || !zip.read(main)) throw new Unreadable('broken');
  return { zip, main, links: linksOf(zip, main) };
}

/* ───────────── 對齊兩份內容 ───────────── */

/** 兩個清單依照順序共同擁有的項目，回傳 [[i, j], …] */
function common(a, b) {
  let [head, n, m] = [0, a.length, b.length];
  while (head < n && head < m && a[head] === b[head]) head++;
  while (n > head && m > head && a[n - 1] === b[m - 1]) { n--; m--; }
  const pairs = [];
  for (let i = 0; i < head; i++) pairs.push([i, i]);
  const [x, y] = [a.slice(head, n), b.slice(head, m)];
  for (const [i, j] of shortest(x, y) ?? anchored(x, y)) pairs.push([i + head, j + head]);
  for (let i = 0; n + i < a.length; i++) pairs.push([n + i, m + i]);
  return pairs;
}
/** 差太多的時候：先對齊兩邊都只出現一次的項目，再分段處理 */
function anchored(a, b) {
  const once = (list) => { const at = new Map(); list.forEach((v, i) => at.set(v, at.has(v) ? -1 : i)); return at; };
  const other = once(b);
  const both = [...once(a)].map(([v, i]) => [i, other.get(v) ?? -1]).filter(([i, j]) => i >= 0 && j >= 0);
  // 挑出順序一致的，越多越好
  const [ends, prev] = [[], []];
  both.forEach(([, j], k) => {
    let [lo, hi] = [0, ends.length];
    while (lo < hi) { const half = (lo + hi) >> 1; if (both[ends[half]][1] < j) lo = half + 1; else hi = half; }
    prev[k] = ends[lo - 1];
    ends[lo] = k;
  });
  const marks = [];
  for (let k = ends.at(-1); k !== undefined; k = prev[k]) marks.push(both[k]);
  if (!marks.reverse().length) return [];
  let [i, j] = [0, 0];
  return [...marks, [a.length, b.length]].flatMap(([p, q]) => {
    const part = common(a.slice(i, p), b.slice(j, q)).map(([s, t]) => [s + i, t + j]);
    [i, j] = [p + 1, q + 1];
    return p < a.length ? [...part, [p, q]] : part;
  });
}
/** 改動最少的對齊方式（Myers 演算法）。差太多就放棄，回傳 null */
function shortest(a, b) {
  const [n, m] = [a.length, b.length];
  if (!n || !m) return [];
  const max = Math.min(n + m, 2500);
  const mid = max + 1;
  const v = new Int32Array(2 * max + 3);
  const steps = [];
  for (let d = 0; d <= max; d++) {
    steps.push(v.slice(mid - d - 1, mid + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let i = k === -d || (k !== d && v[mid + k - 1] < v[mid + k + 1]) ? v[mid + k + 1] : v[mid + k - 1] + 1;
      while (i < n && i - k < m && a[i] === b[i - k]) i++;
      v[mid + k] = i;
      if (i >= n && i - k >= m) return retrace(steps, n, m);
    }
  }
  return n + m > max ? null : [];
}
function retrace(steps, i, j) {
  const pairs = [];
  for (let d = steps.length - 1; d >= 0; d--) {
    const [v, mid, k] = [steps[d], d + 1, i - j];
    const from = k === -d || (k !== d && v[mid + k - 1] < v[mid + k + 1]) ? k + 1 : k - 1;
    const [pi, pj] = [v[mid + from], v[mid + from] - from];
    while (i > pi && j > pj && i > 0 && j > 0) pairs.push([--i, --j]);
    [i, j] = [pi, pj];
  }
  return pairs.reverse();
}

/** 依照順序挑出總共最像的配對。沒有對象的那一邊是 -1 */
function pairUp(n, m, like) {
  if (n * m > 40000) return [...Array(n).keys()].map((p) => [p, -1]).concat([...Array(m).keys()].map((q) => [-1, q]));
  const [w, s] = [new Float64Array((n + 1) * (m + 1)), new Float64Array((n + 1) * (m + 1))];
  const at = (p, q) => p * (m + 1) + q;
  for (let p = 1; p <= n; p++) for (let q = 1; q <= m; q++) {
    w[at(p, q)] = like(p - 1, q - 1);
    s[at(p, q)] = Math.max(s[at(p - 1, q)], s[at(p, q - 1)], w[at(p, q)] && s[at(p - 1, q - 1)] + w[at(p, q)]);
  }
  const out = [];
  for (let [p, q] = [n, m]; p || q;) {
    if (q && s[at(p, q)] === s[at(p, q - 1)]) out.push([-1, --q]);
    else if (p && s[at(p, q)] === s[at(p - 1, q)]) out.push([--p, -1]);
    else out.push([--p, --q]);
  }
  return out.reverse();
}

/** 把兩個清單對起來：相同的先配對，夾在中間的交給 fill(前一份的項目, 後一份的項目) */
function align(kept, a, b, fill) {
  const out = [];
  let [i, j] = [0, 0];
  for (const [x, y] of [...kept, [a.length, b.length]]) {
    const [p, q] = [[], []];
    while (i < x) p.push(i++);
    while (j < y) q.push(j++);
    if (p.length && q.length) out.push(...fill(p, q)); else out.push(...p.map((k) => [k, -1]), ...q.map((k) => [-1, k]));
    if (x < a.length) out.push([i++, j++]);
  }
  return out;
}
const closest = (p, q, like) => pairUp(p.length, q.length, (i, j) => like(p[i], q[j])).map(([i, j]) => [p[i] ?? -1, q[j] ?? -1]);

/** 一段文字裡改過的部分。回傳兩邊各自的 [[文字, 是否改過], …]。loose：不管空格 */
const PIECE = /\ue000[^\ue002]*\ue002|[\p{Script=Latin}\p{N}]+(?:[.,:'’/-][\p{Script=Latin}\p{N}]+)*|\s|./gsu;
const LOOSE = new RegExp(`(?:${PIECE.source})\\s*`, 'gsu'); // 空格跟著前面的字
/** 不管空格和換行時加的連字號 */
const bare = (s) => s.replace(/\s+/g, '').replace(/(?<=\p{Script=Latin})-(?=\p{Ll})/gu, '');
function markWords(a, b, loose) {
  const [x, y] = [a, b].map((s) => s.match(loose ? LOOSE : PIECE) ?? []);
  const [cx, cy] = [x, y].map((s) => s.map(() => true));
  const runs = [];
  const pairs = common(...(loose ? [x, y].map((s) => s.map(bare)) : [x, y]));
  for (const [i, j] of pairs) { const r = runs.at(-1); if (r && r.i + r.n === i && r.j + r.n === j) r.n++; else runs.push({ i, j, n: 1 }); }
  for (const { i, j, n } of runs) {
    const edge = i + j === 0 || (i + n === x.length && j + n === y.length);
    if (!edge && x.slice(i, i + n).join('').trim().length < 2) continue; // 夾在兩個修改中間、剛好相同的一個字不算，標示才不會斷斷續續
    for (let k = 0; k < n; k++) cx[i + k] = cy[j + k] = false;
  }
  if (loose) { // 同一個字被空格分開，不算修改
    let [i, j] = [0, 0];
    for (const [p, q] of [...pairs, [x.length, y.length]]) {
      if (bare(x.slice(i, p).join('')) === bare(y.slice(j, q).join(''))) { cx.fill(false, i, p); cy.fill(false, j, q); }
      [i, j] = [p + 1, q + 1];
    }
  }
  const join = (words, changed) => words.reduce((out, w, i) => {
    const s = loose && !changed[i + 1] ? w.trimEnd() : w; // 最後面的空格不標
    for (const [text, on] of [[s, changed[i]], [w.slice(s.length), false]]) { const last = out.at(-1); if (last?.[1] === on) last[0] += text; else if (text) out.push([text, on]); }
    return out;
  }, []);
  return [join(x, cx), join(y, cy)];
}

/** 比較時用的文字 */
const keysOf = (list, loose) => list.map((p) => (loose ? bare(p.text) : p.text));

/** 逐段比較。loose：不管空格，頁數也比較準確（PDF 用的）。moved：只有號碼跟著變的段落（見 follow.js），count 記下有幾個 */
function compareParagraphs(a, b, loose, moved, count) {
  const y = keysOf(b, loose);
  const x = keysOf(a, loose).map((s, i) => moved[i]?.to ?? s);
  // 有多像：相鄰兩個字的組合有多少比例兩邊都有，或開頭和結尾有多少字相同
  const known = new Map();
  const pairsOf = (s) => known.get(s) ?? known.set(s, [...s].reduce((out, c, i, all) => (i ? out.set(all[i - 1] + c, (out.get(all[i - 1] + c) ?? 0) + 1) : out), new Map())).get(s);
  const like = (i, j) => {
    const [p, q] = [pairsOf(x[i]), pairsOf(y[j])];
    let same = 0;
    for (const [g, n] of p) same += Math.min(n, q.get(g) ?? 0);
    const [s, t] = [x[i], y[j]];
    const short = Math.min(s.length, t.length);
    let [head, tail] = [0, 0];
    while (head < short && s[head] === t[head]) head++;
    while (tail < short - head && s.at(-1 - tail) === t.at(-1 - tail)) tail++;
    const score = Math.max((2 * same) / (s.length + t.length - 2 || 1), (head + tail) / Math.max(s.length, t.length));
    if (loose && head + tail === short && short > 5) return Math.max(score, 0.4); // 兩段接在一起了
    return score >= 0.4 ? score : 0;
  };
  const rows = align(common(x, y), x, y, (p, q) => closest(p, q, like));
  const changed = rows.map(([i, j]) => i < 0 || j < 0 || x[i] !== y[j]);
  for (const [i, j] of rows) if (j >= 0 && moved[i] && x[i] === y[j]) count[moved[i].kind]++;
  const nearby = []; // 用來說明在第幾頁的段落。刪掉的段落看它後面那一段
  for (let k = rows.length - 1; k >= 0; k--) nearby[k] = rows[k][1] >= 0 ? b[rows[k][1]] : nearby[k + 1];
  const paged = [...a, ...b].some((p) => p.page > 1);
  const pageOf = (k, marks) => {
    const p = nearby[k] ?? a[rows[k][0]];
    if (!p.pages || rows[k][1] < 0) return p.page;
    let at = 0; // 第一個改過的字
    for (const [s, on] of marks?.[1] ?? []) { if (on) break; at += s.length; }
    return p.pages.findLast(([from]) => from <= at)[1];
  };
  const out = [];
  let [last, page] = [-1]; // 上一個列出來的位置和頁數
  rows.forEach(([i, j], k) => {
    if ((!changed[k] && !changed[k - 1] && !changed[k + 1]) || out.length > MAX_LINES) return; // 前後各留一段沒有改的，比較容易找到位置
    const marks = changed[k] && i >= 0 && j >= 0 ? markWords(a[i].text, b[j].text, loose) : [];
    const start = last !== k - 1 || !k;
    const now = !paged ? undefined : changed[k] ? pageOf(k, marks) : start ? pageOf(k + 1) : page;
    if (start || (loose && now !== page)) out.push({ t: '@', page: now });
    [last, page] = [k, now];
    if (!changed[k]) { out.push({ t: ' ', text: tidy(b[j].text) }); return; }
    const [from, to] = marks.map((m) => m.map(([s, on]) => [tidy(s), on]));
    if (i >= 0) out.push({ t: '-', text: tidy(a[i].text), marks: from });
    if (j >= 0) out.push({ t: '+', text: tidy(b[j].text), marks: to });
  });
  return out;
}

/** 逐一比較各個部分：[內文, …其他部分]。names：其他部分的名稱。totals：PDF 各有幾頁。follow：有幾個號碼是跟著變的（pages 目錄的頁碼、refs 提到參考資料編號的段落） */
function compareParts(a, b, names, loose, totals) {
  const follow = { pages: 0, refs: 0 };
  const moved = followed(...[a, b].map((parts) => parts.map((p) => keysOf(p, loose))), common, totals);
  const lines = a.flatMap((x, i) => {
    const found = compareParagraphs(x, b[i], loose, moved[i], follow);
    return i && found.length ? [{ t: '#', text: names[i - 1] }, ...found] : found;
  });
  return { kind: 'doc', lines: lines.slice(0, MAX_LINES), truncated: lines.length > MAX_LINES, follow };
}

/* ───────────── Word ───────────── */

const SYMBOLS = { F0FE: '☑', F0FD: '☒', F0A8: '☐', F06F: '☐', F0FC: '✓', F0FB: '✗' }; // 用「插入符號」放進去的核取方塊
/** 圖片在文字裡記成「［圖片］」，前面藏著內容的代碼，換成另一張圖片時才看得出來；顯示之前再拿掉代碼 */
const picture = (crc) => `\ue000${crc.toString(16)}\ue001${T`［圖片］`}\ue002`;
const tidy = (s) => s.replace(/\ue000[0-9a-f]*\ue001|[\ue002-\ue004]/g, '');
const SKIP = new Set(['Fallback', 'del', 'moveFrom', 'rt']); // 給舊程式看的重複內容、追蹤修訂裡刪掉和移走的內容、注音
const PAGE_NUMBER = /^\s*(?:PAGE|NUMPAGES|SECTIONPAGES)\b/i; // 頁碼是 Word 自動算的，每次存檔都可能不一樣，不算修改
const [CONTENTS, PAGE_OF] = [/^\s*TOC\b/i, /^\s*PAGEREF\b/i]; // 目錄，以及目錄裡的頁碼

/** 讀成一段一段的文字，表格的一列算一段。page：Word 上次存檔時，這一段在第幾頁 */
function readParagraphs(zip, part) {
  const links = linksOf(zip, part);
  const lines = [];
  const rows = []; // 還沒結束的表格列
  const open = []; // 還沒結束的段落。文字方塊會讓段落裡面還有段落
  const fields = []; // 還沒結束的功能變數，例如頁碼、目錄
  let into = lines; // 讀完的段落要放到哪裡：整份文件，或表格裡的某一格
  let [page, run, reading, skip] = [1, 0, '', 0];
  const add = (s) => { const p = open.at(-1); if (p && !skip && !fields.at(-1)?.auto) { p.text += s; p.page ??= page; } };
  const showField = (f) => { if (PAGE_NUMBER.test(f?.code ?? '')) { add(T`［頁碼］`); f.auto = true; } };
  const image = (id) => { const l = links.get(id); if (l) add(picture(zip.crc(l.part))); };
  walk(zip.read(part), {
    open(name, a) {
      if (SKIP.has(name)) skip++;
      else if (name === 'p') { open.push({ text: '', run }); run = 0; }
      else if (name === 'r') run++;
      else if (name === 't' || name === 'instrText') reading = name;
      else if (name === 'fldSimple') { fields.push({ code: attr(a, 'instr') }); showField(fields.at(-1)); }
      else if (name === 'fldChar') {
        const type = attr(a, 'fldCharType');
        if (type === 'begin') fields.push({ code: '' }); else if (type === 'separate') showField(fields.at(-1)); else fields.pop();
      } else if (name === 'tr') rows.push({ cells: [], into });
      else if (name === 'tc') into = [];
      else if (name === 'lastRenderedPageBreak') page++;
      else if (name === 'blip') image(attr(a, 'embed'));
      else if (name === 'imagedata') image(attr(a, 'id'));
      else if (!run) return;
      else if (name === 'tab') add('\t');
      else if (name === 'cr' || (name === 'br' && !['page', 'column'].includes(attr(a, 'type')))) add('\n');
      else if (name === 'noBreakHyphen') add('-');
      else if (name === 'sym') add(SYMBOLS[attr(a, 'char')?.toUpperCase()] ?? '◆');
    },
    close(name) {
      if (SKIP.has(name)) skip--;
      else if (name === 'r') run--;
      else if (name === 't' || name === 'instrText') reading = '';
      else if (name === 'fldSimple') fields.pop();
      else if (name === 'p' && open.length) {
        const p = open.pop();
        run = p.run;
        if (p.text.trim()) into.push({ text: p.text.trimEnd(), page: p.page });
      } else if (name === 'tc' && rows.length) { rows.at(-1).cells.push(into); into = []; }
      else if (name === 'tr' && rows.length) {
        const row = rows.pop();
        into = row.into;
        const first = row.cells.flat()[0];
        if (first) into.push({ text: row.cells.map((c) => c.map((p) => p.text).join(' ')).join(' ｜ '), page: first.page });
      }
    },
    text(s) { if (reading === 't') add(PAGE_OF.test(fields.at(-1)?.code ?? '') && fields.some((f) => CONTENTS.test(f.code)) ? `\ue003${s}\ue004` : s); else if (reading && fields.length) fields.at(-1).code += s; },
  });
  return lines;
}

const WORD_PARTS = [[() => T`頁首和頁尾`, ['header', 'footer']], [() => T`註腳`, ['footnotes', 'endnotes']], [() => T`註解`, ['comments']]];
function readWord(buf) {
  if (!buf?.length) return [[], [], [], []]; // 從右鍵選單新增的檔案，第一次存檔之前是空的
  const { zip, main, links } = openOffice(buf);
  return [readParagraphs(zip, main), ...WORD_PARTS.map(([, types]) => {
    const seen = new Map(); // 首頁、奇數頁、偶數頁的頁首常常一樣，只留一份
    for (const l of links.values()) if (types.includes(l.type)) for (const { text } of readParagraphs(zip, l.part)) seen.set(text, { text });
    return [...seen.values()];
  })];
}

const compareWord = (before, after) => compareParts(readWord(before), readWord(after), WORD_PARTS.map(([name]) => name()));

/* ───────────── PDF ───────────── */

/**
 * PDF 的段落是從位置推算出來的，前面多幾個字、換行的位置跟著改變，同一段話就可能分得不一樣。
 * 所以先把兩邊的字對起來，整理成同樣的分段方式，才不會把沒有改的內容也列出來。
 */
function rejoin(a, b) {
  const { build } = require('./pdf');
  const [x, y] = [a, b].map((list) => list.map((p) => bare(build(p.lines).text)));
  const out = [[], []];
  let [i, j] = [0, 0];
  for (const [p, q] of [...common(x, y), [a.length, b.length]]) {
    const gap = [a.slice(i, p), b.slice(j, q)];
    for (const [k, list] of (gap[0].length && gap[1].length ? settle(gap) : gap).entries()) out[k].push(...list);
    if (p < a.length) { out[0].push(a[p]); out[1].push(b[q]); }
    [i, j] = [p + 1, q + 1];
  }
  return out.map((list) => list.map((p) => build(p.lines)));
}
const LONG = 4; // 連續幾個字相同才算對得起來
const pieces = (s) => Array.from({ length: Math.max(0, s.length - LONG + 1) }, (_, i) => s.substr(i, LONG));
function settle(gap) {
  // 每一行從第幾個字開始、是不是一段的開頭（2 確定、1 不確定、0 不是）
  const sides = gap.map((list) => {
    let [at, text] = [0, ''];
    const rows = list.flatMap((p) => p.lines.map((line, k) => { const s = bare(line.text); const row = { line, at, start: k ? 0 : p.sure ? 2 : 1 }; at += s.length; text += s; return row; }));
    return { rows: [...rows, { at, start: 2 }], text }; // 最後面也算一個分段的地方
  });
  const pairs = common(pieces(sides[0].text), pieces(sides[1].text));
  if (!pairs.length) return gap;
  const facing = [pairs, pairs.map(([p, q]) => [q, p])].map((same, k) => {
    let n = 0;
    return sides[k].rows.map(({ at }) => { // 這一行的開頭，在另一份的什麼位置：前面的字到哪裡、後面的字從哪裡開始
      while (n < same.length && same[n][0] + LONG <= at) n++;
      const [prev, next] = [same[n - 1], same[n]]; // next 可能橫跨這個位置
      const [touch, across] = [prev?.[0] + LONG === at, next?.[0] < at];
      const to = next ? next[1] + (across ? at - next[0] : 0) : Infinity;
      const from = across && !touch ? to : prev ? prev[1] + LONG : 0;
      return { from, to: Math.max(from, to), close: [touch && from, next?.[0] <= at && to] }; // 前後對到的字可能重疊
    });
  });
  // 一邊確定是新的一段，另一邊剛好是一行的開頭：上一段只是剛好寫滿，所以另一邊也是新的一段
  const rowAt = sides.map(({ rows }) => new Map(rows.map((r) => [r.at, r])));
  for (let more = true; more;) {
    more = false;
    facing.forEach((list, k) => list.forEach(({ close }, n) => { if (sides[k].rows[n].start === 2) for (const at of close) { const r = rowAt[1 - k].get(at); if (r && r.start !== 2) { r.start = 2; more = true; } } }));
  }
  // 只有一邊分段：接起來
  const starts = sides.map(({ rows }) => rows.filter((r) => r.start).map((r) => r.at));
  return sides.map(({ rows }, k) => {
    const [out, other] = [[], starts[1 - k]];
    let n = 0;
    rows.slice(0, -1).forEach((r, i) => {
      const { from, to } = facing[k][i];
      while (n < other.length && other[n] < from) n++;
      if (!i || (r.start && other[n] <= to)) out.push({ lines: [r.line] }); else out.at(-1).lines.push(r.line);
    });
    return out;
  });
}

/** 各個部分的 [修改前, 修改後]：內文、頁首和頁尾、註腳、註解、表單、注音 */
function pdfParts([a, b]) {
  const parts = a.parts.map((x, i) => (i === 0 || i === 2 ? rejoin(x, b.parts[i]) : [x, b.parts[i]]));
  return [...parts, parts[0].map((list) => list.filter((p) => p.sounds).map(({ sounds, page }) => ({ text: sounds, page })))];
}
async function comparePdf(before, after) {
  const docs = await require('./pdf').readPdfs([before, after]);
  const parts = pdfParts(docs);
  return { ...compareParts(parts.map((p) => p[0]), parts.map((p) => p[1]), [T`頁首和頁尾`, T`註腳`, T`註解`, T`表單`, T`注音`], true, docs.map((d) => d.total)), pdf: true, pages: docs.map((d) => d.total), blank: docs[1].blank };
}

/* ───────────── Excel ───────────── */

const letters = (n) => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
const columnOf = (s) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);

/** 公式裡的位置：B2、$B$2、A1:C9、B:B、'明細 表'!B2。引號裡的文字也會比對到，要略過 */
const CELL = '\\$?[A-Z]{1,3}\\$?\\d{1,7}';
const PLACE = new RegExp(`"[^"]*"|(?<![\\p{L}\\p{N}_.$!\\]])((?:'(?:[^']|'')+'|[\\p{L}_][\\p{L}\\p{N}_.]*)!)?(${CELL}(?::${CELL})?|\\$?[A-Z]{1,3}:\\$?[A-Z]{1,3}|\\$?\\d{1,7}:\\$?\\d{1,7})(?![\\p{L}\\p{N}_(!.])`, 'gu');
/** 把公式裡的位置換成新的位置。mapOf(工作表名稱) 回傳 { col, row, name }，沒有就不換 */
const relocate = (formula, mapOf) => formula.replace(PLACE, (all, sheet = '', cells) => {
  const map = cells && mapOf(sheet.slice(0, -1).replace(/^'|'$/g, '').replaceAll("''", "'"));
  return !map ? all : (sheet && (map.name || sheet)) + cells.replace(/(\$?)(?:([A-Z]+)|(\d+))/g, (_, lock, col, row) => lock + (col ? letters(map.col(columnOf(col), lock)) : map.row(Number(row), lock)));
});
/** 往下拉產生的公式只記在第一格，其他格要自己推算 */
const dragged = (formula, cols, rows) => relocate(formula, () => ({ col: (n, lock) => (lock ? n : n + cols), row: (n, lock) => (lock ? n : n + rows) }));

const PLAIN_FORMATS = { 9: '%', 10: '%', 3: ',', 4: ',', 37: ',', 38: ',', 39: ',', 40: ',', 41: ',', 42: ',', 43: ',', 44: ',', 45: 'date', 46: 'length', 47: 'date' };
/** 數字要怎麼顯示。沒有寫出格式代碼的，是 Excel 內建的編號（中文版的 27 之後多半是民國年） */
function formatOf(id, code) {
  if (code == null) return PLAIN_FORMATS[id] ?? ([27, 28, 29, 36, 50, 51, 54, 57, 58].includes(id) ? 'roc' : (id >= 14 && id <= 22) || (id >= 30 && id <= 35) || (id >= 52 && id <= 56) ? 'date' : '');
  const first = code.split(';')[0].replace(/"[^"]*"|[\\_*]./g, '');
  if (/\[[hms]+\]/i.test(first)) return 'length';
  const c = first.replace(/\[[^\]]*\]/g, '');
  if (/general|通用/i.test(c)) return '';
  if (/[ymdhs]|e(?![+-])/i.test(c)) return /\[\$-(?:\w*)404\]/.test(first) && /[eg]/i.test(c) ? 'roc' : 'date';
  return c.includes('%') ? '%' : /[#0],[#0]/.test(c) ? ',' : '';
}
const two = (n) => String(n).padStart(2, '0');
function showNumber(raw, format, offset = 0) {
  const n = Number(raw);
  if (!raw.trim() || !Number.isFinite(n)) return raw;
  if (format === 'length') { const m = Math.round(n * 1440); return `${Math.trunc(m / 60)}:${two(Math.abs(m % 60))}`; }
  if ((format === 'date' || format === 'roc') && n >= 0 && n < 2958466) {
    const d = new Date(Math.round((n + offset - 25569) * 86400) * 1000); // Excel 從 1900 年開始算天數
    const time = `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
    const day = `${d.getUTCFullYear() - (format === 'roc' ? 1911 : 0)}/${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
    return n < 1 ? time : Number.isInteger(n) ? day : `${day} ${time}`;
  }
  const s = String(Number((format === '%' ? n * 100 : n).toPrecision(15)));
  return format === '%' ? `${s}%` : format === ',' ? s.replace(/^-?\d+/, (x) => x.replace(/\B(?=(\d{3})+$)/g, ',')) : s;
}

/** 換行這類字元在 Excel 檔裡會寫成 _x000D_ 的樣子 */
const clean = (s) => s.replace(/_x([0-9A-Fa-f]{4})_/g, (_, x) => String.fromCharCode(parseInt(x, 16))).replace(/\r\n?/g, '\n');

/** 文字統一存放在這裡，儲存格只記編號 */
function readShared(xml) {
  const out = [];
  let [s, reading, skip] = ['', false, false];
  walk(xml, {
    open(name) { if (name === 'si') s = ''; else if (name === 'rPh') skip = true; else if (name === 't') reading = !skip; }, // rPh 是日文的讀音
    close(name) { if (name === 'si') out.push(clean(s)); else if (name === 'rPh') skip = false; else if (name === 't') reading = false; },
    text(x) { if (reading) s += x; },
  });
  return out;
}
function readFormats(xml) {
  const [codes, out] = [new Map(), []];
  let inside = false;
  walk(xml, {
    open(name, a) {
      if (name === 'numFmt') codes.set(attr(a, 'numFmtId'), attr(a, 'formatCode'));
      else if (name === 'cellXfs') inside = true;
      else if (inside && name === 'xf') { const id = attr(a, 'numFmtId') ?? '0'; out.push(formatOf(Number(id), codes.get(id))); }
    },
    close(name) { if (name === 'cellXfs') inside = false; },
  });
  return out;
}

/** 一張工作表：列 → 欄 → { v: 顯示的內容, f: 公式 }。空白的格子不算 */
function readSheet(xml, book) {
  const rows = new Map();
  const drags = new Map(); // 往下拉的公式：代碼 → 第一格
  let spills = []; // 一個公式填滿的範圍，裡面的其他格只有結果
  let [row, col, cell, target, skip] = [0, 0, null, null, false];
  const put = () => {
    if (cell.drag !== null) {
      const first = drags.get(cell.drag);
      if (cell.f) drags.set(cell.drag, { f: cell.f, row, col });
      else if (first) cell.f = dragged(first.f, col - first.col, row - first.row);
    } else if (cell.f === null && spills.some((s) => col >= s.left && col <= s.right && row >= s.top)) cell.f = '';
    const f = cell.f?.replace(/_xl(?:fn|ws|pm|udf)\./g, '');
    const v = cell.type === 's' ? book.shared[Number(cell.v)] ?? '' : cell.type === 'b' ? (cell.v === '1' ? 'TRUE' : 'FALSE') : !cell.type || cell.type === 'n' ? showNumber(cell.v, cell.format, book.offset) : clean(cell.v);
    if (v === '' && f === undefined) return;
    if (++book.cells > MAX_CELLS) throw new Unreadable('large');
    if (!rows.has(row)) rows.set(row, new Map());
    rows.get(row).set(col, f === undefined ? { v } : { v, f });
  };
  walk(xml, {
    open(name, a) {
      if (name === 'row') { row = Number(attr(a, 'r') ?? row + 1); col = 0; spills = spills.filter((s) => s.bottom >= row); }
      else if (name === 'c') {
        const at = attr(a, 'r');
        col = at ? columnOf(at.replace(/\d+$/, '')) : col + 1;
        cell = { type: attr(a, 't'), format: book.formats[Number(attr(a, 's') ?? 0)], v: '', f: null, drag: null };
      } else if (!cell) return;
      else if (name === 'f') {
        cell.f = '';
        target = 'f';
        const area = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(attr(a, 'ref') ?? '');
        if (attr(a, 't') === 'shared') cell.drag = attr(a, 'si');
        else if (area) spills.push({ left: columnOf(area[1]), top: Number(area[2]), right: columnOf(area[3]), bottom: Number(area[4]) });
      } else if (name === 'rPh') skip = true;
      else if ((name === 'v' || name === 't') && !skip) target = 'v';
    },
    close(name) {
      if (name === 'rPh') skip = false;
      else if (name === 'f' || name === 'v' || name === 't') target = null;
      else if (name === 'c' && cell) { put(); cell = null; }
    },
    text(s) { if (cell && target) cell[target] += s; },
  });
  return rows;
}

function readExcel(buf) {
  if (!buf?.length) return [];
  const { zip, main, links } = openOffice(buf);
  const part = (type) => [...links.values()].find((l) => l.type === type)?.part ?? path.posix.join(path.posix.dirname(main), `${type}.xml`);
  const book = { shared: readShared(zip.read(part('sharedStrings'))), formats: readFormats(zip.read(part('styles'))), offset: 0, cells: 0 };
  const list = [];
  walk(zip.read(main), {
    open(name, a) {
      if (name === 'workbookPr' && /^(1|true)$/.test(attr(a, 'date1904') ?? '')) book.offset = 1462; // 早期 Mac 版從 1904 年開始算
      const to = name === 'sheet' && links.get(attr(a, 'id'));
      if (to && to.type === 'worksheet') list.push({ name: attr(a, 'name') ?? '', id: attr(a, 'sheetId'), part: to.part });
    },
  });
  return list.map((s) => ({ name: s.name, id: s.id, rows: readSheet(zip.read(s.part), book) }));
}

/** 同一張工作表：名稱相同；改過名稱的看代碼 */
function pairSheets(a, b) {
  const pairs = b.map((y) => ({ x: a.find((x) => x.name === y.name), y }));
  const used = new Set(pairs.map((p) => p.x));
  for (const p of pairs) if (!p.x) { p.x = a.find((x) => !used.has(x) && x.id === p.y.id); used.add(p.x); }
  return [...pairs, ...a.filter((x) => !used.has(x)).map((x) => ({ x }))];
}

const isFormula = (c) => c?.f != null;
const order = (map) => [...map.keys()].sort((p, q) => p - q);
const push = (map, key, value) => (map.has(key) ? map.get(key).push(value) : map.set(key, [value]));

/**
 * 兩張工作表的欄和列怎麼對應。插入或刪除整欄、整列之後，後面的位置都會移動，所以不能只看位置。
 * 公式一律當成 ƒ：算出來的結果變了，不代表使用者改過。
 */
function matchSheet(x, y) {
  const typed = (c) => (isFormula(c) ? 'ƒ' : c?.v ?? '');

  // 欄
  const columns = ({ rows }) => {
    const cols = new Map();
    for (const r of order(rows)) for (const [c, cell] of rows.get(r)) if (!(cols.get(c)?.length >= 400)) push(cols, c, typed(cell));
    return order(cols).map((n) => ({ n, values: cols.get(n), key: cols.get(n).join('\u0001') }));
  };
  const [ca, cb] = [columns(x), columns(y)];
  const overlap = (i, j) => {
    const [p, q] = [ca[i].values, cb[j].values];
    const left = new Map();
    let same = 0;
    for (const v of p) left.set(v, (left.get(v) ?? 0) + 1);
    for (const v of q) if (left.get(v) > 0) { same++; left.set(v, left.get(v) - 1); }
    return same / Math.max(p.length, q.length) + (p[0] === q[0] ? 1 : 0) + (ca[i].n === cb[j].n ? 0.1 : 0); // 看內容、標題，最後才看位置
  };
  const cols = align(common(ca.map((c) => c.key), cb.map((c) => c.key)), ca, cb, (p, q) => closest(p, q, overlap))
    .map(([i, j]) => ({ a: ca[i]?.n, b: cb[j]?.n }));

  // 列
  const shared = cols.filter((c) => c.a && c.b);
  const [na, nb] = [order(x.rows), order(y.rows)];
  const [ta, tb] = [na.map((r) => shared.map((c) => typed(x.rows.get(r).get(c.a)))), nb.map((r) => shared.map((c) => typed(y.rows.get(r).get(c.b))))];
  const [ka, kb] = [ta, tb].map((t) => t.map((r) => r.join('\u0001')));
  const [la, lb] = [ta, tb].map((t) => t.map((r) => r.find((v) => v && v !== 'ƒ'))); // 每一列的名稱：第一個自己輸入的內容
  const like = (i, j) => {
    let [same, all] = [0, 0];
    ta[i].forEach((v, k) => { if (v || tb[j][k]) all++; if (v && v === tb[j][k]) same++; });
    return same / (all || 1);
  };
  const kept = common(ka, kb);
  const [to, from] = [new Map(kept), new Map(kept.map(([i, j]) => [j, i]))];
  const link = (i, j) => { to.set(i, j); from.set(j, i); };
  /** 每一列夾在第幾個「沒有變的列」後面 */
  const zones = (list, side) => { let k = 0; return list.map((_, i) => { while (k < kept.length && kept[k][side] < i) k++; return k; }); };
  const [za, zb] = [zones(na, 0), zones(nb, 1)];
  const moved = new Set();
  // 換了位置的列（例如重新排序）：內容完全一樣，或名稱一樣、內容也差不多
  const free = (keys) => { const out = new Map(); keys.forEach((k, j) => { if (!from.has(j) && lb[j]) push(out, k, j); }); return out; };
  let spots = free(kb);
  ka.forEach((k, i) => { const j = to.has(i) ? undefined : spots.get(k)?.shift(); if (j !== undefined) { link(i, j); moved.add(j); } });
  spots = free(lb);
  la.forEach((k, i) => {
    const list = to.has(i) || !(spots.get(k)?.length <= 200) ? [] : spots.get(k).filter((j) => !from.has(j) && like(i, j) >= 0.4);
    const j = list.sort((p, q) => like(i, q) - like(i, p) || Math.abs(p - i) - Math.abs(q - i))[0];
    if (j !== undefined) { link(i, j); if (za[i] !== zb[j]) moved.add(j); }
  });
  // 其他的：和夾在同樣位置的列配對
  const rest = (z, done) => { const out = new Map(); z.forEach((k, i) => { if (!done.has(i)) push(out, k, i); }); return out; };
  const [ra, rb] = [rest(za, to), rest(zb, from)];
  for (const [z, p] of ra) {
    const q = rb.get(z) ?? [];
    // 數量一樣，就是在原地修改
    for (const [i, j] of p.length === q.length ? p.map((i, k) => [i, q[k]]) : closest(p, q, (i, j) => { const n = like(i, j); return n > 0.34 ? n : 0; })) if (i >= 0 && j >= 0) link(i, j);
  }

  // 依照新的順序排列；刪掉的列放在它原本的上一列後面
  const gone = new Map();
  let last = -1;
  na.forEach((a, i) => { const j = to.get(i); if (j === undefined) push(gone, last, { a }); else if (!moved.has(j)) last = j; });
  const rows = [...(gone.get(-1) ?? []), ...nb.flatMap((b, j) => [{ a: na[from.get(j)], b, moved: moved.has(j) }, ...(gone.get(j) ?? [])])];

  /** 舊的位置現在在哪裡。空白的位置跟著前面最近的一起移動；已經刪掉的是 undefined */
  const follow = (pairs) => {
    const now = new Map(pairs.filter((p) => p.a).map((p) => [p.a, p.b]));
    const known = pairs.filter((p) => p.a && p.b && !p.moved).sort((p, q) => p.a - q.a);
    return (n) => {
      if (now.has(n)) return now.get(n);
      let [lo, hi] = [0, known.length];
      while (lo < hi) { const half = (lo + hi) >> 1; if (known[half].a < n) lo = half + 1; else hi = half; }
      return lo ? n + known[lo - 1].b - known[lo - 1].a : n;
    };
  };
  return { cols, rows, col: follow(cols), row: follow(rows) };
}

/** 插入或刪除欄、列時，Excel 會自動改寫公式裡的位置，這不算使用者改的 */
function sameFormula(before, after, here, maps) {
  if (before === after) return true;
  let lost = false;
  const or = (n) => n ?? ((lost = true), 1);
  const moved = relocate(before, (sheet) => { const m = maps.get(sheet || here); return m && { name: m.name, col: (n) => or(m.col(n)), row: (n) => or(m.row(n)) }; });
  const shape = (f) => relocate(f, () => ({ col: () => 1, row: () => 1 }));
  return moved === after || (lost && shape(moved) === shape(after)); // 範圍的頭尾被刪掉時，範圍會自動縮小
}

function compareExcel(before, after) {
  const pairs = pairSheets(readExcel(before), readExcel(after)).map(({ x, y }) => ({ x, y, map: x && y && matchSheet(x, y) }));
  const quoted = (name) => `${/^[\p{L}_][\p{L}\p{N}_.]*$/u.test(name) ? name : `'${name.replaceAll("'", "''")}'`}!`;
  const maps = new Map(pairs.filter((p) => p.map).map(({ x, y, map }) => [x.name, { ...map, name: x.name === y.name ? '' : quoted(y.name) }]));
  return { kind: 'sheets', sheets: pairs.map(({ x, y, map }) => (map ? changedSheet(x, y, map, (p, q) => sameFormula(p, q, x.name, maps)) : wholeSheet(x ?? y, x ? '-' : '+'))).filter(Boolean) };
}

const cellOf = (c) => (c ? { v: c.v || (c.f ? `=${c.f}` : '') } : null);
/** 整張新增或刪除的工作表 */
function wholeSheet({ name, rows }, t) {
  const cols = order(new Map([...rows.values()].flatMap((r) => [...r])));
  const list = order(rows);
  return { name, t, cols: cols.map((c) => ({ name: letters(c), t: ' ' })), rows: list.slice(0, MAX_ROWS).map((r) => ({ t, n: r, cells: cols.map((c) => cellOf(rows.get(r).get(c))) })), more: Math.max(0, list.length - MAX_ROWS), hidden: 0, count: {} };
}

const isText = (s) => /[^\d\s.,:/%-]/.test(s);
/** 一張工作表裡改過的地方，沒有就是 null */
function changedSheet(x, y, map, same) {
  const cols = map.cols.map(({ a, b }) => ({ a, b, name: letters(b ?? a), t: a && b ? ' ' : b ? '+' : '-' }));
  const count = { cells: 0, added: 0, deleted: 0, moved: 0, results: 0, colsAdded: cols.filter((c) => c.t === '+').length, colsDeleted: cols.filter((c) => c.t === '-').length };
  const all = map.rows.map(({ a, b, moved }) => {
    const [ra, rb] = [x.rows.get(a), y.rows.get(b)];
    if (!ra || !rb) { count[rb ? 'added' : 'deleted']++; return { t: rb ? '+' : '-', n: b ?? a, main: true, cells: cols.map((c) => cellOf(rb ? rb.get(c.b) : ra.get(c.a))) }; }
    let [main, result] = [false, false];
    const cells = cols.map(({ a: p, b: q, t }) => {
      const [c, d] = [ra.get(p), rb.get(q)];
      if (!c && !d) return null;
      if (t !== ' ') { main = true; return { ...cellOf(d ?? c), t }; }
      const formula = isFormula(c) || isFormula(d);
      if (formula ? isFormula(c) && isFormula(d) && same(c.f, d.f) : c?.v === d?.v) {
        if (c.v === d.v) return cellOf(d);
        result = true;
        return { t: '~', was: c.v, v: d.v }; // 公式沒有改，只是算出來的結果變了
      }
      main = true;
      count.cells++;
      const [was, v] = [c?.v ?? '', d?.v ?? ''];
      return { t: '*', was, v, f: c?.f || d?.f ? [c?.f, d?.f] : undefined, marks: [was, v].every((s) => s.length > 7 && isText(s)) ? markWords(was, v) : undefined };
    });
    if (moved) count.moved++;
    if (result && !main) count.results++;
    return { t: moved ? '>' : ' ', n: b, from: moved ? a : undefined, main, side: moved || result, cells };
  });
  const main = all.filter((r) => r.main);
  const side = all.filter((r) => !r.main && r.side);
  if (!main.length && !side.length && x.name === y.name) return null;
  // 只是換了位置、或只有計算結果跟著變的列，太多的時候就只說有幾列
  const picked = new Set([...main.slice(0, MAX_ROWS), ...(side.length <= 10 ? side : main.length ? [] : side.slice(0, 10))]);
  const head = all.find((r) => r.t !== '-' && r.cells.filter((c) => c && isText(c.v)).length > 1); // 標題列，方便看出每一欄是什麼
  const rows = all.filter((r) => picked.has(r) || (picked.size && r === head));
  // 欄太多的時候，只留下有改到的，以及最前面的文字欄（通常是名稱）
  const label = cols.findIndex((_, i) => all.some((r) => r !== head && r.cells[i] && isText(r.cells[i].v)));
  const keep = cols.map((_, i) => cols.length <= 8 || i === label || rows.some((r) => (r.t === '+' || r.t === '-' ? r.cells[i] : r.cells[i]?.t)));
  const only = (list) => list.filter((_, i) => keep[i]);
  return {
    name: y.name, was: x.name === y.name ? undefined : x.name, t: ' ', cols: only(cols).map(({ name, t }) => ({ name, t })),
    rows: rows.map(({ t, n, from, cells }) => ({ t, n, from, cells: only(cells) })), more: Math.max(0, main.length - MAX_ROWS), hidden: keep.filter((k) => !k).length, count,
  };
}

/* ───────────── 對外 ───────────── */

/**
 * 比較兩份檔案；before 或 after 是 null 時，代表新增或刪除。回傳其中一種：
 * { kind: 'doc', lines }（Word、PDF）、{ kind: 'sheets', sheets }（Excel）、{ kind: 'binary', why }（看不到的原因）、null（不是這幾種檔案）
 */
function compareNow(file, before, after) {
  const failed = (e) => { const why = whyNot(e); return why === 'broken' ? null : { kind: 'binary', why, side: e.side }; };
  const type = path.extname(file);
  if (PDF.test(type)) return comparePdf(before, after).catch(failed);
  try { return (WORD.test(type) ? compareWord : compareExcel)(before, after); } catch (e) { return failed(e); }
}
const whyNot = (e) => e.why ?? (e.code === 'ERR_BUFFER_TOO_LARGE' ? 'large' : 'broken');

/**
 * 搜尋時用的內容，一段文字或表格的一列算一項。讀不出來就是空的，不是 Office 檔案是 null。
 * 表格的 key 相同就是沒有改過：公式算出來的結果變了不算，所以要另外看每一格（cells）。
 */
function readText(file, buf) {
  const type = path.extname(file);
  try {
    if (WORD.test(type)) return readWord(buf).flat().map(({ text }) => (text.includes('\ue003') ? { id: text.replace(/\ue003[^\ue004]*\ue004/g, ''), text: tidy(text) } : tidy(text))); // 目錄的頁碼跟著變，不算修改
    if (!EXCEL.test(type)) return null;
    return readExcel(buf).flatMap(({ name, rows }) => [name, ...order(rows).map((r) => {
      const list = [...rows.get(r).values()];
      return { key: list.map((c) => (isFormula(c) ? 'ƒ' : c.v)).join('\u0001'), cells: list.map((c) => c.v) };
    })]);
  } catch (e) { return whyNot(e) === 'broken' ? null : []; }
}
/** 搜尋時用的 PDF 內容：[修改前, 修改後] 各自的一段一段。段落的分法要兩份一起看才知道，所以不能分開讀。id 相同就是沒有改過，或只有號碼跟著變 */
async function pdfTexts(before, after) {
  const docs = await require('./pdf').readPdfs([before, after], true);
  const parts = pdfParts(docs);
  const moved = followed(...[0, 1].map((k) => parts.map((p) => keysOf(p[k], true))), common, docs.map((d) => d.total));
  return [0, 1].map((k) => parts.flatMap((p, n) => p[k].map(({ text }, i) => ({ id: (!k && moved[n][i]?.to) || bare(text), text }))));
}

/**
 * 大檔案要讀好幾秒，所以在另一條執行緒進行，畫面才不會停住。一次讀一份，太久或太占記憶體就放棄，結果是 LARGE。
 * jobs 裡的東西都可以用，例如 ask('pdfTexts', 修改前, 修改後)。用完要 stop。
 */
const LARGE = { kind: 'binary', why: 'large' };
function createReader() {
  let [worker, last] = [null, Promise.resolve()];
  const stop = () => { worker?.terminate(); worker = null; };
  const run = (job) => new Promise((resolve) => {
    const mine = (worker ??= new Worker(__filename, { workerData: { office: true, lang: [Lang.code, Lang.words] }, resourceLimits: { maxOldGenerationSizeMb: 2048 } }));
    const done = (result) => { clearTimeout(timer); clearInterval(watch); mine.off('message', done).off('error', failed); resolve(result); };
    const giveUp = (result) => { done(result); stop(); };
    const failed = (e) => giveUp(e.code === 'ERR_WORKER_OUT_OF_MEMORY' ? LARGE : null);
    const timer = setTimeout(giveUp, TIME_LIMIT, LARGE);
    const [used, limit] = [process.memoryUsage.rss(), 2e9]; // 特製的 PDF 解開後可能有好幾 GB
    const watch = setInterval(() => { if (process.memoryUsage.rss() - used > limit) giveUp(LARGE); }, 200);
    mine.on('message', done).on('error', failed);
    mine.postMessage(job);
  });
  return { stop, ask: (...job) => (last = last.then(() => run(job))) };
}
/** sides：前後兩份的 { data }，沒有檔案是 null；太大的檔案沒有 data */
function compare(file, sides) {
  if (![WORD, EXCEL, PDF].some((t) => t.test(path.extname(file)))) return null;
  if (sides.some((s) => s && !s.data)) return LARGE;
  const reader = createReader();
  return reader.ask('compareNow', file, ...sides.map((s) => s?.data)).finally(reader.stop);
}
if (!isMainThread && workerData?.office) {
  Lang.use(...workerData.lang);
  const jobs = { compareNow, pdfTexts };
  parentPort.on('message', async ([name, ...data]) => parentPort.postMessage(await jobs[name](...data.map((d) => (d instanceof Uint8Array ? Buffer.from(d.buffer, d.byteOffset, d.byteLength) : d)))));
}

module.exports = { compare, readText, createReader, internals: { compareNow, readWord, readExcel, common, markWords, dragged } };
