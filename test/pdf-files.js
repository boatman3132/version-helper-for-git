'use strict';
/** 測試用：直接產生 PDF 檔，不需要其他軟體。中文用 PDF 閱讀器都有的對照表，不必內嵌字型 */
const { deflateSync } = require('node:zlib');

const PAPER = [595, 842]; // A4
const wide = (s) => [...s].reduce((n, c) => n + (c < '\u0100' ? 0.5 : 1), 0);

/** 依照寬度（幾個中文字）換行。標點不放在行首，英文、俄文和越南文這類有空格的文字，單字不拆開 */
function wrap(text, width) {
  const lines = [''];
  for (const w of text.match(/(?:[!-~\u00c0-\u024f\u0400-\u04ff\u1e00-\u1eff]+|[^!-~]\p{M}*)[，。、；：？！）」』]*/gu) ?? []) {
    if (wide(lines.at(-1) + w) > width && lines.at(-1)) lines.push('');
    if (w !== ' ' || lines.at(-1)) lines[lines.length - 1] += w;
  }
  return lines.map((l) => l.trimEnd());
}

/**
 * 把一段一段的文字排成一頁一頁。每一段可以是文字、表格的一列 [一格, …]，或 { text, note: 註腳 }
 * width 一行幾個字、size 字的大小、rows 一頁幾行、header／footer(第幾頁, 共幾頁)、heading 表格換頁時要重複的標題列、
 * mark 註腳的編號縮小成幾倍、往上移幾個字高（Word 的中文字型是 [0.5, 0.5]）
 */
function layout(paragraphs, { width = 36, size = 12, rows = 36, header, footer = (n) => String(n), heading, mark: [small, up] = [0.6, 0.35] } = {}) {
  const [step, left, top] = [size * 1.6, 72, 90];
  const pages = [];
  let [row, notes, number] = [rows, [], 0];
  const page = () => pages.at(-1);
  const put = (x, text, big = size, raise = 0) => page().push([x, top + row * step - raise, big, text]);
  const cells = (list) => list.forEach((c, i) => put(left + i * 120, c));
  const room = (n = 1) => {
    if (row + n + notes.length <= rows) return;
    pages.push([]); [row, notes] = [0, []];
    if (heading && pages.length > 1) { cells(heading); row++; }
  };
  for (const p of paragraphs) {
    if (Array.isArray(p)) { room(); cells(p); row++; continue; }
    const lines = wrap(p.text ?? p, width);
    lines.forEach((l, i) => {
      const last = i === lines.length - 1;
      room(p.note && last ? 2 : 1);
      if (l) put(left, l);
      if (p.note && last) { number++; put(left + wide(l) * size, String(number), size * small, size * up); notes.push([number, p.note]); page().notes = notes; }
      row++;
    });
  }
  pages.forEach((list, i) => {
    (list.notes ?? []).forEach(([n, text], k) => { const y = 760 + (k - list.notes.length) * 14; list.push([left, y - 9 * up, 9 * small, String(n)], [left + 6, y, 9, text]); });
    if (header) list.push([260, 40, 9, header]);
    if (footer) list.push([290, 810, 9, footer(i + 1, pages.length)]);
  });
  return pages;
}

const hex = (s) => `<${Buffer.from(s, 'utf16le').swap16().toString('hex')}>`;
/**
 * pages：[[x, 離頁面上緣多遠, 大小, 文字, 標記, 字型], …] 的清單。標記是 Artifact 時，代表不屬於內文（Word 輸出的頁首就是這樣）。字型 F2 是符號用的
 * notes 註解 [{ page, type, text }]、fields 表單 [{ name, label, value }或{ name, label, on }]、lock 設密碼、
 * font 換一種文字對照表、map 附上自己的對照表（可以用一般字型沒有的字）
 */
function pdf(pages, { notes = [], fields = [], lock, font = 'UniCNS-UTF16-H', map } = {}) {
  const objects = [];
  const add = (body) => objects.push(body);
  const stream = (text) => { const data = deflateSync(text); return Buffer.concat([Buffer.from(`<</Length ${data.length}/Filter/FlateDecode>>stream\n`), data, Buffer.from('\nendstream')]); };
  const [catalog, tree] = [add(''), add('')];
  const all = map && add(stream('/CIDInit/ProcSet findresource begin 1 begincmap 1 begincodespacerange <0000> <ffff> endcodespacerange 1 beginbfrange <0000> <ffff> <0000> endbfrange endcmap end'));
  const [main, signs] = ['MingLiU', 'Wingdings'].map((name) => {
    const about = add(`<</Type/FontDescriptor/FontName/${name}/Flags 4/FontBBox[0 -200 1000 880]/ItalicAngle 0/Ascent 880/Descent -120/CapHeight 700/StemV 80>>`);
    const face = add(`<</Type/Font/Subtype/CIDFontType0/BaseFont/${name}/CIDSystemInfo<</Registry(Adobe)/Ordering(${map ? 'Identity' : 'CNS1'})/Supplement 0>>/FontDescriptor ${about} 0 R/DW 1000/W[${map ? '32 126' : '1 95'} 500]>>`);
    return add(`<</Type/Font/Subtype/Type0/BaseFont/${name}/Encoding/${map ? 'Identity-H' : font}/DescendantFonts[${face} 0 R]${map ? `/ToUnicode ${all} 0 R` : ''}>>`);
  });
  const boxes = [];
  const kids = pages.map((list, i) => {
    const content = add(stream(list.map(([x, y, size, text, tag = 'P', face = 'F1']) => `/${tag} BMC BT /${face} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${(PAPER[1] - y).toFixed(2)} Tm ${hex(text)} Tj ET EMC`).join('\n')));
    const annots = [
      ...notes.filter((n) => (n.page ?? 1) === i + 1).map((n) => add(`<</Type/Annot/Subtype/${n.type ?? 'Text'}/Rect[400 700 420 720]/Contents ${hex(`\ufeff${n.text}`)}>>`)),
      ...(i ? [] : fields.map((f, k) => {
        const kind = 'on' in f ? `/FT/Btn/V/${f.on ? 'Yes' : 'Off'}/AS/${f.on ? 'Yes' : 'Off'}/AP<</N<</Yes ${main} 0 R/Off ${main} 0 R>>>>` : `/FT/Tx/V ${hex(`\ufeff${f.value ?? ''}`)}`;
        boxes.push(add(`<</Type/Annot/Subtype/Widget/Rect[100 ${600 - k * 30} 200 ${620 - k * 30}]/T(${f.name})/TU ${hex(`\ufeff${f.label}`)}${kind}>>`));
        return boxes.at(-1);
      })),
    ];
    return add(`<</Type/Page/Parent ${tree} 0 R/MediaBox[0 0 ${PAPER.join(' ')}]/Contents ${content} 0 R/Resources<</Font<</F1 ${main} 0 R/F2 ${signs} 0 R>>>>/Annots[${annots.map((n) => `${n} 0 R`).join(' ')}]>>`);
  });
  objects[catalog - 1] = `<</Type/Catalog/Pages ${tree} 0 R${boxes.length ? `/AcroForm<</Fields[${boxes.map((n) => `${n} 0 R`).join(' ')}]>>` : ''}>>`;
  objects[tree - 1] = `<</Type/Pages/Count ${kids.length}/Kids[${kids.map((n) => `${n} 0 R`).join(' ')}]>>`;

  const parts = [Buffer.from('%PDF-1.7\n')];
  let at = parts[0].length;
  const where = objects.map((body, i) => { const from = at; const part = Buffer.concat([Buffer.from(`${i + 1} 0 obj`), Buffer.from(body), Buffer.from('\nendobj\n')]); parts.push(part); at += part.length; return from; });
  const secret = (c) => `<${c.repeat(64)}>`; // 隨便填的，所以空白的密碼一定不對
  parts.push(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${where.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size ${objects.length + 1}/Root ${catalog} 0 R${lock ? `/ID[<00><00>]/Encrypt<</Filter/Standard/V 2/R 3/Length 128/P -4/O ${secret('a')}/U ${secret('b')}>>` : ''}>>\nstartxref\n${at}\n%%EOF\n`));
  return Buffer.concat(parts);
}

module.exports = { pdf, layout, wrap, wide };
