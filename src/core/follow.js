'use strict';
/**
 * 找出只是跟著變的號碼：前面多一頁，目錄的頁碼會全部往後移；前面多一筆參考資料，後面的 [3] 會全部變成 [4]。
 * 這些不是使用者改的，一段一段列出來會蓋過真正的修改，所以只說有幾個。
 *
 * 認得出來的才算，沒有把握的照樣列成修改：
 *  - 目錄：Word 檔看功能變數；PDF 看虛線後面的號碼，而且要像頁碼（不超過總頁數、越來越大），才不會把價目表當成目錄
 *  - 參考資料：先看清單裡同一筆資料的編號從幾號變成幾號，內文也照著變才算。改成引用另一筆資料，還是修改
 */
const AUTO = /(?:\ue003[^\ue004]*\ue004)+/g; // Word 目錄裡的頁碼，由 readParagraphs 標出來
const ENTRY = /^(.*……)\s*(\d{1,4})$/s;
const REFERENCE = /^[[［]\s*(\d{1,3})\s*[\]］]\s*(\S.{9,})$/s;
const CITED = /([[［])\s*(\d{1,3}(?:\s*[,，、–-]\s*\d{1,3})*)\s*([\]］])/g;

/** PDF 的目錄：連續三行以上，號碼像是頁碼。回傳有哪些段落 */
function contents(list, total) {
  const found = new Set();
  let run = [];
  const end = () => {
    const pages = run.map((i) => Number(ENTRY.exec(list[i])[2]));
    if (run.length > 2 && pages.every((n, k) => n > 0 && n <= total && !(n < pages[k - 1]))) for (const i of run) found.add(i);
    run = [];
  };
  list.forEach((s, i) => { if (ENTRY.test(s)) run.push(i); else end(); });
  end();
  return found;
}

/** 參考資料的清單：內容 → 編號。編號要從 1 開始依序增加，才不會把用 [3] 開頭的內文也算進去。偶爾可以少一兩個，可能是沒有讀到 */
function references(list) {
  const chains = [];
  for (const s of list) {
    const m = REFERENCE.exec(s);
    if (!m) continue;
    const item = [m[2].replace(/\s+/g, ''), Number(m[1])];
    const chain = chains.findLast((c) => { const step = item[1] - c.at(-1)[1]; return step > 0 && step < 4; });
    if (chain) chain.push(item); else if (item[1] === 1) chains.push([item]);
  }
  const best = chains.reduce((a, b) => (b.length > a.length ? b : a), []);
  const times = new Map();
  for (const [text] of best) times.set(text, (times.get(text) ?? 0) + 1);
  return new Map(best.filter(([text]) => times.get(text) === 1));
}

/** 把 [3-5] 展開成 [3,4,5]，再換成新的編號 */
const cite = (s, to) => s.replace(CITED, (all, open, inside, close) => {
  const list = inside.split(/\s*[,，、]\s*/).flatMap((part) => {
    const [from, end = from] = part.split(/\s*[–-]\s*/).map(Number);
    return end >= from ? Array.from({ length: end - from + 1 }, (_, i) => from + i) : [from, end];
  });
  return `${open}${list.map((n) => to.get(n) ?? n).sort((p, q) => p - q).join()}${close}`;
});

/**
 * a、b：修改前後的 [內文, …其他部分]，每個部分是一段一段的文字。totals：PDF 各有幾頁，Word 檔沒有。
 * common：對齊兩個清單的方法。
 * 回傳 a 的每一段：只有號碼跟著變的是 { to 變成 b 的哪一段文字, kind }，其他的是 undefined
 */
function followed(a, b, common, totals) {
  const [old, now] = [references(a[0]), references(b[0])];
  const to = new Map([...old].filter(([s]) => now.has(s)).map(([s, n]) => [n, now.get(s)]));
  const shifted = [...to].some(([n, m]) => n !== m);
  return a.map((x, part) => {
    const y = b[part];
    const pages = totals && !part ? [contents(x, totals[0]), contents(y, totals[1])] : [new Set(), new Set()];
    const isPage = (k, s, i) => pages[k].has(i) || s.includes('\ue003');
    if (!shifted && !x.some((s, i) => isPage(0, s, i))) return [];
    const plain = (k) => (s, i) => {
      const t = pages[k].has(i) ? s.replace(ENTRY, '$1\ue003') : s.replace(AUTO, '\ue003');
      return shifted ? cite(t, k ? new Map() : to) : t;
    };
    const out = [];
    for (const [i, j] of common(x.map(plain(0)), y.map(plain(1)))) if (x[i] !== y[j]) out[i] = { to: y[j], kind: isPage(0, x[i], i) ? 'pages' : 'refs' };
    return out;
  });
}

module.exports = { followed };
