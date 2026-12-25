'use strict';
/** 各種語言：每一句都有翻譯、寫法正確，而且換了語言之後，核心傳回來的文字也會跟著換 */
const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { git, identity, project } = require('./helpers');
const { docx } = require('./office-files');
const Lang = require('../src/core/lang');
const { T } = Lang;
const Words = require('../src/core/words');
const { compare } = require('../src/core/office');
const { createFinder } = require('../src/core/search');

const src = path.join(__dirname, '../src');
const { keys, loose } = JSON.parse(execFileSync(process.execPath, ['--expose-internals', path.join(__dirname, 'texts.js')], { encoding: 'utf8', maxBuffer: 1 << 26 }));
const all = Object.keys(keys);
const codes = Object.keys(Lang.NAMES).filter((c) => c !== 'zh-TW');
const dict = Object.fromEntries(codes.map((c) => [c, JSON.parse(fs.readFileSync(path.join(src, `lang/${c}.json`), 'utf8'))]));
const at = (code) => Lang.use(code, dict[code]);
/** 每種語言的每一句都檢查一次，回傳有問題的 */
const check = (test) => codes.flatMap((c) => Object.entries(dict[c]).flatMap(([key, text]) => { const bad = test(text, key, c); return bad ? [`${c}「${key}」→「${text}」${bad === true ? '' : bad}`] : []; }));
const holes = (s) => [...s.matchAll(/\{(\d)(?::([^{}]*))?\}/g)];
/** 某種編碼裡所有的漢字。用來找出混進來的繁體字或中文字 */
const charset = (name, leads, trails) => { const bytes = []; for (const [a, b] of leads) for (let x = a; x <= b; x++) for (const [c, d] of trails) for (let y = c; y <= d; y++) bytes.push(x, y); return new Set(new TextDecoder(name).decode(new Uint8Array(bytes))); };

describe('翻譯', () => {
  it('每種語言都有全部的文字，也沒有多餘的', () => {
    assert.ok(all.length > 900, `只找到 ${all.length} 句`);
    assert.deepEqual(fs.readdirSync(path.join(src, 'lang')).sort(), codes.map((c) => `${c}.json`).sort());
    for (const c of codes) {
      assert.deepEqual(all.filter((k) => !Object.hasOwn(dict[c], k)), [], `${c} 少了這些`);
      assert.deepEqual(Object.keys(dict[c]).filter((k) => !Object.hasOwn(keys, k)), [], `${c} 多了這些`);
    }
  });

  it('程式裡的中文都有加上 T，才會跟著換語言', () => {
    const fine = {
      'core/lang.js': true, 'core/words.js': true, 'main/dev.js': true, // 語言的名稱、看得懂的日期寫法、只有開發時才看得到的
      'core/office.js': [' ｜ ', '/general|通用/i'], 'core/search.js': [' ｜ '], // 表格的分隔線、Excel 的格式名稱
      'core/pdf.js': /^[/(^⺎︐〇]|^(\{0\})?　　$/, // 認出標點、編號、頁碼用的，和表格兩格中間的空白
      'core/follow.js': /^\/(\^|\(|\\s\*)\[/, // 認出編號用的括號和標點
      'core/update.js': ['https://github.com/{0}#下載', '這個版本改了什麼'], // 下載頁的位置、發布說明的標題
      'main/main.js': ['Git簡易版', 'Git簡易版 測試模式'], // 以前的名稱
      'renderer/app.js': ['＋', '－'],
    };
    assert.deepEqual(Object.entries(loose).flatMap(([text, where]) => where.filter((w) => { const ok = fine[w.split(':')[0]]; return ok !== true && !(ok instanceof RegExp ? ok.test(text) : ok?.includes(text)); }).map((w) => `${w} ${text}`)), []);
  });

  it('放進句子裡的名稱和數字一個都沒有少', () => {
    assert.deepEqual(check((text, key, c) => {
      const [want, have] = [key, text].map((s) => new Set(holes(s).map((h) => h[1])));
      const extra = (h) => (h === '1' && /標籤\{0\}|^\{0\}等/.test(key)) || (h === '0' && key.startsWith('個')); // 另外傳了數字，讓單數和複數可以不同
      if ([...want].some((h) => !have.has(h)) || [...have].some((h) => !want.has(h) && !extra(h))) return '：{…} 不一樣';
      if (holes(text).some((h) => h[2] && h[2].split('|').length !== (c === 'ru' ? 3 : 2))) return '：單複數的寫法不對';
      return /[{}]/.test(text.replace(/\{\d(?::[^{}]*)?\}/g, '')) && '：括號不對';
    }), []);
  });

  it('沒有混進別種文字', () => {
    const [simplified, japanese] = [charset('gbk', [[0xb0, 0xf7]], [[0xa1, 0xfe]]), charset('shift_jis', [[0x88, 0x9f], [0xe0, 0xea]], [[0x40, 0x7e], [0x80, 0xfc]])];
    assert.ok(simplified.has('个') && !simplified.has('個') && japanese.has('変') && !japanese.has('变'));
    assert.deepEqual(check((text, key, c) => {
      const han = text.match(/[\u3400-\u9fff]/g) ?? [];
      if (c === 'zh-CN') return han.some((x) => !simplified.has(x)) || /[「」『』]/.test(text);
      if (c === 'ja') return han.some((x) => !japanese.has(x));
      return han.length > 0 || /[\u3000-\u303f\uff00-\uffef]/.test(text);
    }), []);
  });

  it('標點和空格', () => {
    assert.deepEqual(check((text, key, c) => {
      if (!text) return '是空的';
      if (text !== text.trim() && !/^(和#|、|。|，)/.test(key)) return '：前後有空格';
      if (/"|[a-z]'[a-z]/i.test(text)) return '：引號要用彎的';
      return c === 'fr' && / [?!:»]|« /.test(text) && '：法文的標點前面要用不斷行的空格';
    }), []);
  });

  it('當成檔案或資料夾名稱的，兩種電腦都能用', () => {
    const names = ['你另外改過的', '你另外改過的檔案', '你另外改過的檔案 {0}', '放棄的修改 {0}', '{0}（找回）', '{0}（{1}）{2}', '{0}（{1} 的版本）{2}', '另一份', '雲端專案'];
    assert.deepEqual(names.filter((k) => !Object.hasOwn(keys, k)), []);
    assert.deepEqual(check((text, key) => names.includes(key) && (/[\\/:*?"<>|]/.test(text.replace(/\{\d\}/g, '')) || /[. ]$/.test(text))), []);
  });

  it('句子裡提到的按鈕，和按鈕上的字一樣', () => {
    /** 按鈕上的字。同一個詞可能有幾種翻譯（#），選項後面的 Git 原詞不用寫出來 */
    const labels = (name, c) => all.filter((k) => k.replace(/[#（].*$/, '') === name).map((k) => dict[c][k].replace(/ ?[（(].*$/, '').toLowerCase());
    assert.deepEqual(check((text, key, c) => {
      const missing = [...key.matchAll(/「([^「」{}]+)」/g)].map((m) => labels(m[1], c)).filter((list) => list.length && !list.some((x) => text.toLowerCase().includes(x)));
      return missing.length > 0 && `：按鈕上是 ${missing.join('；')}`;
    }), []);
  });
});

describe('換語言', () => {
  afterEach(() => Lang.use('zh-TW'));

  it('單數和複數', () => {
    Lang.use('en', { '{0} 個檔案': '{0} {0:file|files}', '這些檔案': 'the {0:file|files}' });
    assert.deepEqual([0, 1, 2].map((n) => T`${n} 個檔案`), ['0 files', '1 file', '2 files']);
    assert.deepEqual([T('這些檔案', 1), T('這些檔案', 5)], ['the file', 'the files']);
    Lang.use('fr', { '{0} 個檔案': '{0} {0:fichier|fichiers}' });
    assert.deepEqual([0, 1, 2].map((n) => T`${n} 個檔案`), ['0 fichier', '1 fichier', '2 fichiers']);
    Lang.use('ru', { '{0} 個檔案': '{0} {0:файл|файла|файлов}' });
    assert.deepEqual([1, 2, 5, 11, 21, 22, 100].map((n) => T`${n} 個檔案`), ['1 файл', '2 файла', '5 файлов', '11 файлов', '21 файл', '22 файла', '100 файлов']);
  });

  it('同一個詞的不同意思、句子裡的畫面元素', () => {
    const el = { strong: true };
    assert.deepEqual([T`套用#按鈕`, T`找到${el}了`, T`有 ${3} 個`], ['套用', ['找到', el, '了'], '有 3 個']);
    Lang.use('en', { '套用#按鈕': 'Apply', '找到{0}了': 'Found {0}', '「{0}」到「{1}」': 'to “{1}” from “{0}”' });
    assert.deepEqual([T`套用#按鈕`, T`找到${el}了`, T`「${'A'}」到「${'B {0}'}」`], ['Apply', ['Found ', el], 'to “B {0}” from “A”']);
    assert.equal(T`還沒有翻譯${1}`, '還沒有翻譯1');
  });

  it('第一次打開時，用電腦的語言', () => {
    const list = { 'zh-TW': [['zh-Hant-TW'], ['zh-TW', 'en'], ['zh-HK'], ['yue-Hant-HK']], 'zh-CN': [['zh-Hans-CN'], ['zh'], ['zh-SG']], en: [['en-GB'], [], ['xx-不對', 'nb-NO']], de: [['nb-NO', 'de-AT', 'en']], 'pt-BR': [['pt-PT']], id: [['in'], ['id-ID']], ja: [['ja-JP']] };
    for (const [want, tags] of Object.entries(list)) for (const t of tags) assert.equal(Lang.detect(t), want, t.join());
  });

  it('每種語言的日期：畫面上的寫法，以及搜尋時的說明', () => {
    const now = new Date(2026, 11, 24, 15);
    for (const c of Object.keys(Lang.NAMES)) {
      at(c);
      assert.match(Lang.dateText(new Date(2025, 2, 4, 9, 5), true), /^(?=.*\b0?9[:.]05)(?=.*(2025|2568))(?=.*\b0?4\b)/, c);
      const hint = T`可以少輸入幾個字，或換個說法。也可以輸入日期，例如「12/24」或「上週」。`;
      const examples = [...hint.matchAll(/[「“„«]\s*(.+?)\s*[」”“»]/g)].map((m) => m[1]);
      assert.deepEqual(examples.map((x) => Words.parse(x, now)).map(([w]) => w.when && (w.when.from ? new Date(w.when.from * 1000).toLocaleDateString('sv') : `${w.when.m}/${w.when.d}`)), ['12/24', '2026-12-14'], `${c}：${examples}`);
    }
  });

  it('核心傳回來的文字也會跟著換，換回來也一樣', async () => {
    const p = await project();
    const told = async (job) => { try { await job(); } catch (e) { return e.message; } return '沒有出錯'; };
    try {
      await git.initRepo(p.dir);
      await p.write('plan.txt', '1');
      await p.write('note.txt', '1');
      const want = {
        en: ['Add en.txt, note.txt and more (3 files)', 'There’s already a branch with a similar name, “main”. Please choose another name.', 'Branch “x” can’t be found.'],
        ja: ['ja.txtを追加', '似た名前のブランチ「main」がすでにあります。別の名前にしてください。', 'ブランチ「x」が見つかりません。'],
        'zh-TW': ['新增 zh-TW.txt', '已經有名稱相近的分支「main」，請換一個名稱。', '找不到分支「x」。'],
      };
      for (const [c, texts] of Object.entries(want)) {
        at(c);
        await p.write(`${c}.txt`, '1');
        await git.commit(p.dir, { message: '', identity });
        assert.deepEqual([(await p.state()).head.subject, await told(() => git.createBranch(p.dir, { name: 'main' })), await told(() => git.switchBranch(p.dir, { name: 'x' }))], texts);
      }
    } finally { await p.done(); }
  });

  it('比較 Word 檔和搜尋是在另外的執行緒，也用同一種語言', async () => {
    const p = await project();
    try {
      at('en');
      const [before, now] = ['old', 'new'].map((x) => ({ data: docx(['text'], { header: [x] }) }));
      assert.match(JSON.stringify(await compare('a.docx', [before, now])), /"Headers and footers"/);
      await git.initRepo(p.dir);
      await p.write('a.txt', '1');
      await p.save('First');
      const found = await new Promise((resolve) => {
        const all = [];
        const finder = createFinder((m) => { all.push(...(m.named ?? [])); if (m.done) { finder.stop(); resolve(all); } });
        finder.find(p.dir, { id: 1, text: 'today' });
      });
      assert.equal(found.length, 1);
    } finally { await p.done(); }
  });
});
