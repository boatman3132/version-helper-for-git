'use strict';
/* 歷史紀錄的搜尋框、找到的版本，以及在內容裡標出要找的字。真正的搜尋在 core/search.js */

let [findId, findTimer, composing] = [0, null, null];
addEventListener('compositionstart', (e) => { composing = e.target; }, true);
addEventListener('compositionend', () => { composing = null; }, true);
/** 正在用輸入法選字。這時候不能重畫，不然打到一半的字會消失 */
const choosing = () => !!composing?.isConnected;

const searching = () => !!ui.find.trim() && !ui.logFile;

/** 搜尋的字改了，或版本、標籤有變動時，重新找一次 */
function startFind() {
  clearTimeout(findTimer);
  const text = searching() ? ui.find.trim() : '';
  const key = text && JSON.stringify([text, repo.head?.sha, repo.branches.map((b) => b.sha), repo.tags, repo.remote?.behind, repo.remote?.onlyCloud.length]);
  if (ui.findKey === key) return;
  ui.findKey = key;
  if (!text) ui.found = null;
  api.search({ id: ++findId, text });
}
api.on('search', ({ id, named = [], inside = [], ...rest }) => {
  if (!repo || id !== findId) return;
  if (ui.found?.id !== id) ui.found = { id, named: [], inside: [] };
  ui.found.named.push(...named);
  ui.found.inside.push(...inside);
  Object.assign(ui.found, rest);
  if (searching()) drawTimeline();
});
api.on('menu-find', () => {
  if (!idle() || repo.op) return;
  ui.logFile = null;
  go('history');
  const box = document.getElementById('find');
  box?.focus();
  box?.select();
});

/** 只換掉搜尋框下面的部分。輸入框不能重畫，才不會影響正在輸入的字 */
function drawTimeline() {
  const el = document.getElementById('timeline');
  if (el) keepPlace(() => el.replaceWith(timeline()));
}

function findBox() {
  const update = () => { if (!ui.find.trim()) return clearFind(); startFind(); drawTimeline(); lightUp(); };
  const typed = (e) => {
    ui.find = e.target.value;
    clear.classList.toggle('off', !ui.find);
    clearTimeout(findTimer);
    if (!e.isComposing) findTimer = setTimeout(update, ui.find.trim() ? 250 : 0);
  };
  const clear = h('button.icon-btn', { type: 'button', class: ui.find ? '' : 'off', 'aria-label': T`清除搜尋`, title: T`清除搜尋`, onclick: clearFind }, icon('x', 15));
  return h('div.find', { role: 'search' }, icon('search', 16), h('input.input', {
    id: 'find', type: 'text', role: 'searchbox', 'aria-label': T`搜尋歷史紀錄`, value: ui.find, maxlength: 200, spellcheck: 'false', autocomplete: 'off', oninput: typed, oncompositionend: typed,
    onkeydown: (e) => {
      if (e.isComposing) return;
      if (e.key === 'Escape' && ui.find) { e.preventDefault(); clearFind(); }
      if (e.key === 'Enter') { update(); if (ui.found?.id === findId) document.querySelector('.found .commit')?.click(); }
    },
  }), clear);
}
/** 回到路線圖，並停在剛才看的版本 */
function clearFind() {
  ui.find = '';
  ui.jump = ui.sel;
  render();
  showJump();
  document.getElementById('find')?.focus();
}

/* ───────────── 找到的版本 ───────────── */

const lit = (marks) => marks.map(([s, on]) => (on ? h('mark', s) : s));
const DONE = { '+': 'new', '-': 'deleted', '~': 'modified' };

function foundRow(k) {
  const paths = k.why.filter((w) => w.path).map((w) => w.path);
  return h('button.commit.plain', { type: 'button', id: `f-${k.sha}`, class: k.sha === ui.sel ? 'on' : '', onclick: () => pick(k.sha, paths) },
    h('span.commit-title', h('strong', k.subject.length ? lit(k.subject) : T`（沒有說明）`)),
    h('span.commit-meta', k.sha === repo.head?.sha && h('span.here', T`你在這裡`), k.tags.map((t) => h('span.tag', { class: t.on ? 'on' : '' }, icon('tag', 12), t.name)),
      (full() || k.code) && h('span.hash', { class: k.code ? 'on' : '' }, k.sha.slice(0, 7)), h('span', { class: k.dated ? 'on' : '' }, When(k.time)), h('span.author', lit(k.author))),
    k.why.map((w) => h('span.why', w.path && h('span.why-file', { title: w.path }, !w.t && badge(w.kind), h('span', lit(w.name))), w.text && h('span.why-text', w.t && [badge(DONE[w.t]), ' '], lit(w.text)))),
    k.extra > 0 && h('span.why', T`還有 ${k.extra} 個檔案也符合`));
}

/** 找到的版本。名稱這些地方很快就能找完；檔案的內容比較多，會邊看邊列出來 */
function foundPage() {
  const f = ui.found;
  const now = f?.id === findId; // 剛輸入新的字、結果還沒回來時，先留著原本的
  const n = f ? f.named.length + f.inside.length : 0;
  const status = !now || (!n && !f.done) ? T`正在搜尋…` : f.more ? T`符合的太多，只列出最近的版本` : n ? T`找到 ${n} 個版本` : T`沒有找到`;
  const part = (title, list) => list?.length > 0 && [h('h3', title, h('span.num', list.length)), list.map(foundRow)];
  return h('div.found', { id: 'timeline' },
    h('div.files-head', h('strong', { role: 'status' }, status), now && !f.done && f.percent > 0 && h('span.hint', T`已經看了 ${f.percent}% 的檔案內容`), now && f.failed && h('span.hint', T`有些內容太多，沒有全部看完`)),
    h('div.list', { 'data-scroll': 'found', class: now ? '' : 'old' }, part(T`標籤、說明、檔名等`, f?.named), part(T`改過的內容`, f?.inside),
      now && f.done && !n && empty(T`找不到「${ui.find.trim()}」`, T`可以少輸入幾個字，或換個說法。也可以輸入日期，例如「12/24」或「上週」。`, h('p.last', T`圖片、掃描的 PDF、簡報和舊格式的 Word、Excel 檔案，請用檔名找。`))));
}

/** 剛按下的版本，內容還沒讀完之前先顯示已經知道的部分 */
function foundOne(sha) {
  const k = searching() && [...(ui.found?.named ?? []), ...(ui.found?.inside ?? [])].find((x) => x.sha === sha);
  const text = (marks) => marks.map(([s]) => s).join('');
  return k && { sha, time: k.time, subject: text(k.subject), author: text(k.author) };
}

/* ───────────── 在內容裡標出來 ───────────── */

/** 這段文字裡要標出來的範圍 */
function rangesIn(el, words) {
  const s = el.textContent;
  if (!s || s.length > 20000 || !words.some((w) => w.re.test(Words.fold(s)))) return [];
  const nodes = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let [n, at] = [walker.nextNode(), 0]; n; at += n.data.length, n = walker.nextNode()) nodes.push([at, n]);
  const point = (i, end) => { const [at, n] = nodes.findLast(([a]) => (end ? a < i : a <= i)); return [n, i - at]; };
  return Words.find(s, words).map(([a, b]) => { const r = new Range(); r.setStart(...point(a)); r.setEnd(...point(b, true)); return r; });
}

const PLACES = 'h2, .message, .tag > span:not(.icon), .file-name > *, .ln > span, .sheet h3, .sheet th, .sheet td:not(:has(del, ins)), .sheet del, .sheet ins';
/** 右邊的內容裡，把要找的字標出來。用的是瀏覽器內建的標示功能，不會改動畫面上的文字 */
function lightUp() {
  CSS.highlights.delete('found');
  const box = searching() && document.querySelector('.history .detail');
  if (!box) return;
  const words = Words.parse(ui.find);
  const ranges = [...box.querySelectorAll(PLACES)].flatMap((el) => rangesIn(el, words)).slice(0, 3000);
  if (ranges.length) CSS.highlights.set('found', new Highlight(...ranges));
  if (!ui.reveal || !ui.fileDiff) return;
  ui.reveal = false;
  const first = ranges.find((r) => r.startContainer.parentElement.closest('.changed-diff'))?.getBoundingClientRect();
  const view = box.getBoundingClientRect();
  if (first && (first.bottom > view.bottom - 30 || first.top < view.top)) box.scrollTop += first.top - view.top - view.height / 3;
}
