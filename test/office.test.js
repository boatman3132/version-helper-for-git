'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { git, project } = require('./helpers');
const { zip, docx, table, xlsx } = require('./office-files');
const { compareNow } = require('../src/core/office').internals;

const word = (a, b) => compareNow('a.docx', a && docx(...[a].flat(0).length && Array.isArray(a[0]) ? a : [a]), b && docx(...(Array.isArray(b[0]) ? b : [b])));
/** 改過的段落，改過的字用【】標出來 */
const lines = (d) => d.lines.filter((l) => l.t !== '@').map((l) => l.t + (l.marks ? l.marks.map(([s, on]) => (on ? `【${s}】` : s)).join('') : l.text));
const excel = (a, b, opt) => compareNow('a.xlsx', a && xlsx(a, opt), b && xlsx(b, opt)).sheets;
/** 每一列寫成「列號: 內容…」，改過的格子寫成「舊→新」 */
const grid = (s) => s.rows.map((r) => `${r.t}${r.n}${r.from ? `(${r.from})` : ''}: ${r.cells.map((c) => (!c ? '' : c.was === undefined ? (c.t ?? '') + c.v : `${c.t === '~' ? '~' : ''}${c.was}→${c.v}`)).join('|')}`);
const run = (t) => `<w:r><w:t xml:space="preserve">${t}</w:t></w:r>`;
const p = (...x) => `<w:p>${x.join('')}</w:p>`;

describe('Word 改了哪裡', () => {
  it('標出改過的字；新增、刪除的段落；前後各留一段', () => {
    const a = ['開頭', '不變一', '費用：每人 5,000 元，含住宿和車票。', '不變二', '要刪掉的一段話', '結尾'];
    const b = ['開頭', '不變一', '費用：每人 5,800 元，含住宿、車票和保險。', '不變二', '結尾', '報名到九月十五日為止'];
    assert.deepEqual(lines(word(a, b)), [' 不變一', '-費用：每人 【5,000】 元，含住宿【和】車票。', '+費用：每人 【5,800】 元，含住宿【、】車票【和保險】。', ' 不變二', '-要刪掉的一段話', ' 結尾', '+報名到九月十五日為止']);
    assert.deepEqual(word(a, a).lines, []);
    assert.deepEqual(lines(word(null, ['一', '二'])), ['+一', '+二']);
    assert.deepEqual(lines(word(['一'], null)), ['-一']);
  });
  it('表格一列算一段，表格裡面還有表格也可以', () => {
    const t = (x, y) => [table([['組別', '負責人'], ['活動組', x]]), `<w:tbl><w:tr><w:tc>${table([['內層', y]])}${p()}</w:tc><w:tc>${p(run('外層'))}</w:tc></w:tr></w:tbl>`];
    assert.deepEqual(lines(word(t('小明', '甲方代表'), t('小美', '乙方代表'))), [' 組別 ｜ 負責人', '-活動組 ｜ 小【明】', '+活動組 ｜ 小【美】', '-內層 ｜ 【甲】方代表 ｜ 外層', '+內層 ｜ 【乙】方代表 ｜ 外層']);
  });
  it('同一句話被 Word 拆成很多段、格式改變、重新存檔，都不算修改', () => {
    const a = [p(run('集合時間是早上七點'))];
    const b = [`<w:p w:rsidR="00A1"><w:pPr><w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs></w:pPr><w:proofErr w:type="spellStart"/><w:r><w:rPr><w:b/></w:rPr><w:t>集合</w:t></w:r>${run('時間是')}<w:hyperlink>${run('早上七點')}</w:hyperlink></w:p>`];
    assert.deepEqual(word(a, b).lines, []);
  });
  it('頁首、註腳、註解分開列出；自動頁碼不算修改', () => {
    const page = (n) => [p('<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE \\* MERGEFORMAT </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>', run(n), '<w:r><w:fldChar w:fldCharType="end"/></w:r>', run(' 頁')), p(`<w:fldSimple w:instr=" NUMPAGES ">${run(n)}</w:fldSimple>`)];
    const d = word([['內容'], { header: ['第一學期'], footer: page('2'), footnotes: ['來源：甲'], comments: ['請確認'] }], [['內容'], { header: ['第二學期'], footer: page('7'), footnotes: ['來源：甲'], comments: ['請確認', '已經確認過了'] }]);
    assert.deepEqual(lines(d), ['#頁首和頁尾', '-第【一】學期', '+第【二】學期', ' ［頁碼］ 頁', '#註解', ' 請確認', '+已經確認過了']);
  });
  it('目錄的頁碼跟著變，只說有幾個', () => {
    const code = (type, instr) => `<w:r><w:fldChar w:fldCharType="${type}"/></w:r>${instr ? `<w:r><w:instrText xml:space="preserve"> ${instr} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>` : ''}`;
    const entry = (name, no) => [run(name), '<w:r><w:tab/></w:r>', code('begin', `PAGEREF _Toc${name.length} \\h`), run(no), code('end')];
    const doc = (list) => [...list.map(([name, no], i) => p(i ? '' : code('begin', 'TOC \\o "1-3" \\h'), ...entry(name, no), i === list.length - 1 ? code('end') : '')), p(run('內文'), ...entry('見', '3'))];
    const d = word(doc([['活動目的', '1'], ['費用', '2']]), doc([['活動目的', '2'], ['費用', '13']]));
    assert.deepEqual([d.lines, d.follow], [[], { pages: 2, refs: 0 }]);
    const more = word(doc([['活動目的', '1'], ['每人的費用', '2']]), doc([['活動目的', '2'], ['每人的費用和保險', '3']]));
    assert.deepEqual([lines(more).filter((l) => l[0] !== ' '), more.follow.pages], [['-每人的費用【\t2】', '+每人的費用【和保險\t3】'], 1]);
    // 目錄以外的頁碼是內文的一部分
    assert.equal(word([p(...entry('見', '3'))], [p(...entry('見', '4'))]).lines.length > 0, true);
  });
  it('追蹤修訂只看最後的樣子；文字方塊不會重複；換行、定位點、核取方塊', () => {
    const tracked = p(run('早上'), `<w:del w:id="1"><w:r><w:delText>七點</w:delText></w:r></w:del><w:ins w:id="2">${run('六點半')}</w:ins>`, run('集合'));
    const box = p(`<w:r><mc:AlternateContent><mc:Choice><w:drawing><w:txbxContent>${p(run('方塊裡的字'))}</w:txbxContent></w:drawing></mc:Choice><mc:Fallback><w:pict><w:txbxContent>${p(run('方塊裡的字'))}</w:txbxContent></w:pict></mc:Fallback></mc:AlternateContent></w:r>`, run('方塊旁邊'));
    assert.deepEqual(lines(word(null, [tracked, box, p(run('姓名'), '<w:r><w:tab/><w:t>小華</w:t><w:br/></w:r>', run('&#x5EA7;號 &lt;1&gt;')), p('<w:r><w:sym w:font="Wingdings" w:char="F0FE"/></w:r>', run('同意'))])), ['+早上六點半集合', '+方塊裡的字', '+方塊旁邊', '+姓名\t小華\n座號 <1>', '+☑同意']);
  });
  it('換掉的圖片看得出來', () => {
    const doc = (data) => [[p('<w:r><w:drawing><a:blip r:embed="rId1"/></w:drawing></w:r>', run('活動照片'))], { images: { 'a.png': data } }];
    assert.deepEqual(word(doc('x'), doc('x')).lines, []);
    assert.deepEqual(lines(word(doc('x'), doc('y'))), ['-【［圖片］】活動照片', '+【［圖片］】活動照片']);
  });
  it('長文件標出大約第幾頁', () => {
    const doc = (s) => Array.from({ length: 30 }, (_, i) => p(i && i % 10 === 0 ? '<w:r><w:lastRenderedPageBreak/></w:r>' : '', run(i === 25 ? s : `第 ${i} 段的內容`)));
    assert.deepEqual(word(doc('舊的那一段文字'), doc('新的那一段文字')).lines[0], { t: '@', page: 3 });
  });
});

describe('Excel 改了哪裡', () => {
  const row = (r, name, price, n) => [name, price, n, { f: `B${r}*C${r}`, v: price * n }];
  const head = ['項目', '單價', '人數', '小計'];
  const total = (r, v) => ['合計', null, null, { f: `SUM(D2:D${r})`, v }];
  it('改過的格子、從什麼改成什麼；公式的結果跟著變，不算修改', () => {
    const [a, b] = [[head, row(2, '住宿', 1800, 40), row(3, '車票', 1600, 40), total(3, 136000)], [head, row(2, '住宿', 2200, 40), row(3, '車票', 1600, 40), total(3, 152000)]];
    for (const inline of [false, true]) {
      const [s] = excel({ 費用: a, 名單: [['小華']] }, { 費用: b, 名單: [['小華']] }, { inline });
      assert.deepEqual([s.name, s.count.cells, s.count.results], ['費用', 1, 1]);
      assert.deepEqual(grid(s), [' 1: 項目|單價|人數|小計', ' 2: 住宿|1800→2200|40|~72000→88000', ' 4: 合計|||~136000→152000']);
    }
    assert.deepEqual(excel({ 費用: a }, { 費用: a }), []);
  });
  it('插入或刪除一列，後面移動的列和自動改寫的公式都不算修改', () => {
    const [a, b] = [[head, row(2, '住宿', 1800, 40), row(3, '車票', 1600, 40), total(3, 136000)], [head, row(2, '住宿', 1800, 40), row(3, '保險', 200, 40), row(4, '車票', 1600, 40), total(4, 144000)]];
    const [more] = excel({ 費用: a }, { 費用: b });
    assert.deepEqual([more.count.added, more.count.cells, more.count.deleted], [1, 0, 0]);
    assert.deepEqual(grid(more), [' 1: 項目|單價|人數|小計', '+3: 保險|200|40|8000', ' 5: 合計|||~136000→144000']);
    const [less] = excel({ 費用: b }, { 費用: a });
    assert.deepEqual([less.count.added, less.count.cells, less.count.deleted], [0, 0, 1]);
    assert.deepEqual(grid(less)[1], '-3: 保險|200|40|8000');
  });
  it('插入一欄；其他工作表用到的整欄範圍也會跟著移動', () => {
    const look = (cols) => [['查詢'], [{ f: `VLOOKUP(A1,'明細 表'!A:${cols},2,0)+SUM('明細 表'!$${cols}$2:$${cols}$3)`, v: 5 }]];
    const s = excel({ '明細 表': [['品名', '數量'], ['筆', 3], ['紙', 5]], 查詢: look('B') }, { '明細 表': [['品名', '顏色', '數量'], ['筆', '紅', 3], ['紙', '白', 5]], 查詢: look('C') });
    assert.deepEqual(s.map((x) => [x.name, x.count.colsAdded, x.count.cells]), [['明細 表', 1, 0]]);
    assert.deepEqual(s[0].cols, [{ name: 'A', t: ' ' }, { name: 'B', t: '+' }, { name: 'C', t: ' ' }]);
    assert.deepEqual(grid(s[0]), [' 1: 品名|+顏色|數量', ' 2: 筆|+紅|3', ' 3: 紙|+白|5']);
  });
  it('重新排序：認得是同一列，只標出真的改過的格子', () => {
    const list = (...r) => ({ 成績: [['姓名', '國文', '數學'], ...r] });
    const [s] = excel(list(['小華', 80, 90], ['小明', 70, 65], ['小美', 95, 88], ['小強', 60, 72]), list(['小美', 95, 88], ['小明', 70, 99], ['小華', 80, 90], ['小強', 60, 72]));
    assert.deepEqual([s.count.cells, s.count.added, s.count.deleted], [1, 0, 0]);
    assert.ok(grid(s).some((r) => r.includes('小明|70|65→99')), grid(s).join('\n'));
    assert.ok(s.count.moved > 0);
  });
  it('公式：改過、被數字蓋掉、往下拉、一次填滿一個範圍', () => {
    const [s] = excel({ 表: [[1, { f: 'A1*2', v: 2 }, { f: 'A1*3', v: 3 }]] }, { 表: [[1, { f: 'A1*20', v: 20 }, 3]] });
    assert.deepEqual(s.rows[0].cells.slice(1).map(({ was, v, f }) => [was, v, f]), [['2', '20', ['A1*2', 'A1*20']], ['3', '3', ['A1*3', undefined]]]);
    // 往下拉的公式只存在第一格，和每一格各自寫出來是一樣的
    const drag = (first, rest) => ({ 表: [[1, first], [2, rest], [3, rest]] });
    const [a, b] = [drag({ f: 'A1*$A$1', v: 1 }, null), drag({ xml: '<c r="@"><f t="shared" ref="B1:B3" si="0">A1*$A$1</f><v>1</v></c>' }, { xml: '<c r="@"><f t="shared" si="0"/><v>9</v></c>' })];
    a.表[1][1] = { f: 'A2*$A$1', v: 9 }; a.表[2][1] = { f: 'A3*$A$1', v: 9 };
    assert.deepEqual(excel(a, b), []);
    const fill = (v) => ({ 表: [[v, { xml: `<c r="@"><f t="array" ref="B1:B2">_xlfn._xlws.SORT(A1:A2)</f><v>${v}</v></c>` }], [1, { xml: `<c r="@"><v>${v}</v></c>` }]] });
    assert.deepEqual(excel(fill(5), fill(6)).map((x) => x.count.cells), [1]);
  });
  it('日期、民國年、百分比、千分位照 Excel 的樣子顯示', () => {
    const [s] = excel(null, { 表: [[{ v: 45550, as: 'yyyy/m/d' }, { v: 45550.5, as: 'yyyy/m/d' }, { v: 45550, as: '[$-404]e/m/d' }, { v: 0.3541666667, as: 'h:mm' }, { v: 0.125, as: '0%' }, { v: 1234567, as: '#,##0' }, 0.1 + 0.2, true]] });
    assert.deepEqual(grid(s), ['+1: 2024/9/15|2024/9/15 12:00|113/9/15|08:30|12.5%|1,234,567|0.3|TRUE']);
  });
  it('工作表新增、刪除、改名', () => {
    const s = excel({ 費用: [['住宿', 5]], 舊的: [['一']] }, { 開支: [['住宿', 5], [{ f: '開支!B1*2', v: 10 }]], 新的: [['二']] }, { ids: { 費用: 1, 開支: 1, 舊的: 2, 新的: 3 } });
    assert.deepEqual(s.map((x) => [x.t, x.name, x.was, grid(x).length]), [[' ', '開支', '費用', 1], ['+', '新的', undefined, 1], ['-', '舊的', undefined, 1]]);
  });
  it('很多欄、很多列：只列出有改到的，其餘說明有多少', () => {
    const wide = (x) => ({ 表: Array.from({ length: 40 }, (_, r) => [`第 ${r} 人`, ...Array.from({ length: 30 }, (_, c) => (r === 20 && c === 25 ? x : r * c))]) });
    const [s] = excel(wide(1), wide(2));
    assert.deepEqual([s.cols.map((c) => c.name), s.hidden, grid(s)], [['A', 'AA'], 29, [' 21: 第 20 人|1→2']]);
    const [all] = excel(null, { 表: Array.from({ length: 1000 }, (_, i) => [i]) });
    assert.deepEqual([all.rows.length, all.more], [300, 700]);
  });
});

describe('Word、Excel 和版本', () => {
  let x;
  before(async () => { x = await project(); await git.initRepo(x.dir); });
  after(() => x.done());
  const diff = (o) => git.getDiff(x.dir, o);
  it('還沒儲存的修改、以前的版本、新增和刪除的檔案都看得到，而且不會動到檔案', async () => {
    const [a, b] = [docx(['第一版的內容']), docx(['第二版的內容'])];
    await x.write('報告.docx', a); await x.write('帳.xlsx', xlsx({ 表: [['甲', 1]] }));
    assert.deepEqual(lines(await diff({ path: '報告.docx' })), ['+第一版的內容']);
    const { sha } = await x.save('一');
    await x.write('報告.docx', b); await x.write('帳.xlsx', xlsx({ 表: [['甲', 2]] }));
    const d = await diff({ path: '報告.docx' });
    assert.deepEqual([d.kind, d.before, d.after, lines(d)], ['doc', a.length, b.length, ['-第【一】版的內容', '+第【二】版的內容']]);
    assert.deepEqual(grid((await diff({ path: '帳.xlsx', side: 'unstaged' })).sheets[0]), [' 1: 甲|1→2']);
    const two = await x.save('二'); await x.trash(`${x.dir}/報告.docx`);
    assert.deepEqual(lines(await diff({ path: '報告.docx' })), ['-第二版的內容']);
    assert.deepEqual(lines(await diff({ path: '報告.docx', sha })), ['+第一版的內容']);
    assert.deepEqual(grid((await diff({ path: '帳.xlsx', sha: two.sha })).sheets[0]), [' 1: 甲|1→2']);
    assert.deepEqual(await git.readOldFile(x.dir, { path: '報告.docx', sha: two.sha }), b);
  });
  it('看不到內容的檔案會說明原因，不是 Office 檔案就照原本的方式', async () => {
    const cfb = Buffer.from('d0cf11e0a1b11ae1', 'hex');
    const why = async (name, data) => { await x.write(name, data); const { kind, why: w } = await diff({ path: name }); return [kind, w]; };
    assert.deepEqual(await why('舊.doc', cfb), ['binary', 'old']);
    assert.deepEqual(await why('舊.xls', Buffer.concat([cfb, Buffer.alloc(99)])), ['binary', 'old']);
    assert.deepEqual(await why('密碼.xlsx', Buffer.concat([cfb, Buffer.from('EncryptedPackage', 'utf16le')])), ['binary', 'locked']);
    assert.deepEqual(await why('壞掉.docx', Buffer.from([0, 1, 2])), ['binary', undefined]);
    assert.deepEqual(await why('一半.docx', docx(['內容']).subarray(0, 300)), ['binary', undefined]);
    assert.deepEqual(await why('其他.docx', zip({ 'a.txt': 'x' })), ['binary', undefined]);
    assert.deepEqual(await why('網頁.xls', '<table><tr><td>1</td></tr></table>'), ['text', undefined]);
    assert.deepEqual(await why('很大.docx', Buffer.alloc(16e6)), ['binary', 'large']);
    assert.deepEqual(await why('炸彈.xlsx', zip({ '_rels/.rels': '<Relationships><Relationship Id="a" Type="x/officeDocument" Target="b.xml"/></Relationships>', 'b.xml': Buffer.alloc(210e6, 32) })), ['binary', 'large']);
    assert.deepEqual(await why('空的.docx', ''), ['doc', undefined]); // 從右鍵選單新增的檔案，第一次存檔之前是空的
    await x.save('存'); await x.write('空的.docx', docx(['開始寫了']));
    assert.deepEqual(lines(await diff({ path: '空的.docx' })), ['+開始寫了']);
  });
});
