'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { git, project } = require('./helpers');
const { pdf, layout, wrap, wide } = require('./pdf-files');
const { compare, createReader } = require('../src/core/office');
const { compareNow } = require('../src/core/office').internals;
const { createFinder } = require('../src/core/search');

const diff = (a, b) => compareNow('a.pdf', a, b);
/** 改過的段落，改過的字用【】標出來，@ 是第幾頁 */
const lines = (d) => d.lines.filter((l) => l.t !== '@' || l.page).map((l) => (l.t === '@' ? `@${l.page}` : l.t + (l.marks ? l.marks.map(([s, on]) => (on ? `【${s}】` : s)).join('') : l.text)));
const changed = (d) => lines(d).filter((l) => '+-#'.includes(l[0]));
const rule = (n) => `第 ${n} 條　學生參加校外教學活動時（含 2026 年度的 field trip 行程），應穿著整齊服裝並攜帶學生證；聽從帶隊老師的指示行動，不得擅自脫隊。`;
const rules = (n, from = 1) => Array.from({ length: n }, (_, i) => rule(i + from));
/** 接在一起的一行。放在 [] 裡的字縮小又往上移：[文字, 往上移多少] */
const row = (y, ...parts) => { let x = 72; return parts.map((p) => { const [text, up] = [p].flat(); const size = up ? 6 : 12; x += wide(text) * size; return [x - wide(text) * size, y - (up ?? 0), size, text]; }); };

describe('PDF 改了哪裡', () => {
  it('標出改過的字、新增和刪除的段落，以及在第幾頁', async () => {
    const [a, b] = [['旅遊企劃書', ...rules(12), '費用：每人 5,000 元，含住宿和車票。', ...rules(6, 20), '備註：雨天改到體育館。', '結尾']]
      .flatMap((x) => [x, ['旅遊企劃書', '新增：報名到九月十五日為止。', ...rules(12), '費用：每人 5,800 元，含住宿、車票和保險。', ...rules(6, 20), '結尾']]);
    const d = await diff(pdf(layout(a, { rows: 18 })), pdf(layout(b, { rows: 18 })));
    assert.deepEqual(lines(d).map((l) => (l.length > 40 ? `${l.slice(0, 6)}…` : l)), ['@1', ' 旅遊企劃書', '+新增：報名到九月十五日為止。', ' 第 1 條…', '@2', ' 第 12 …', '-費用：每人 【5,000】 元，含住宿【和】車票。', '+費用：每人 【5,800】 元，含住宿【、】車票【和保險】。', ' 第 20 …', '@3', ' 第 25 …', '-備註：雨天改到體育館。', ' 結尾']);
    assert.deepEqual([d.pdf, d.pages], [true, [3, 3]]);
  });
  it('換行、換頁、字的大小、頁首都不同，但文字一樣，不算修改', async () => {
    const text = ['旅遊企劃書', ...rules(20), 'The well-being of every student is our first priority, and teachers must keep the emergency contacts available at all times during the trip.'];
    const [a, b] = [pdf(layout(text)), pdf(layout(text, { width: 25, size: 14, rows: 24 }))];
    assert.deepEqual((await diff(a, b)).lines, []);
    assert.deepEqual((await diff(b, a)).lines, []);
  });
  it('頁首、頁尾和頁碼分開比較，不會夾在內文裡；總頁數變了也不算修改', async () => {
    const [header, footer] = ['第一學期', (n, all) => `第 ${n} 頁，共 ${all} 頁`];
    const d = await diff(pdf(layout(rules(12), { header, footer })), pdf(layout([...rules(12), ...rules(12, 13)], { header: '第二學期', footer })));
    assert.deepEqual(changed(d).filter((l) => !l.startsWith('+第 ')), ['#頁首和頁尾', '-第【一】學期', '+第【二】學期']);
    assert.equal(changed(d).filter((l) => l.startsWith('+第 ')).length, 12);
    assert.deepEqual(d.pages, [1, 2]);
    // 原本只有一頁，看不出哪些是頁首和頁碼
    assert.deepEqual(changed(await diff(pdf(layout(rules(3), { header, footer })), pdf(layout([...rules(3), '多一段', ...rules(20, 4)], { header, footer })))).filter((l) => l.length < 20), ['+多一段']);
    // 兩份都只有一頁時，看檔案裡有沒有註明（Word 輸出的 PDF 會註明）
    const one = (term, tag) => pdf([[[260, 100, 12, term, tag], [72, 130, 12, '內文第一段']]]);
    assert.deepEqual(changed(await diff(one('第一學期', 'Artifact'), one('第二學期', 'Artifact'))), ['#頁首和頁尾', '-第【一】學期', '+第【二】學期']);
    assert.deepEqual(changed(await diff(one('第一學期'), one('第二學期'))), ['-第【一】學期', '+第【二】學期']);
  });
  it('註腳重新編號不算修改', async () => {
    const note = (n) => ({ text: `第 ${n} 項費用另外通知。`, note: `以第 ${n} 組公布的為準。` });
    for (const mark of [undefined, [0.5, 0.5]]) {
      const d = await diff(pdf(layout([...rules(5), note(1), ...rules(10, 6), note(2)], { mark })), pdf(layout([...rules(5), note(1), { text: '保險也要另外加買。', note: '由總務股長統一辦理。' }, ...rules(10, 6), note(2)], { mark })));
      assert.deepEqual(changed(d), ['+保險也要另外加買。', '#註腳', '+由總務股長統一辦理。'], String(mark));
    }
    // 平方的 2 也是縮小又往上，但不是註腳的編號
    const make = (more) => pdf([[...row(100, '經費由學校補助', ['1', 6], '。'), ...row(130, '每一組觀察 25 m', ['2', 6], ' 的範圍，並完成記錄', ...(more ? [['2', 6]] : []), '。'),
      ...[['1', '依照會議的決議辦理。'], ...(more ? [['2', '記錄表請看附件。']] : [])].flatMap(([n, text], i) => [[72, 755.5 + i * 14, 4.5, n], [78, 760 + i * 14, 9, text]])]]);
    assert.deepEqual(changed(await diff(make(false), make(true))), ['#註腳', '+記錄表請看附件。']);
  });
  it('目錄一行算一段；符號字型的項目符號和核取方塊', async () => {
    const entry = (name, no) => `${name}${'.'.repeat(70 - wide(name) * 2)} ${no}`;
    const toc = (no) => pdf(layout(['目錄', entry('壹、活動目的', 1), entry('貳、費用', no), entry('附錄', 5), ...rules(3)]));
    assert.deepEqual(changed(await diff(toc(1), toc(2))), ['-貳、費用……【1】', '+貳、費用……【2】']);
    const sign = (y, c, text) => [[72, y, 12, c, 'P', 'F2'], [96, y, 12, text]];
    const list = (more, box) => pdf([[...sign(100, 'l', '健保卡'), ...(more ? sign(120, 'l', '環保餐具') : []), ...sign(140, 'l', '雨具'), ...sign(160, box, '同意參加'), ...row(180, 'n 是學生人數')]], { map: true });
    assert.deepEqual(lines(await diff(list(false, '¨'), list(true, 'þ'))), [' ● 健保卡', '+● 環保餐具', ' ● 雨具', '-【☐】 同意參加', '+【☑】 同意參加', ' n 是學生人數']);
  });
  it('目錄的頁碼跟著變，只說有幾個；標題改了、不像頁碼的照樣列出來', async () => {
    const make = (list, more = []) => pdf(layout(['目錄', ...list.map(([name, no]) => `${name}${'.'.repeat(70 - wide(name) * 2)} ${no}`), '內文從這裡開始', ...more, ...rules(60)], { rows: 12 }));
    const old = [['壹、活動目的', 1], ['貳、小結', 2], ['參、費用', 4], ['肆、小結', 4], ['附錄', 9]];
    const next = old.map(([name, no]) => [name, no + 1]);
    const d = await diff(make(old), make(next));
    assert.deepEqual([d.lines, d.follow], [[], { pages: 5, refs: 0 }]);
    // 真正的修改照樣列出來
    const more = await diff(make(old), make([...next.slice(0, 2), ['參、費用和保險', 5], ...next.slice(3), ['索引', 11]], ['新增的一段。']));
    assert.deepEqual([changed(more), more.follow.pages], [['-參、費用……【4】', '+參、費用【和保險】……【5】', '+索引……11', '+新增的一段。'], 4]);
    // 價目表也有虛線，但數字不是頁碼
    const price = (n) => make([['紅茶', 30], ['綠茶', n], ['咖啡', 60]]);
    assert.deepEqual(changed(await diff(price(35), price(40))), ['-綠茶……【35】', '+綠茶……【40】']);
    const mixed = (n) => make([['紅茶', 5], ['綠茶', n], ['咖啡', 4]]);
    assert.deepEqual(changed(await diff(mixed(2), mixed(3))), ['-綠茶……【2】', '+綠茶……【3】']);
  });
  it('參考資料的編號跟著變，只說影響幾段；改成引用另一筆，還是修改', async () => {
    const book = (n, name) => `[${n}] ${name}，校外教學安全管理手冊，臺北市，教育出版社。`;
    const make = (cites, books) => pdf(layout(['參考文獻的寫法', ...cites.map((c, i) => `第 ${i + 1} 項規定的說明請參考 ${c}，並依照學校的公告辦理。`), ...books.map((b, i) => book(i + 1, b))]));
    const old = make(['[1]', '[2, 3]', '[2-4]', '[3]'], ['王一', '李二', '張三', '陳四']);
    const d = await diff(old, make(['[1]', '[3, 4]', '[3-5]', '[4]'], ['王一', '林新', '李二', '張三', '陳四']));
    assert.deepEqual([changed(d), d.follow], [[`+${book(2, '林新')}`], { pages: 0, refs: 6 }]);
    const wrong = await diff(old, make(['[1]', '[3, 4]', '[3-5]', '[5]'], ['王一', '林新', '李二', '張三', '陳四']));
    assert.deepEqual([changed(wrong).slice(0, 2), wrong.follow.refs], [['3', '5'].map((n, i) => `${'-+'[i]}第 4 項規定的說明請參考 [【${n}】]，並依照學校的公告辦理。`), 5]);
    // 清單沒有變，只改了引用的編號
    const same = ['王一', '李二', '張三'];
    const only = await diff(make(['[1]'], same), make(['[2]'], same));
    assert.deepEqual([changed(only).length, only.follow.refs], [2, 0]);
  });
  it('同一份文件裡有整頁寬的文字，也有分成兩欄的文字', async () => {
    const make = (who) => {
      const text = Array.from({ length: 8 }, (_, i) => `第 ${i + 1} 點：活動期間請聽從${i === 2 ? who : '帶隊老師'}的指示，不要單獨行動；身體不舒服時，請立刻說出來。`);
      const flow = text.flatMap((t) => wrap(t, 17));
      const half = Math.ceil(flow.length / 2);
      return pdf([...layout(rules(12)), flow.map((l, i) => [i < half ? 72 : 312, 100 + (i % half) * 20, 12, l])]);
    };
    assert.deepEqual(changed(await diff(make('帶隊老師'), make('護理師'))), ['帶隊老', '護理'].map((w, i) => `${'-+'[i]}第 3 點：活動期間請聽從【${w}】師的指示，不要單獨行動；身體不舒服時，請立刻說出來。`));
  });
  it('有一頁的邊界不同，頁首還是頁首', async () => {
    const make = (header) => pdf([40, 40, 52].map((y, i) => [[260, y, 9, header], [72, 130, 12, `第 ${i + 1} 部分的說明`]]));
    assert.deepEqual(changed(await diff(make('第一學期'), make('第二學期'))), ['#頁首和頁尾', '-第【一】學期', '+第【二】學期']);
  });
  it('注音不會把句子拆開，另外比較', async () => {
    const make = (place, tone) => pdf([[[72, 100, 12, `歡迎${place}花`], [117, 89, 6, 'ㄏㄨㄚ'], [132, 100, 12, '蓮'], [129, 89, 6, 'ㄌㄧㄢ'], [147, 86, 6, tone], [144, 100, 12, '，請小心。']]]);
    assert.deepEqual(changed(await diff(make('來到', 'ˊ'), make('光臨', 'ˋ'))), ['-歡迎【來到】花蓮，請小心。', '+歡迎【光臨】花蓮，請小心。', '#注音', '-ㄏㄨㄚ ㄌㄧㄢ 【ˊ】', '+ㄏㄨㄚ ㄌㄧㄢ 【ˋ】']);
  });
  it('表格一列算一段；換頁時重複的標題列只算一次', async () => {
    const heading = ['座號', '姓名', '電話'];
    const list = (n) => [heading, ...Array.from({ length: n }, (_, i) => [String(i + 1), `學生${i + 1}`, `0912-000-${100 + i}`])];
    const more = list(50); more[20] = ['20', '轉學生', '0912-000-119'];
    assert.deepEqual(changed(await diff(pdf(layout(list(40), { heading })), pdf(layout(more, { heading })))), ['-20　　學生【20】　　0912-000-119', '+20　　【轉】學生　　0912-000-119', ...more.slice(41).map((r) => `+${r.join('　　')}`)]);
  });
  it('很寬的工作表分成左右好幾頁，每頁重複前面的欄；內容剛好相同的列不是標題', async () => {
    const make = (people) => { // 一頁 9 列，先印完左半邊再印右半邊
      const parts = Array.from({ length: Math.ceil(people.length / 9) }, (_, i) => [['座號', '姓名', '國文', '英文', '總分', '評語'], ...people.slice(i * 9, i * 9 + 9)]);
      const put = (list, from, to) => list.flatMap((r, i) => r.slice(from, to).map((v, k) => [72 + (from + k) * 80, 60 + i * 18, 12, v]));
      return pdf([...parts.map((list) => put(list, 0, 4)), ...parts.map((list) => [...put(list, 0, 2), ...put(list, 4, 6)])]);
    };
    const people = Array.from({ length: 30 }, (_, i) => [String(i + 1), `學生${i + 1}`, String(60 + (i % 9)), String(70 + (i % 9)), String(130 + (i % 9) * 2), ['認真', '活潑', '準時'][i % 3]]);
    const more = people.with(24, people[24].with(3, '99').with(4, '165'));
    more.splice(3, 0, ['31', '轉學生', '88', '89', '177', '適應良好']);
    assert.deepEqual(changed(await diff(make(people), make(more))), ['+31　　轉學生　　88　　89', '-25　　學生25　　66　　【76】', '+25　　學生25　　66　　【99】', '+177　　適應良好', '-【142】　　認真', '+【165】　　認真']);
  });
  it('註解和表單', async () => {
    const make = (notes, value, on) => pdf(layout(['報名表']), { notes, fields: [{ name: 'a', label: '姓名', value }, { name: 'b', label: '我已經看過並同意', on }, { name: 'c', label: '電話', value: '' }] });
    const d = await diff(make([{ text: '請確認日期' }], '', false), make([{ text: '請確認費用' }], '王小明', true));
    assert.deepEqual(changed(d), ['#註解', '-請確認【日期】', '+請確認【費用】', '#表單', '+姓名：王小明', '+☑ 我已經看過並同意']);
  });
  it('直書；看起來一樣、代碼不同的字', async () => {
    const column = (text, i) => [500 - i * 24, 100, 12, text];
    const down = (last) => pdf([[column('學生參加活動時應穿著整齊服裝並攜帶學生證，', 0), column(`聽從${last}的指示。`, 1)]], { font: 'UniCNS-UTF16-V' });
    assert.deepEqual(changed(await diff(down('帶隊老師'), down('隨隊護理師'))).map((l) => l.replace(/^(.).*從/, '$1')), ['-【帶隊老】師的指示。', '+【隨隊護理】師的指示。']);
    // 一個字一個字往下排（瀏覽器的直書）
    const steps = (s) => [...s].map((c, i) => [500, 100 + i * 12, 12, c]);
    assert.deepEqual(changed(await diff(pdf([steps('請在早上七點集合')]), pdf([steps('請在早上八點集合')]))), ['-請在早上【七】點集合', '+請在早上【八】點集合']);
    assert.deepEqual((await diff(pdf(layout(['班⻑要點⼈數︔不能遲到']), { map: true }), pdf(layout(['班長要點人數；不能遲到'])))).lines, []);
  });
  it('新增、刪除、空的檔案', async () => {
    const one = pdf(layout(['第一段', '第二段'], { footer: null }));
    assert.deepEqual(changed(await diff(null, one)), ['+第一段', '+第二段']);
    assert.deepEqual(changed(await diff(one, null)), ['-第一段', '-第二段']);
    assert.deepEqual(changed(await diff(Buffer.alloc(0), one)), ['+第一段', '+第二段']);
  });
  it('看不到的原因：有密碼、損壞、沒有文字、亂碼；其實不是 PDF 的照一般檔案處理', async () => {
    const good = pdf(layout(rules(3)));
    const why = async (b) => { const d = await diff(good, b); if (d) assert.equal(d.side, 'after'); return d?.why; };
    assert.equal(await why(pdf(layout(rules(3)), { lock: true })), 'locked');
    assert.equal(await why(good.subarray(0, 300)), 'damaged');
    assert.equal(await why(pdf([[], []])), 'scan');
    assert.equal(await why(pdf([[[72, 100, 12, 'ߡءݑڡۺकഅ์ལကႠᄀ' .repeat(3)]]], { map: true })), 'scan');
    assert.equal(await why(pdf([[[72, 100, 12, '\ufffd\ufffd\ufffd班級\ufffd旅遊\ufffd\ufffd企劃書']]], { map: true })), 'scan');
    assert.equal((await diff(good, pdf([[[72, 100, 12, '\ufffd 班級旅遊企劃書，出發前請先看完注意事項。']]], { map: true }))).kind, 'doc'); // 只有一個符號讀不到，其他的照樣比較
    assert.equal(await diff(good, Buffer.from('version https://git-lfs.github.com/spec/v1\n')), null);
    // 說明是哪一份打不開，才不會以為剛存好的檔案壞了
    assert.deepEqual(await diff(good.subarray(0, 300), good), { kind: 'binary', why: 'damaged', side: 'before' });
    assert.deepEqual(await diff(null, good.subarray(0, 300)), { kind: 'binary', why: 'damaged', side: undefined });
    // 只有幾頁沒有文字時，說明是哪幾頁
    const d = await diff(good, pdf([...layout(rules(3), { footer: null }), [], [[290, 810, 9, '3']]]));
    assert.deepEqual([changed(d), d.pages, d.blank], [[], [1, 3], [2, 3]]);
  });
});

describe('隨機產生的 PDF', () => {
  const POOL = '學生參加校外教學活動時應穿著整齊服裝並攜帶證件聽從老師指示行動不得擅自脫隊若遇身體適或突發狀況立即向報告由視情協助就醫聯絡家長處理班級旅遊企劃書費用每人元含住宿車票保險請在前交給總務股長';
  const WORDS = ['field trip', 'PDF', '2026', '5,000', 'A4', 'class3a@example.invalid', 'well-being', 'https://example.invalid/form/2026/trip', '12:30'];
  const bare = (s) => s.replace(/\s+/g, '').replaceAll('well-being', 'wellbeing');
  /** 固定的種子，每次都產生一樣的文件：[修改前的段落, 修改後的段落, 兩種排版] */
  const make = (seed) => {
    let x = seed;
    const int = (a, b) => { x = (x * 48271) % 2147483647; return a + (x % (b - a + 1)); };
    const pick = (list) => list[int(0, list.length - 1)];
    const phrase = (n) => { let s = ''; while (s.length < n) s += int(1, 20) === 1 ? ` ${pick(WORDS)} ` : pick(POOL); return s.trim(); };
    const sentence = () => `${Array.from({ length: int(1, 5) }, () => phrase(int(4, 22))).join(pick(['，', '；', '。']))}。`;
    const a = Array.from({ length: int(10, 60) }, (_, i) => (int(1, 8) === 1 ? [phrase(3), `分機 ${100 + i}`] : int(1, 6) === 1 ? `${i + 1}、${sentence()}` : sentence()));
    const b = [...a];
    for (let n = int(1, 3); n > 0; n--) {
      const at = int(0, b.length - 1);
      const how = int(1, 3);
      if (how === 1) b.splice(at, 0, sentence()); else if (how === 2) b.splice(at, 1); else if (typeof b[at] === 'string') b[at] = `${b[at].slice(0, -1)}，${phrase(int(2, 8))}。`;
    }
    const style = () => { const size = pick([10, 11, 12, 14]); return { size, width: int(20, Math.floor(450 / size)), rows: int(16, Math.floor(400 / size)), header: '一一五學年度活動', footer: (n, all) => `第 ${n} 頁，共 ${all} 頁` }; };
    return [a, b, style(), style()];
  };
  it('只列出改過的段落；只有排版不同時，什麼都不列', async () => {
    const text = (p) => bare([p].flat().join(''));
    for (let seed = 1; seed <= 15; seed++) {
      const [a, b, one, two] = make(seed * 7919);
      const [x, y, z] = [pdf(layout(a, one)), pdf(layout(b, two)), pdf(layout(a, two))];
      assert.deepEqual((await diff(x, z)).lines, [], `種子 ${seed}：內容沒有改`);
      const only = { '-': a.filter((p) => !b.includes(p)).map(text), '+': b.filter((p) => !a.includes(p)).map(text) };
      const found = (await diff(x, y)).lines.filter((l) => only[l.t]).map((l) => [l.t, bare(l.text)]);
      const match = (p, q) => p.includes(q) || q.includes(p); // 兩段可能會接在一起
      const extra = found.filter(([t, s]) => !only[t].some((p) => match(p, s)) && !found.some(([other, r]) => other !== t && match(r, s)));
      const missed = Object.entries(only).flatMap(([t, list]) => list.filter((p) => !found.some(([other, s]) => other === t && match(p, s))));
      assert.deepEqual([extra, missed], [[], []], `種子 ${seed}`);
    }
  });
});

describe('PDF 和版本', () => {
  let x;
  before(async () => { x = await project(); await git.initRepo(x.dir); });
  after(() => x.done());
  it('還沒儲存的修改、以前的版本都看得到', async () => {
    const [a, b] = ['5,000', '5,800'].map((n) => pdf(layout(['企劃書', `費用：每人 ${n} 元`])));
    const want = ['-費用：每人 【5,000】 元', '+費用：每人 【5,800】 元'];
    await x.write('企劃書.pdf', a); await x.save('一'); await x.write('企劃書.pdf', b);
    const d = await git.getDiff(x.dir, { path: '企劃書.pdf' });
    assert.deepEqual([d.kind, d.before, d.after, changed(d)], ['doc', a.length, b.length, want]);
    const { sha } = await x.save('二');
    assert.deepEqual(changed(await git.getDiff(x.dir, { path: '企劃書.pdf', sha })), want);
  });
  it('在另一條執行緒進行；很多頁也可以', async () => {
    const many = (last) => ({ data: pdf(layout([...rules(1500), last])) });
    const d = await compare('a.pdf', [many('結尾一'), many('結尾二')]);
    assert.deepEqual(changed(d), ['-結尾【一】', '+結尾【二】']);
    assert.ok(d.pages[0] > 80, String(d.pages));
  });
});

describe('在歷史紀錄裡搜尋 PDF 的內容', () => {
  /** 找到的版本和內容，例如「二 a.pdf+【要找的字】」 */
  const search = (finder, dir, text) => new Promise((resolve, reject) => {
    const list = [];
    finder.notify = ({ inside = [], done, failed }) => {
      list.push(...inside.flatMap((h) => h.why.map((w) => `${h.subject.map(([t]) => t).join('')} ${w.path}${w.t}${w.text.map(([t, on]) => (on ? `【${t}】` : t)).join('')}`)));
      if (failed) reject(new Error('沒有找完')); else if (done) resolve(list);
    };
    finder.find(dir, { id: ++finder.id, text });
  });
  const start = () => { const f = Object.assign(createFinder((m) => f.notify(m)), { id: 0 }); return f; };
  it('改過的段落找得到；沒有改到的、只有排版不同的不算；讀不出來的不影響其他檔案', async (t) => {
    const x = await project(); await git.initRepo(x.dir); const [finder, again] = [start(), start()]; t.after(() => { finder.stop(); again.stop(); return x.done(); });
    const put = async (message, files) => { for (const [name, data] of Object.entries(files)) await x.write(name, data); await x.save(message); };
    const [a, b] = ['5,000', '5,800'].map((n) => ['旅遊企劃書', ...rules(20), `費用：每人 ${n} 元，含住宿和車票。`, '備註：雨天改到體育館。']);
    await put('一', { '企劃書.pdf': pdf(layout(a)), '掃描.pdf': pdf([[]]), '壞掉.pdf': pdf(layout(a)).subarray(0, 500) });
    await put('二', { '企劃書.pdf': pdf(layout(b, { header: '一一五學年度' })), '掃描.pdf': pdf(layout(['掃描換成文字'])) });
    await put('三', { '企劃書.pdf': pdf(layout(b, { width: 25, size: 14, header: '一一五學年度' })) });
    await put('四', { '企劃書.pdf': pdf(layout(b.slice(0, -1), { header: '一一五學年度' })) });
    assert.deepEqual(await search(finder, x.dir, '費用'), ['二 企劃書.pdf~【費用】：每人 5,800 元，含住宿和車票。', '一 企劃書.pdf+【費用】：每人 5,000 元，含住宿和車票。']);
    assert.deepEqual(await search(finder, x.dir, '雨天'), ['四 企劃書.pdf-備註：【雨天】改到體育館。', '一 企劃書.pdf+備註：【雨天】改到體育館。']);
    assert.deepEqual(await search(finder, x.dir, '學年度'), ['二 企劃書.pdf+一一五【學年度】']);
    assert.deepEqual(await search(finder, x.dir, '換成'), ['二 掃描.pdf+掃描【換成】文字']);
    // 還沒讀完就換成別的字
    search(again, x.dir, '住宿').catch(() => {}); await new Promise((r) => { setTimeout(r, 60); });
    assert.equal((await search(again, x.dir, '體育館')).length, 2);
  });
  it('只有目錄的頁碼跟著變的版本，不會出現在搜尋結果裡', async (t) => {
    const x = await project(); await git.initRepo(x.dir); const finder = start(); t.after(() => { finder.stop(); return x.done(); });
    const make = (add, ...more) => pdf(layout(['目錄', ...['活動目的', '費用說明', '注意事項'].map((name, i) => `${name}${'.'.repeat(50)} ${i + 1 + add}`), ...more, ...rules(60)], { rows: 12 }));
    await x.write('a.pdf', make(0)); await x.save('一'); await x.write('a.pdf', make(1, '多了一段前言。')); await x.save('二');
    assert.deepEqual(await search(finder, x.dir, '費用說明'), ['一 a.pdf+【費用說明】……2']);
    assert.deepEqual(await search(finder, x.dir, '前言'), ['二 a.pdf+多了一段【前言】。']);
  });
  it('連續讀好幾份，其中有讀不出來的，後面的照樣讀得出來', async (t) => {
    const reader = createReader(); t.after(reader.stop); const file = (...text) => pdf(layout(text)); const texts = (list) => list.map((side) => side.map((p) => p.text).filter((s) => s !== '［頁碼］'));
    const all = await Promise.all([[undefined, file('甲')], [file('甲'), pdf([[]])], [Buffer.from('不是 PDF'), file('乙')], [file('第一段', '第二段'), file('第一段', '第三段')]].map((pair) => reader.ask('pdfTexts', ...pair)));
    assert.deepEqual(all.map(texts), [[[], ['甲']], [['甲'], []], [[], ['乙']], [['第一段', '第二段'], ['第一段', '第三段']]]);
  });
});
