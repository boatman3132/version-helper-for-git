'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { git, identity, project } = require('./helpers');
const { docx, table, xlsx } = require('./office-files');
const Words = require('../src/core/words');
const { createFinder, internals: { createSearch } } = require('../src/core/search');

const NOW = new Date(2026, 11, 24, 15); // 星期四
/** 找到的字用【】標出來 */
const flat = (marks) => marks.map(([s, on]) => (on ? `【${s}】` : s)).join('');
const why = (h) => h.why.map((w) => (w.path ? `${w.name ? flat(w.name) : w.path}${w.text ? `${w.t}${flat(w.text)}` : ''}` : flat(w.text)));
function searcher(dir) {
  const s = createSearch(dir);
  return async (q, now = NOW) => {
    const all = { named: [], inside: [] };
    await s.find(q, { now, tell: ({ named = [], inside = [], ...rest }) => { all.named.push(...named); all.inside.push(...inside); Object.assign(all, rest); } });
    assert.equal(all.done, true);
    return all;
  };
}
const titles = (list) => list.map((h) => h.subject.map(([s]) => s).join(''));
/** 只列出標題：[名稱這些地方符合的, 內容符合的] */
const both = (r) => [titles(r.named), titles(r.inside)];
/** 指定時間和作者儲存一個版本 */
async function saveAt(dir, message, date, name = '測試者') {
  await git.run(dir, ['add', '-A']);
  const at = `${Math.floor(date / 1000)} +0800`;
  await git.run(dir, ['commit', '-q', '--allow-empty', '-F', '-'], { input: message, env: { GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: 'a@example.invalid', GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: 'a@example.invalid', GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at } });
  return (await git.run(dir, ['rev-parse', 'HEAD'])).stdout.trim();
}

describe('要搜尋的字', () => {
  const found = (q, s) => Words.parse(q, NOW).every((w) => w.re.test(Words.fold(s)));
  it('全形半形、大小寫、空格、千分位、臺和台都當成一樣', () => {
    for (const [q, s] of [['版本3', '這是版本 3 的內容'], ['第 3 版', '第3版'], ['12500', '總計 12,500 元'], ['12,500', '12500'], ['１２５００', '12,500'], ['ABC', 'ａｂｃ'], ['臺北', '台北市'], ['台北', '臺北市'], ['final version', 'The Final  Version'], ['ガ', 'カ\u3099'], ['(a+b)*c', '=(A+B)*C'], ['「客戶確認」', '客戶確認'], ['、', '一、二']]) assert.ok(found(q, s), `${q} → ${s}`);
    for (const [q, s] of [['合約', '合 同'], ['500', '5 00'], ['12/2', '12/24'], ['a.c', 'abc'], ['ab', 'a b']]) assert.ok(!found(q, s), `${q} ✗ ${s}`);
    assert.deepEqual([Words.parse(''), Words.parse('  '), Words.parse(null)], [[], [], []]);
  });
  it('看得懂日期的各種說法', () => {
    const on = (q, y, m, d, h = 12) => Words.onDate(Words.parse(q, NOW)[0], new Date(y, m - 1, d, h) / 1000);
    for (const [q, ...days] of [['今天', [2026, 12, 24, 0], [2026, 12, 24, 23]], ['昨天', [2026, 12, 23]], ['前天', [2026, 12, 22]], ['這週', [2026, 12, 21, 0], [2026, 12, 27, 23]], ['上個禮拜', [2026, 12, 14], [2026, 12, 20]], ['本月', [2026, 12, 1]], ['上個月', [2026, 11, 30]], ['今年', [2026, 1, 1]], ['去年', [2025, 12, 31]], ['2026/12/24', [2026, 12, 24]], ['2026 年 3 月 5 號', [2026, 3, 5]], ['民國115年12月', [2026, 12, 1]], ['115/12/24', [2026, 12, 24]], ['12/24', [2026, 12, 24], [2024, 12, 24]], ['3 月', [2025, 3, 9]], ['2025年', [2025, 7, 7]], ['2026-12', [2026, 12, 31]]]) for (const day of days) assert.ok(on(q, ...day), `${q} → ${day}`);
    for (const [q, ...day] of [['今天', 2026, 12, 23, 23], ['昨天', 2026, 12, 24, 0], ['這週', 2026, 12, 20], ['上週', 2026, 12, 21, 0], ['12/24', 2026, 12, 25], ['13/45', 2026, 1, 1], ['3 個月', 2026, 3, 1], ['1.2.3', 2001, 2, 3]]) assert.ok(!on(q, ...day), `${q} ✗ ${day}`);
    for (const [q, s] of [['12/24', '合約1224.docx'], ['2026/12/24', '會議_20261224'], ['12 月 24 日', '12/24 開會'], ['2026/12/24', '115年12月24日'], ['12月', '12月24日'], ['上週的報價', '上週報價']]) assert.ok(found(q, s), `${q} → ${s}`);
    assert.ok(!found('12/24', '編號 51224'));
  });
  it('標出原文裡的位置，太長時只留下附近', () => {
    const show = (s, q, n) => flat(Words.marks(s, Words.parse(q, NOW), n));
    assert.equal(show('臺北 市報價 １２，５００ 元', '台北市 12500'), '【臺北 市】報價 【１２，５００】 元');
    assert.equal(show('合約與合約', '合約 約與'), '【合約與合約】'); assert.equal(show('👨‍👩‍👧家e\u0301', 'é'), '👨‍👩‍👧家【e\u0301】'); assert.equal(show('沒有', '找'), '沒有');
    const long = show(`${'前'.repeat(300)}付款${'後'.repeat(300)}`, '付款', 40); assert.match(long, /^…前+【付款】後+…$/); assert.equal(long.length, 44);
    assert.match(show(`${'字'.repeat(90000)}關鍵${'字'.repeat(90000)}`, '關鍵', 40), /【關鍵】/);
  });
});

describe('搜尋歷史紀錄', { concurrency: 4 }, () => {
  it('標籤、說明、檔名、是誰、哪一天、版本代碼都找得到', async () => {
    const p = await project(); await git.initRepo(p.dir); const day = (d, h = 10) => new Date(2026, 11, d, h);
    await p.write('企劃/合約.txt', '甲'); const a = await saveAt(p.dir, '第一版草稿', day(1)); await p.write('企劃/合約.txt', '乙'); await p.write('報價.txt', '一'); const b = await saveAt(p.dir, '改了價錢\n\n王經理 說要\n便宜一點', day(23), '王小明');
    await p.write('圖.png', '\0'); const c = await saveAt(p.dir, '放上圖片', day(24)); await git.addTag(p.dir, { name: '客戶 確認版', sha: b, identity }); await git.run(p.dir, ['tag', 'v1.0', a]);
    const find = searcher(p.dir); const names = async (q) => { const r = await find(q); assert.deepEqual(r.inside, [], q); return titles(r.named); };
    for (const q of ['客戶 確認版', '客戶-確認版', '客戶確認版', '確認', '王經理說要便宜', '價錢', '王小明', '昨天', '12/23', '2026/12/23', '昨天 合約', '王小明 客戶 昨天', b.slice(0, 8), '報價.txt', '企劃 報價']) assert.deepEqual(await names(q), ['改了價錢'], q);
    assert.deepEqual(await names('合約'), ['改了價錢', '第一版草稿']); assert.deepEqual(await names('12 月'), ['放上圖片', '改了價錢', '第一版草稿']); assert.deepEqual(await names('v1'), ['第一版草稿']); assert.deepEqual(await names('PNG'), ['放上圖片']); assert.deepEqual(await names('客戶 圖片'), []); assert.deepEqual(await names('沒有這個'), []);
    const [h] = (await find('確認 合約 王經理 昨天')).named; assert.deepEqual([h.sha, flat(h.subject), flat(h.author), h.dated, h.code, h.tags, why(h), h.extra], [b, '改了價錢', '王小明', true, false, [{ name: '客戶-確認版', on: true }], ['【王經理】 說要 便宜一點', '【合約】.txt'], 0]);
    assert.equal((await find(c.slice(0, 7))).named[0].code, true); await p.done();
  });
  it('每個版本改過的內容：新增、刪除、改過；沒有改到的不算', async () => {
    const p = await project(); await git.initRepo(p.dir); const doc = (...x) => p.write('說明.txt', x.join('\r\n'));
    await doc('標題', '付款 30 天', '結尾'); await p.save('一'); await doc('標題', '付款 45 天', '結尾'); await p.save('二'); await doc('標題', '付款 45 天', '新的一段', '結尾'); await p.save('三'); await doc('結尾', '新的一段', '付款 45 天'); await p.save('四'); await p.write('big5.txt', Buffer.from([0xa5, 0x49, 0xb4, 0xda])); await p.save('五');
    const find = searcher(p.dir); let r = await find('付款'); assert.deepEqual(both(r), [[], ['五', '二', '一']]); assert.deepEqual(r.inside.map(why), [['big5.txt+【付款】'], ['說明.txt~【付款】 45 天'], ['說明.txt+【付款】 30 天']]);
    r = await find('標題'); assert.deepEqual(r.inside.map(why), [['說明.txt-【標題】'], ['說明.txt+【標題】']]); assert.deepEqual(both(await find('付款 新的')), [[], []]); assert.deepEqual(both(await find('付款 三')), [[], []]); assert.deepEqual(both(await find('付款 45')), [[], ['二']]); assert.deepEqual(both(await find('付款 說明')), [[], ['二', '一']]);
    assert.equal(r.percent, 100); await git.run(p.dir, ['rm', '-q', '說明.txt']); await git.run(p.dir, ['commit', '-q', '-m', '六'], { env: { GIT_AUTHOR_NAME: 'a', GIT_AUTHOR_EMAIL: 'a@a', GIT_COMMITTER_NAME: 'a', GIT_COMMITTER_EMAIL: 'a@a' } }); assert.deepEqual((await find('45')).inside.map((h) => [titles([h])[0], ...why(h)]), [['六', '說明.txt-付款 【45】 天'], ['二', '說明.txt+付款 【45】 天']]);
    await p.done();
  });
  it('Word 和 Excel 的內容；打不開的檔案不影響其他結果', async () => {
    const p = await project(); await git.initRepo(p.dir);
    await p.write('合約.docx', docx(['第一條 付款期限為 30 天', table([['項目', '金額'], ['訂金', '1,000']])], { header: ['內部文件'] })); await p.write('表.xlsx', xlsx({ 明細: [['螺絲', 10, 5, { f: 'B1*C1', v: 50 }], ['合計', null, null, { f: 'SUM(D1:D1)', v: 50 }]] })); await p.write('壞的.docx', Buffer.from('PK\x03\x04壞掉了\0')); await p.write('壞的.xlsx', Buffer.from('d0cf11e0a1b11ae1', 'hex')); await p.save('甲');
    await p.write('合約.docx', docx(['第一條 付款期限為 45 天', table([['項目', '金額'], ['訂金', '1,000']])], { header: ['內部文件'] })); await p.save('乙'); await p.write('表.xlsx', xlsx({ 明細: [['螺絲', 10, 9, { f: 'B1*C1', v: 90 }], ['合計', null, null, { f: 'SUM(D1:D1)', v: 90 }]] })); await p.save('丙'); await p.write('表.xlsx', xlsx({ 明細: [['螺帽', 1, 1, { f: 'B1*C1', v: 1 }], ['螺絲', 10, 9, { f: 'B2*C2', v: 90 }], ['合計', null, null, { f: 'SUM(D1:D2)', v: 91 }]], 新工作表: [['備註']] })); await p.save('丁');
    const find = searcher(p.dir); const list = async (q) => (await find(q)).inside.map((h) => [titles([h])[0], ...why(h)]);
    assert.deepEqual(await list('付款期限'), [['乙', '合約.docx~第一條 【付款期限】為 45 天'], ['甲', '合約.docx+第一條 【付款期限】為 30 天']]); assert.deepEqual(await list('訂金 1000'), [['甲', '合約.docx+【訂金】 ｜ 【1,000】']]); assert.deepEqual(await list('內部文件'), [['甲', '合約.docx+【內部文件】']]);
    assert.deepEqual(await list('螺絲'), [['丙', '表.xlsx~【螺絲】 ｜ 10 ｜ 9 ｜ 90'], ['甲', '表.xlsx+【螺絲】 ｜ 10 ｜ 5 ｜ 50']]); assert.deepEqual(await list('合計'), [['甲', '表.xlsx+【合計】 ｜ 50']]); assert.deepEqual(await list('91'), [['丁', '表.xlsx+合計 ｜ 【91】']]); assert.deepEqual(await list('新工作表'), [['丁', '表.xlsx+【新工作表】']]);
    await p.done();
  });
  it('其他分支、只有標籤的版本也找得到；合併時只算另外改過的；只改檔名的不算改內容', async () => {
    const p = await project(); await git.initRepo(p.dir); await p.write('a.txt', '一\n二\n三\n'); await p.save('起點'); await git.createBranch(p.dir, { name: '草稿' }); await p.write('a.txt', '一\n二\n草稿寫的\n'); await p.save('草稿改'); await git.switchBranch(p.dir, { name: 'main' }); await p.write('a.txt', '主要寫的\n二\n三\n'); await p.save('主要改');
    await git.run(p.dir, ['-c', 'user.name=測試者', '-c', 'user.email=t@example.invalid', 'merge', '-q', '--no-commit', '草稿'], { ok: [0, 1] }); await p.write('a.txt', '主要寫的\n合併時加的\n草稿寫的\n'); await saveAt(p.dir, '合在一起', new Date()); const find = searcher(p.dir);
    assert.deepEqual(both(await find('草稿寫的')), [[], ['草稿改']]); assert.deepEqual(both(await find('主要寫的')), [[], ['主要改']]); assert.deepEqual((await find('合併時')).inside.map(why), [['a.txt+【合併時】加的']]); assert.deepEqual(titles((await find('二')).inside).sort(), ['合在一起', '起點']);
    await git.run(p.dir, ['mv', 'a.txt', 'b.txt']); await saveAt(p.dir, '換名字', new Date()); assert.deepEqual(both(await find('草稿寫的')), [[], ['草稿改']]); assert.deepEqual(both(await find('b.txt')), [['換名字'], []]);
    await git.createBranch(p.dir, { name: '會刪掉' }); await p.write('c.txt', '特別的內容'); const c = await p.save('只剩標籤'); await git.addTag(p.dir, { name: '留著', sha: c.sha, identity }); await git.switchBranch(p.dir, { name: 'main' }); await git.deleteBranch(p.dir, { name: '會刪掉' });
    assert.deepEqual(both(await find('特別的')), [[], ['只剩標籤']]); await git.deleteTag(p.dir, { name: '留著', force: true }); assert.deepEqual(both(await find('特別的')), [[], []]); assert.deepEqual(both(await find('留著')), [[], []]);
    await p.done();
  });
  it('還沒有版本、太多結果、很多版本時都沒有問題', async () => {
    const p = await project(); await git.initRepo(p.dir, { force: true }); assert.deepEqual(both(await searcher(p.dir)('什麼')), [[], []]);
    const n = 1500; let s = ''; const data = (x) => `data ${Buffer.byteLength(x)}\n${x}\n`;
    for (let i = 1; i <= n; i++) s += `commit refs/heads/main\ncommitter a <a@a> ${1700000000 + i * 60} +0800\n${data(`第 ${i} 次${i % 5 ? '' : '（重要）'}`)}M 100644 inline f${i % 7}.txt\n${data(`開頭\n${i % 3 ? '普通' : '特別'}${i}\n結尾\n`)}\n`;
    await git.run(p.dir, ['fast-import', '--quiet', '--force'], { input: s }); const find = searcher(p.dir); const start = Date.now(); let r = await find('重要'); assert.deepEqual([r.named.length, r.more], [300, false]);
    r = await find('次'); assert.deepEqual([r.named.length, r.more, titles(r.named)[0]], [300, true, '第 1500 次（重要）']); r = await find('特別'); assert.deepEqual([r.inside.length, r.more], [200, true]); r = await find('特別1491'); assert.equal(r.inside.length, 2); assert.equal(r.more, false); assert.ok(Date.now() - start < 20000);
    await p.done();
  });
  it('在另一條執行緒進行；又輸入新的字，就不再回報前一次的結果', async () => {
    const p = await project(); await git.initRepo(p.dir); await p.write('a.txt', '甲乙丙'); await p.save('一'); const got = []; let done; const finder = createFinder((m) => { got.push(m); if (m.done) done(); });
    const go = (id, text) => new Promise((r) => { done = r; finder.find(p.dir, { id, text }); });
    finder.find(p.dir, { id: 1, text: '甲' }); finder.find(p.dir, { id: 2, text: '乙' }); await go(3, '丙'); assert.ok(got.every((m) => m.id === 3)); assert.deepEqual(got.flatMap((m) => m.inside ?? []).map(why), [['a.txt+甲乙【丙】']]);
    got.length = 0; await p.write('a.txt', '丙丁'); await p.save('二'); await go(4, '丁'); assert.equal(got.flatMap((m) => m.inside ?? []).length, 1); finder.stop(); await go(5, '丁'); assert.equal(got.at(-1).done, true); assert.ok(!got.at(-1).failed);
    const other = await project(); await git.initRepo(other.dir); await other.write('b.txt', '戊'); await other.save('別的'); got.length = 0; await new Promise((r) => { done = r; finder.find(other.dir, { id: 6, text: '戊' }); }); assert.deepEqual(titles(got.flatMap((m) => m.inside ?? [])), ['別的']); finder.stop();
    await p.done(); await other.done();
  });
});
