'use strict';
/**
 * 各種語言。程式裡直接寫繁體中文，前面加上 T，就會換成使用者選的語言：T`已加上標籤「${name}」`
 *
 * 翻譯放在 src/lang/，一種語言一個檔案：左邊是原文（${…} 依序寫成 {0}、{1}），右邊是翻譯。
 *  - 單數和複數不同時寫成 {0:file|files}。俄文有三種：{0:файл|файла|файлов}
 *  - 同一個詞在不同地方要有不同的翻譯時，後面加上 # 和說明，例如 T`刪除#狀態`。# 後面的不會顯示
 *  - 翻譯需要、但原文沒有寫出來的數字，用 T('原文', 數字) 傳進去
 * 每種語言都要有全部的翻譯，也不能有多餘的，由 test/lang.test.js 核對。
 *
 * 核心（Node）和畫面（瀏覽器）共用這個檔案。使用者選的語言由 main.js 記住，再告訴畫面和搜尋的執行緒。
 */
const Lang = (() => {
  /** 名稱用各自的語言寫，看不懂目前的語言時也找得到 */
  const NAMES = {
    'zh-TW': '繁體中文', 'zh-CN': '简体中文', en: 'English', ja: '日本語', ko: '한국어', de: 'Deutsch', es: 'Español', fr: 'Français',
    it: 'Italiano', 'pt-BR': 'Português (Brasil)', ru: 'Русский', vi: 'Tiếng Việt', th: 'ไทย', id: 'Bahasa Indonesia',
  };
  const HOLE = /\{(\d)(?::([^{}]*))?\}/g;
  const [jobs, keys] = [[], new WeakMap()];
  let [code, words, plural] = ['zh-TW', {}, new Intl.PluralRules('en')];

  /** 換成另一種語言。dict 是 src/lang/ 裡那個檔案的內容 */
  function use(next, dict = {}) {
    [code, words, plural] = [Object.hasOwn(NAMES, next) ? next : 'zh-TW', dict, new Intl.PluralRules(next)];
    for (const job of jobs) job();
  }
  /** 有用到翻譯的常數：先準備一次，換語言之後再重新準備 */
  function each(job) { jobs.push(job); job(); }

  const keyOf = (text) => {
    if (typeof text === 'string') return text;
    if (!keys.has(text)) keys.set(text, text.reduce((all, s, i) => `${all}{${i - 1}}${s}`));
    return keys.get(text);
  };
  const form = (forms, n) => { const k = plural.select(Number(n)); return forms[k === 'one' ? 0 : k === 'few' && forms.length > 2 ? 1 : forms.length - 1]; };

  /** 平常回傳文字；放進去的東西裡有畫面元素的話，回傳一段一段的陣列，可以直接交給 h() */
  function T(text, ...values) {
    const key = keyOf(text);
    const found = words[key] ?? key.replace(/#.*$/, '');
    if (!values.length) return found;
    const out = [];
    let last = 0;
    for (const m of found.matchAll(HOLE)) {
      out.push(found.slice(last, m.index), m[2] === undefined ? values[m[1]] : form(m[2].split('|'), values[m[1]]));
      last = m.index + m[0].length;
    }
    out.push(found.slice(last));
    return values.some((v) => v !== null && typeof v === 'object') ? out.filter((x) => x !== '') : out.join('');
  }

  /** 日期和時間的寫法。中文的數字前後有空格，和畫面上其他地方一致 */
  function dateText(d, withYear) {
    const [h, m] = [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, '0'));
    if (code === 'zh-TW') return `${withYear ? `${d.getFullYear()} 年 ` : ''}${d.getMonth() + 1} 月 ${d.getDate()} 日 ${h}:${m}`;
    return new Intl.DateTimeFormat(code, { year: withYear ? 'numeric' : undefined, month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  }

  /** 把幾句話接起來。中文和日文的句子中間不用空格 */
  const say = (...parts) => parts.flat().filter(Boolean).join(/^(zh|ja)/.test(code) ? '' : ' ');

  /** 電腦使用的語言裡，第一個有支援的；都沒有就用英文 */
  function detect(list) {
    for (const tag of list) {
      let at;
      try { at = new Intl.Locale(tag).maximize(); } catch { continue; }
      const found = ['zh', 'yue'].includes(at.language) ? (at.script === 'Hant' ? 'zh-TW' : 'zh-CN') : Object.keys(NAMES).find((k) => k.split('-')[0] === at.language);
      if (found) return found;
    }
    return 'en';
  }

  return { NAMES, T, use, each, say, dateText, detect, get code() { return code; }, get words() { return words; } };
})();
const { T } = Lang;
if (typeof module !== 'undefined') module.exports = Lang;
