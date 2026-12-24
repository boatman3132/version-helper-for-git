'use strict';
/** 測試用：直接產生 Word 和 Excel 檔，不需要安裝 Office */
const { crc32, deflateRawSync } = require('node:zlib');

/** { 檔名: 內容 } → 壓縮檔 */
function zip(files) {
  const [body, list] = [[], []];
  let at = 0;
  for (const [name, content] of Object.entries(files)) {
    const [path, raw] = [Buffer.from(name), Buffer.from(content)];
    const data = deflateRawSync(raw);
    const info = Buffer.alloc(26); // 兩個地方共用的欄位
    info.writeUInt16LE(20, 0); info.writeUInt16LE(0x800, 2); info.writeUInt16LE(8, 4); info.writeUInt32LE(0x5a21, 6);
    info.writeUInt32LE(crc32(raw), 10); info.writeUInt32LE(data.length, 14); info.writeUInt32LE(raw.length, 18); info.writeUInt16LE(path.length, 22);
    body.push(Buffer.from('PK\x03\x04'), info, path, data);
    const where = Buffer.alloc(14); where.writeUInt32LE(at, 10);
    list.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00'), info, where.subarray(0, 14), path]));
    at += 30 + path.length + data.length;
  }
  const end = Buffer.alloc(22); end.write('PK\x05\x06');
  const names = Buffer.concat(list);
  end.writeUInt16LE(list.length, 8); end.writeUInt16LE(list.length, 10); end.writeUInt32LE(names.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...body, names, end]);
}

const xml = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const rels = (list) => `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${type}" Target="${target}"/>`).join('')}</Relationships>`;
const types = (list) => `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${list.map(([part, type]) => `<Override PartName="/${part}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`).join('')}</Types>`;

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"';
/** 一段文字；以 < 開頭的直接當成 XML */
const para = (s) => (s[0] === '<' ? s : `<w:p><w:r><w:t xml:space="preserve">${xml(s)}</w:t></w:r></w:p>`);
const table = (rows) => `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/></w:tblPr><w:tblGrid>${rows[0].map(() => '<w:gridCol w:w="2000"/>').join('')}</w:tblGrid>${rows.map((r) => `<w:tr>${r.map((c) => `<w:tc>${para(c)}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;
/** extra：{ header: [段落], footnotes: […], comments: […], images: { rId: 內容 } } */
function docx(paragraphs, { images = {}, ...extra } = {}) {
  const parts = Object.entries(extra).map(([type, list]) => [type, `${type}1.xml`, `${HEAD}<w:${{ header: 'hdr', footer: 'ftr' }[type] ?? type} ${W}>${list.map(para).join('')}</w:${{ header: 'hdr', footer: 'ftr' }[type] ?? type}>`]);
  const pictures = Object.entries(images);
  return zip({
    '[Content_Types].xml': types([['word/document.xml', 'wordprocessingml.document.main'], ...parts.map(([type, file]) => [`word/${file}`, `wordprocessingml.${type}`])]),
    '_rels/.rels': rels([['officeDocument', 'word/document.xml']]),
    'word/_rels/document.xml.rels': rels([...pictures.map(([name]) => ['image', `media/${name}`]), ...parts.map(([type, file]) => [type, file])]),
    'word/document.xml': `${HEAD}<w:document ${W}><w:body>${paragraphs.map(para).join('')}<w:sectPr/></w:body></w:document>`,
    ...Object.fromEntries(parts.map(([, file, content]) => [`word/${file}`, content])),
    ...Object.fromEntries(pictures.map(([name, content]) => [`word/media/${name}`, content])),
  });
}

const letters = (n) => (n > 26 ? letters(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + ((n - 1) % 26));
const FORMATS = ['General', 'yyyy/m/d', '#,##0', '0%', '[$-404]e/m/d', 'h:mm'];
/**
 * sheets：{ 工作表名稱: [[一列的內容], …] }。每一格可以是文字、數字、null（空白）、{ f: 公式, v: 結果 }、{ v, as: 格式 } 或 { xml: 直接寫 }
 * inline：文字直接寫在格子裡（有些程式會這樣存），而不是集中存放
 */
function xlsx(sheets, { inline = false, ids = {} } = {}) {
  const shared = [];
  const cell = (c, r, col) => {
    if (c == null) return '';
    const at = `${letters(col + 1)}${r + 1}`;
    if (c.xml) return c.xml.replaceAll('@', at);
    const v = typeof c === 'object' ? c.v : c;
    const style = c.as ? ` s="${FORMATS.indexOf(c.as)}"` : '';
    if (c.f) return `<c r="${at}"${style}${typeof v === 'string' ? ' t="str"' : ''}><f>${xml(c.f)}</f>${v == null ? '' : `<v>${xml(v)}</v>`}</c>`;
    if (typeof v === 'boolean') return `<c r="${at}" t="b"><v>${Number(v)}</v></c>`;
    if (typeof v === 'number') return `<c r="${at}"${style}><v>${v}</v></c>`;
    if (inline) return `<c r="${at}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
    if (!shared.includes(v)) shared.push(v);
    return `<c r="${at}" t="s"><v>${shared.indexOf(v)}</v></c>`;
  };
  const names = Object.keys(sheets);
  const data = names.map((n) => `${HEAD}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheets[n].map((row, r) => (row?.some((c) => c != null) ? `<row r="${r + 1}">${row.map((c, i) => cell(c, r, i)).join('')}</row>` : '')).join('')}</sheetData></worksheet>`);
  const M = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  return zip({
    '[Content_Types].xml': types([['xl/workbook.xml', 'spreadsheetml.sheet.main'], ['xl/styles.xml', 'spreadsheetml.styles'], ['xl/sharedStrings.xml', 'spreadsheetml.sharedStrings'], ...names.map((_, i) => [`xl/worksheets/sheet${i + 1}.xml`, 'spreadsheetml.worksheet'])]),
    '_rels/.rels': rels([['officeDocument', 'xl/workbook.xml']]),
    'xl/_rels/workbook.xml.rels': rels([...names.map((_, i) => ['worksheet', `worksheets/sheet${i + 1}.xml`]), ['styles', 'styles.xml'], ['sharedStrings', 'sharedStrings.xml']]),
    'xl/workbook.xml': `${HEAD}<workbook ${M} xmlns:r="${REL}"><sheets>${names.map((n, i) => `<sheet name="${xml(n)}" sheetId="${ids[n] ?? i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/styles.xml': `${HEAD}<styleSheet ${M}><numFmts count="${FORMATS.length - 1}">${FORMATS.slice(1).map((f, i) => `<numFmt numFmtId="${176 + i}" formatCode="${xml(f)}"/>`).join('')}</numFmts><fonts count="1"><font/></fonts><fills count="1"><fill><patternFill patternType="none"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="${FORMATS.length}">${FORMATS.map((_, i) => `<xf numFmtId="${i ? 175 + i : 0}" fontId="0" fillId="0" borderId="0" xfId="0"/>`).join('')}</cellXfs></styleSheet>`,
    'xl/sharedStrings.xml': `${HEAD}<sst ${M}>${shared.map((s) => `<si><t xml:space="preserve">${xml(s)}</t></si>`).join('')}</sst>`,
    ...Object.fromEntries(data.map((d, i) => [`xl/worksheets/sheet${i + 1}.xml`, d])),
  });
}

module.exports = { zip, docx, table, xlsx };
