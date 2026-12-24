'use strict';
/**
 * 整理要搜尋的字，並標出它在原文的哪裡。核心（search.js）和畫面（app.js）共用這個檔案。
 *
 * 全形和半形、大寫和小寫、臺和台都當成一樣；中文旁邊的空格、數字裡的逗號不算，
 * 所以輸入「版本3」也找得到「版本 3」，輸入「12500」也找得到「12,500」。
 *
 * 日期可以用中文、日文和韓文的寫法，或使用者選的語言（「24 Dec」、「last week」這些，由內建的 Intl 產生）。
 */
const Words = (() => {
  const lang = typeof module === 'undefined' ? Lang : require('./lang');
  const CJK = /[\u2e80-\u9fff\uf900-\ufaff\ud840-\ud8bf\udc00-\udfff]/;
  const GAP = /\s+|(?<=\d),(?=\d{3}(?!\d))/g;
  const widen = (s) => s.normalize('NFKC').toLowerCase().replaceAll('臺', '台');
  const gap = (t, at, m) => (m === ',' || !at || at + m.length === t.length || CJK.test(t[at - 1]) || CJK.test(t[at + m.length]) ? '' : ' ');
  const fold = (s) => { const t = widen(s); return t.replace(GAP, (m, at) => gap(t, at, m)); };

  /* ── 輸入的字 ── */

  const [plus, two, escape] = [(d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), (n) => String(n).padStart(2, '0'), (s) => s.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&')];
  const NEAR = /今天|昨天|前天|[這这本上](?:週|周|[個个]?[禮礼]拜|[個个]?星期)|[這这][個个]月|本月|上[個个]月|上月|今年|去年/;
  const nearOf = (s) => (/天/.test(s) ? ['day', ['今天', '昨天', '前天'].indexOf(s)] : [/年/.test(s) ? 'year' : /月/.test(s) ? 'month' : 'week', /[上去]/.test(s) ? 1 : 0]);
  /** 今天、上週這類說法，從什麼時候到什麼時候（不含）。n：往前幾個 */
  function span([unit, n], now) {
    const today = plus(now, 0);
    const [y, m] = [today.getFullYear(), today.getMonth()];
    if (unit === 'day') return [plus(today, -n), plus(today, 1 - n)];
    if (unit === 'year') return [new Date(y - n, 0, 1), new Date(y - n + 1, 0, 1)];
    if (unit === 'month') return [new Date(y, m - n, 1), new Date(y, m - n + 1, 1)];
    const monday = plus(today, -((today.getDay() + 6) % 7) - 7 * n);
    return [monday, plus(monday, 7)];
  }

  /** 使用者選的語言有哪些日期的說法：「昨天」這類詞、月份的名稱，以及 3/4 是三月四日還是四月三日 */
  const known = {};
  function local() {
    const { code } = lang;
    if (known[code]) return known[code];
    const [near, months] = [new Map(), new Map()];
    const relative = new Intl.RelativeTimeFormat(code, { numeric: 'auto' });
    for (const [unit, last] of [['day', 2], ['week', 1], ['month', 1], ['year', 1]]) for (let n = 0; n <= last; n++) { const s = plain(widen(relative.format(-n, unit))); if (!/\d/.test(s)) for (const x of [s, s.replace(/^(?:la |el |le |l')/, '')]) near.set(x, [unit, n]); }
    // 中文、日文、韓文的月份是數字，不需要名稱
    if (!/^(zh|ja|ko)/.test(code)) for (let m = 1; m <= 12; m++) for (const month of ['short', 'long']) for (const day of [undefined, 'numeric']) {
      const s = widen(new Intl.DateTimeFormat(code, { month, day }).formatToParts(new Date(2024, m - 1, 1)).find((p) => p.type === 'month').value).replace(/\.$/, '');
      months.set(s, m);
    }
    // 泰文和日文的詞中間沒有空格，韓文後面會接助詞；其他語言要是完整的詞才算
    const [a, b] = [/^(zh|ja|th)/.test(code) ? '' : '(?<![\\p{L}\\p{N}])', /^(zh|ja|th|ko)/.test(code) ? '' : '(?![\\p{L}\\p{N}])'];
    const any = (list) => `(${list.sort((x, y) => y.length - x.length).map((s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replaceAll("'", "['’]")).join('|')})`;
    const parts = new Intl.DateTimeFormat(code, { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(2024, 0, 2)).map((p) => (p.type === 'literal' ? p.value.trim() : p.type));
    const [dayFirst, dots] = [parts.indexOf('day') < parts.indexOf('month'), parts.indexOf('year') > 0 && parts.includes('.')];
    const [month, year] = [months.size && `${any([...months.keys()])}(?<!\\d(?=\\d))\\.?`, '(?:,?\\s+(?:del?\\s+)?(\\d{4})(?!\\d))?'];
    const dates = [
      ...(month ? [[`${a}(\\d{1,2})(?:st|nd|rd|th|er|[.º])?\\s*(?:de\\s+)?${month}${year}${b}`, 'dMy'], [`${a}${month}\\s*(\\d{1,2})(?:st|nd|rd|th)?(?!\\d)${year}${b}`, 'Mdy'],
        [`${a}${month}\\s+(?:del?\\s+)?(\\d{4})(?!\\d)`, 'My'], [`${a}${any([...months.keys()].filter((s) => s.length > 3 && !s.includes('.')))}${b}`, 'M']] : []),
      [`${a}${any([...near.keys()])}${b}`, ''],
      ...(parts.indexOf('year') > 0 ? [['(?<![\\d./-])(\\d{1,2})([./-])(\\d{1,2})\\2(\\d{4}|\\d{2})(?![\\d./-])', dayFirst ? 'd-my' : 'm-dy']] : []),
      ...(dayFirst ? [[`(?<![\\d./-])(\\d{1,2})[/${dots ? '.' : ''}](\\d{1,2})${dots ? '\\.?' : ''}(?![\\d./-])`, 'dm']] : []),
    ].map(([source, order]) => [new RegExp(source, 'u'), order]);
    return (known[code] = { near, months, dates });
  }
  const plain = (s) => s.replaceAll('’', "'");
  /** 日期在使用者選的語言裡怎麼寫 */
  function written({ y, m, d }) {
    if (!m || !local().months.size) return [];
    const at = new Date(y ?? 2024, m - 1, d ?? 1); // 2024 年有 2 月 29 日
    const codes = lang.code === 'en' ? ['en', 'en-GB'] : [lang.code]; // 英文有 December 24 和 24 December 兩種順序
    return codes.flatMap((code) => (d ? ['long', 'short', 'numeric'] : ['long']).map((month) => fold(new Intl.DateTimeFormat(code, { year: y && 'numeric', month, day: d && 'numeric' }).format(at))));
  }

  const DATES = [
    [/(?:民[國国]\s*)?(?<!\d)(\d{2,4})\s*[年년]\s*(\d{1,2})\s*[月월](?:\s*(\d{1,2})\s*[日號号일])?/, 'ymd'],
    [/(?<![\d./-])(\d{2,4})(?:([./-])(?=\d{1,2}\2\d{1,2}(?![\d./-])))(\d{1,2})[./-](\d{1,2})/, 'y-md'],
    [/(?<![\d./-])(\d{4})[/-](\d{1,2})(?![\d./-])/, 'ym'],
    [/(?:民[國国]\s*)?(?<!\d)(\d{2,4})\s*[年년]/, 'y'],
    [/(?<!\d)(\d{1,2})\s*[月월]\s*(\d{1,2})\s*[日號号일]/, 'md'],
    [/(?<![\d./-])(\d{1,2})\/(\d{1,2})(?![\d./-])/, 'md'],
    [/(?<!\d)(\d{1,2})\s*[月월](?:份)?/, 'm'],
    [NEAR, ''],
  ];
  /** 日期有很多種寫法，檔名常常寫成 20261224 或 1224 */
  function spellings({ y, m, d }) {
    const all = d ? [`${m}/${d}`, `${two(m)}/${two(d)}`, `${m}-${d}`, `${two(m)}-${two(d)}`, `${m}.${d}`, `${two(m)}.${two(d)}`, `${two(m)}${two(d)}`, `${m}月${d}日`] : m ? [`${m}月`, `${two(m)}月`] : [];
    if (!y) return all;
    const [roc, join] = [y - 1911, (s) => (/月/.test(s) ? '年' : /\D/.exec(s)?.[0] ?? '')];
    return d ? all.flatMap((s) => [y, roc].map((n) => `${n}${join(s)}${s}`)) : m ? [y, roc].flatMap((n) => [`${n}年${m}月`, `${n}/${m}`, `${n}/${two(m)}`, `${n}-${two(m)}`, `${n}${two(m)}`]) : [`${y}年`, `${roc}年`];
  }
  function dateOf(s, order, parts, now) {
    const { near, months } = local();
    if (!order) { const [from, to] = span(near.get(plain(s)) ?? nearOf(s), now); return { texts: [s], when: { from: from / 1000, to: to / 1000 } }; }
    const v = {};
    [...order].forEach((k, i) => { if (parts[i] && k !== '-') v[k.toLowerCase()] = k === 'M' ? months.get(parts[i]) : Number(parts[i]); });
    if (months.size && v.m > 12 && v.d <= 12) [v.m, v.d] = [v.d, v.m]; // 日和月的順序，每個地方的習慣不同
    if (v.y) v.y += v.y < 100 ? 2000 : v.y < 1000 ? 1911 : v.y > 2400 ? -543 : 0; // 三位數是民國年，兩千五百多年是泰國的佛曆
    const ok = !(v.m > 12 || v.d > 31 || v.m === 0 || v.d === 0);
    return { texts: [fold(s), ...(ok ? [...spellings(v), ...written(v)] : [])], when: ok ? v : null };
  }

  /**
   * 把輸入的字拆成要找的項目，每一項都要找到才算。
   * re 用來找文字；when 是日期（在那段時間儲存的也算）；sha 是版本代碼的開頭
   */
  function parse(input, now = new Date()) {
    let rest = widen(String(input ?? '').slice(0, 200));
    const out = [];
    for (const [re, order] of [...local().dates, ...DATES]) for (let m = re.exec(rest); m?.[0]; m = re.exec(rest)) {
      out.push(dateOf(m[0], order, m.slice(1), now));
      rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length).replace(/^的/, '')}`;
    }
    let list = rest.replace(/(?<=\d),(?=\d{3}(?!\d))/g, '').split(/[\s、,;]+/).map((s) => s.replace(/^["'「『《“”]+|["'」』》“”]+$/g, '')).filter(Boolean);
    if (list.length > 1 && list.every((s) => [...s].length === 1 || /^\d+$/.test(s))) list = [fold(list.join(' '))]; // 「第 3 版」要找的是一整句
    if (!list.length && !out.length && rest.trim()) list = [rest.trim()]; // 只輸入標點符號
    for (const s of new Set(list)) out.push({ texts: [fold(s)], sha: /^[0-9a-f]{6,64}$/.test(s) ? s : null });
    return out.slice(0, 10).map(({ texts, when = null, sha = null }) => {
      const whole = when && !when.from; // 日期的前後不能還有數字：找 12/2 時，12/24 不算
      const source = [...new Set(texts)].sort((a, b) => b.length - a.length).map((s) => `${whole ? '(?<!\\d)' : ''}${escape(s)}${whole && /\d$/.test(s) ? '(?!\\d)' : ''}`).join('|');
      return { re: new RegExp(source), all: new RegExp(source, 'g'), when, sha };
    });
  }

  /** 儲存的時間（秒）是不是在要找的日期 */
  function onDate({ when }, time) {
    if (!when) return false;
    if (when.from) return time >= when.from && time < when.to;
    const d = new Date(time * 1000);
    return (!when.y || d.getFullYear() === when.y) && (!when.m || d.getMonth() + 1 === when.m) && (!when.d || d.getDate() === when.d);
  }

  /* ── 標出位置 ── */

  const letters = new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' });
  /** 要找的字在原文的哪些位置：[[開頭, 結尾], …] */
  function find(s, words) {
    let t = '';
    const at = [];
    for (const { segment, index } of letters.segment(s)) for (const c of widen(segment)) { t += c; for (let i = 0; i < c.length; i++) at.push([index, index + segment.length]); }
    let [folded, last] = ['', 0];
    const from = [];
    const keep = (a, b) => { folded += t.slice(a, b); for (let i = a; i < b; i++) from.push(at[i]); };
    for (const m of t.matchAll(GAP)) { keep(last, m.index); if (gap(t, m.index, m[0])) { folded += ' '; from.push(at[m.index]); } last = m.index + m[0].length; }
    keep(last, t.length);
    const spots = words.flatMap((w) => [...folded.matchAll(w.all)].filter((m) => m[0]).map((m) => [from[m.index][0], from[m.index + m[0].length - 1][1]])).sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const [a, b] of spots) { const p = out.at(-1); if (p && a <= p[1]) p[1] = Math.max(p[1], b); else out.push([a, b]); }
    return out;
  }
  /** 切成 [[文字, 是不是要找的字], …]。short：太長時，只留下找到的地方附近 */
  function marks(s, words, short) {
    if (s.length > 4000) for (let i = 0; i < s.length; i += 3500) { const part = s.slice(i, i + 4000); if (words.some((w) => w.re.test(fold(part)))) { s = part; break; } }
    const spots = find(s.slice(0, 4000), words);
    let [from, to] = [0, s.length];
    if (short && s.length > short) {
      from = Math.max(0, (spots[0]?.[0] ?? 0) - Math.floor(short / 4));
      to = Math.min(s.length, from + short);
      from = Math.max(0, to - short);
      if (from && /[\udc00-\udfff]/.test(s[from])) from--;
      if (/[\ud800-\udbff]/.test(s[to - 1])) to--;
    }
    const out = [];
    let last = from;
    for (const [a, b] of spots) { if (b <= from || a >= to) continue; if (a > last) out.push([s.slice(last, a), false]); out.push([s.slice(Math.max(a, from), Math.min(b, to)), true]); last = Math.min(b, to); }
    if (last < to) out.push([s.slice(last, to), false]);
    if (from) out.unshift(['…', false]);
    if (to < s.length) out.push(['…', false]);
    return out;
  }

  return { fold, parse, onDate, find, marks };
})();
if (typeof module !== 'undefined') module.exports = Words;
