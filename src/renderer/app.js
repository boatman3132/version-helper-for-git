'use strict';
/* 畫面主程式：兩種模式共用的部分與簡單模式。搜尋在 find.js，完整 Git 模式多出來的畫面在 full.js */

document.body.classList.add(api.platform);
const $app = document.getElementById('app');
let [BIN, KIND] = [];
Lang.each(() => {
  BIN = api.platform === 'win32' ? T`資源回收筒` : T`垃圾桶`;
  KIND = { new: T`新增#狀態`, modified: T`修改#狀態`, deleted: T`刪除#狀態`, nested: T`略過#狀態` };
});
let mode = 'simple'; // simple 簡單模式、full 完整 Git 模式，由使用者在設定中選擇
const full = () => mode === 'full';
let repo = null;
let recent = [];
let busy = false;
let ui = {};
const resetUi = () => { ui = { page: 'save', off: new Set(), file: null, diff: null, message: '', ref: 'ALL', limit: 200, log: null, logKey: '', sel: null, commit: null, openFile: null, reveal: false, find: '', findKey: '', found: null, from: null, into: null, preview: null, previewKey: '', conflict: null, picks: {},
  side: 'unstaged', amend: null, logFile: null, jump: null, join: 'merge', style: 'no-ff', rebase: null, rebaseKey: '', stash: null, stashFiles: null, reflog: null, reflogKey: '', reflogLimit: 200, step: null }; };
resetUi();

/* ───────────── 與主程式溝通 ───────────── */

const unwrap = (r) => { if (r.ok) return r.data; throw Object.assign(new Error(r.error.message), r.error); };
const call = async (method, args) => unwrap(await api.call(method, args));
const callUpdate = async (action, args) => unwrap(await api.update(action, args));

function setBusy(label, network) {
  busy = !!label;
  document.querySelector('.busy')?.remove();
  if (!label) return;
  document.body.append(h('div.busy', { role: 'status' }, h('div.busy-card', h('div.track', h('i')), h('strong', label), h('span.busy-pct'),
    network && h('p', T`如果瀏覽器跳出登入頁面，請在那裡完成登入。`), network && button(T`取消`, () => api.cancel()))));
}
api.on('progress', (n) => { const el = document.querySelector('.busy-pct'); if (el) el.textContent = `${n}%`; });

const NET = new Set(['clone', 'connectRemote', 'createOnGitHub', 'sync', 'fetchRemotes', 'pull', 'push', 'pushTags', 'dropTag', 'deleteRemoteBranch', 'addRemote', 'setRemoteUrl']);

/**
 * 執行動作：處理忙碌畫面、常見狀況（未儲存、沒有名字…）與錯誤。
 * choose：某些狀況要先問使用者，例如 { REJECTED: 詢問的函式 }；回傳要補上的參數就會再試一次，回傳 null 就停止。
 */
async function act(label, method, args = {}, choose = {}) {
  for (;;) {
    setBusy(label, NET.has(method));
    try {
      const data = await call(method, args);
      setBusy(null);
      if (repo) await refresh();
      return data ?? true;
    } catch (e) {
      setBusy(null);
      if (repo) await refresh();
      if (e.code === 'CANCELLED') { toast(T`已取消`); return null; }
      if (Object.hasOwn(choose, e.code)) {
        const more = await choose[e.code](e);
        if (!more) return null;
        args = { ...args, ...more };
        continue;
      }
      if (e.code === 'DIRTY' && await settleChanges(e.data?.count)) continue;
      if (e.code === 'DIRTY') return null;
      if (e.code === 'IDENTITY') { if (await askIdentity()) continue; return null; }
      if (e.code === 'UNRELATED') {
        if (await ask({ title: T`把兩邊的內容放在一起？`, text: e.message, actions: [CANCEL, { label: T`放在一起`, primary: true, value: true }] })) { args = { ...args, allowUnrelated: true }; continue; }
        return null;
      }
      await showError(e);
      return null;
    }
  }
}

function showError(e) {
  return ask({ title: T`沒有完成`, text: e.message, body: e.detail && h('details.detail', h('summary', T`技術細節（回報問題時可以提供）`), h('pre', e.detail)) });
}

/** 還有沒儲存的修改時，讓使用者決定。回傳 true 代表可以繼續原本的動作 */
async function settleChanges(count) {
  if (full()) return settleFull(count);
  const n = repo.changes.filter((c) => c.kind !== 'nested').length;
  const choice = await ask({
    title: T`有 ${n} 個檔案的修改還沒儲存`,
    text: T`要先處理這些修改，才能繼續。你想怎麼做？`,
    actions: [CANCEL, { label: T`放棄這些修改`, value: 'discard' }, { label: repo.traveling ? T`建立新分支並儲存` : T`先儲存再繼續`, value: 'save', primary: true }],
  });
  if (choice === 'discard') return confirmDiscard(null);
  if (choice !== 'save') return false;
  if (repo.traveling && !(await newBranch())) return false;
  return !!(await act(T`正在儲存…`, 'commit', {}));
}

async function confirmDiscard(paths) {
  const n = paths?.length ?? repo.changes.filter((c) => c.kind !== 'nested').length;
  const yes = await ask({ title: T`放棄 ${n} 個檔案的修改？`, text: T`檔案會回到上次儲存的樣子。被放棄的內容會移到${BIN}，需要時還找得回來。`, actions: [CANCEL, { label: T`放棄修改`, git: 'Discard', danger: true, value: true }], tone: 'warn' });
  if (!yes) return false;
  const r = await act(T`正在還原檔案…`, 'discard', paths ? { paths } : {});
  if (r) toast(T`已放棄 ${r.count} 個檔案的修改`);
  return !!r;
}

/** 名字和電子郵件的欄位，第一次儲存時和設定裡都會用到 */
function whoFields(who, label) {
  const name = h('input.input', { type: 'text', value: who.name, 'aria-label': label, maxlength: 100 });
  const email = h('input.input', { type: 'email', value: who.email, 'aria-label': T`電子郵件`, maxlength: 200 });
  return {
    el: h('div.who', h('div.field', h('label', label), name), h('div.field', h('label', T`電子郵件（可以不填）`), email), h('button', { type: 'submit', hidden: true })), // 有兩個欄位時，要有這個按鈕，按 Enter 才會有反應
    changed: () => name.value.trim() !== (who.name ?? '') || email.value.trim() !== (who.email ?? ''),
    save: () => call('setIdentity', { name: name.value, email: email.value }),
  };
}

async function askIdentity() {
  const who = whoFields((await call('getIdentity')).usual, T`名字`);
  return ask({ title: T`你的名字是？`, text: [T`每個版本都會記下是誰儲存的。`, T`只需要填一次，之後可以在「設定」修改。`], body: who.el, actions: [CANCEL, { label: T`確定`, primary: true, run: who.save }] });
}

/* ───────────── 開啟資料夾 ───────────── */

async function openFolder(dir) {
  if (busy) return;
  dir ??= await call('chooseFolder', { title: T`選擇要管理的資料夾`, button: T`開啟` });
  if (!dir) return;
  try {
    const info = await call('inspect', { dir });
    let next;
    if (info.isRepo) next = await call('open', { dir });
    else if (info.parent) {
      const name = info.parent.split(/[\\/]/).pop();
      const v = await ask({ title: T`這個資料夾屬於「${name}」`, text: T`「${name}」已經在管理版本了，裡面也包含你選的這個資料夾。`, actions: [CANCEL, { label: T`開啟「${name}」`, primary: true, value: true }] });
      if (!v) return;
      next = await call('open', { dir: info.parent });
    } else next = await startTracking(info.dir);
    if (!next) return;
    const { recovered, ...state } = next;
    resetUi();
    repo = state;
    render();
    if (recovered?.length) await ask({ title: T`找回了上次沒有處理完的檔案`, text: T`上次有個動作做到一半就中斷了。當時的檔案已經放在專案裡的「${recovered[0]}」資料夾，請確認後再決定要不要留下。` });
  } catch (e) {
    await showError(e);
    if (!repo) await welcome();
  }
}

async function startTracking(dir) {
  const name = dir.split(/[\\/]/).pop();
  const v = await ask({
    title: T`開始管理「${name}」的版本？`,
    text: [T`之後你可以隨時儲存版本、回到過去，或另開分支嘗試新想法。`, T`這個動作不會更動你現有的任何檔案。`],
    actions: [CANCEL, { label: T`開始管理`, git: 'git init', primary: true, value: true }],
  });
  if (!v) return null;
  try { return await call('init', { dir }); } catch (e) {
    if (e.code !== 'BIG_FOLDER') throw e;
    const go = await ask({ title: T`確定要用這個資料夾嗎？`, text: e.message, tone: 'warn', actions: [CANCEL, { label: T`還是要用`, value: true }] });
    return go ? call('init', { dir, force: true }) : null;
  }
}

async function cloneRepo() {
  let url;
  const ok = await askText({ title: T`從雲端下載專案`, text: T`貼上專案的網址，例如 GitHub 頁面上方的網址。`, label: T`專案網址`, action: T`選擇存放位置`, run: async (v) => { url = v.trim(); if (!url) throw new Error(T`請貼上網址。`); } });
  if (!ok) return;
  const parent = await call('chooseFolder', { title: T`要把專案放在哪個資料夾裡？`, button: T`下載到這裡` });
  if (!parent) return;
  const r = await act(T`正在從雲端下載…`, 'clone', { url, parent });
  if (r?.dir) await openFolder(r.dir);
}

async function welcome() {
  await call('close');
  repo = null;
  resetUi();
  const b = await call('boot');
  speak(b);
  mode = b.mode;
  recent = b.recent;
  fresh = b.update;
  render();
  if (b.updated) toast(T`已更新到 ${b.updated} 版`);
  if (b.open) {
    await openFolder(b.open);
    if (repo && b.message) { ui.message = b.message; render(); } // 更新前打到一半的說明
  } else if (b.settings) openSettings();
  setInterval(askUpdate, 300);
}

/* ───────────── 更新狀態 ───────────── */

async function refresh(quiet = false) {
  if (!repo) return;
  try {
    const next = await call('state');
    if (!next.isRepo) { await welcome(); return; }
    const changed = JSON.stringify(next) !== JSON.stringify(repo);
    repo = next;
    if (full() !== !!next.files) useMode(next.files ? 'full' : 'simple');
    if (changed || !quiet) render();
  } catch (e) {
    if (['NO_FOLDER', 'OWNER'].includes(e.code)) { await welcome(); await showError(e); }
  }
}
const free = () => !busy && !document.querySelector('dialog, .menu');
const idle = () => repo && free() && !choosing();
setInterval(() => { if (idle() && document.hasFocus()) refresh(true); }, 2500);
api.on('focus', () => { if (idle()) refresh(true); });
api.on('open-folder', (dir) => openFolder(dir));
api.on('menu-open', () => openFolder());
api.on('menu-settings', () => openSettings());
addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('dragging'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dragging'); });
addEventListener('drop', (e) => {
  e.preventDefault();
  document.body.classList.remove('dragging');
  const f = e.dataTransfer.files[0];
  if (f) openFolder(api.pathOf(f));
});

/* ───────────── 更新到新版本 ───────────── */

let fresh = { status: 'none' }; // 有沒有新版本，由主程式通知
const freshText = () => ({ found: T`有新版本 ${fresh.version}`, downloading: fresh.percent < 100 ? T`正在下載新版 ${fresh.percent}%` : T`正在準備新版本`, ready: T`新版本準備好了`, failed: T`更新沒有完成` })[fresh.status];

/** 有新版本時的提示：在左下角，開始畫面則是在「設定」旁邊 */
function updateNotice() {
  const text = freshText();
  if (!text) return '';
  return repo ? h('button.nav.update', { type: 'button', id: 'update', onclick: openUpdate }, icon('pull', 19), h('span.nav-text', text)) : button(text, openUpdate, { ico: 'pull', id: 'update' });
}
api.on('update', (next) => {
  const same = next.status === fresh.status;
  fresh = next;
  const text = same && document.querySelector('#update > span:last-child');
  if (text) text.textContent = freshText(); else document.getElementById('update-slot')?.replaceChildren(updateNotice());
});

let touched = 0; // 上一次動滑鼠或鍵盤的時間
for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(e, () => { touched = Date.now(); }, { capture: true, passive: true });
/** 打開 App 時有新版本，就主動詢問。使用者正在做別的事的話，等停下來再問，才不會打斷，或剛好按到突然出現的按鈕 */
function askUpdate() {
  if (!fresh.ask || Date.now() - touched < 1500 || !free() || repo?.op) return;
  const typing = document.activeElement?.selectionStart != null && document.activeElement.value;
  if (!typing) openUpdate();
}

let [CANNOT_UPDATE, NOT_NOW, PREFER, MODES] = [];
Lang.each(() => {
  CANNOT_UPDATE = {
    moved: T`這個 App 不是從「應用程式」打開的，所以沒辦法自動更新。請到下載頁下載新版，打開後拖到「應用程式」，之後都從那裡打開。`,
    permission: T`這個電腦帳號沒有權限更換 App，所以沒辦法自動更新。請到下載頁下載新版，或請管理這台電腦的人幫忙安裝。`,
    failed: T`上次自動更新沒有成功。請到下載頁下載新版，安裝一次就好。`,
  };
  NOT_NOW = { label: T`先不要`, cancel: true, value: null };
  PREFER = { ask: [T`先問我要不要更新`, T`有新版本時會先問你`], auto: [T`自動更新`, T`有新版本時會自動更新`], off: [T`不要檢查`, T`不會再檢查有沒有新版本`] };
  MODES = { simple: T`簡單模式`, full: T`完整 Git 模式` };
});

async function openUpdate() {
  if (!free()) return;
  const u = fresh;
  fresh = { ...fresh, ask: false };
  callUpdate('asked');
  const notes = u.notes?.length > 0 && h('details.notes', h('summary', T`這個版本改了什麼`), u.notes.map((n) => h({ '#': 'h3', '-': 'p.item' }[n.t] ?? 'p', n.text)));
  if (u.status === 'found' && u.blocked) {
    const go = await ask({ title: T`有新版本 ${u.version}`, text: [T`你現在用的是 ${u.current} 版。`, CANNOT_UPDATE[u.blocked]], body: notes, actions: [NOT_NOW, { label: T`打開下載頁`, primary: true, value: true }] });
    await callUpdate(go ? 'page' : 'later');
  } else if (u.status === 'found') {
    const always = h('input', { type: 'checkbox' });
    const go = await ask({
      title: T`有新版本 ${u.version}`,
      text: [T`你現在用的是 ${u.current} 版。要讓 App 自動更新嗎？`, T`會下載大約 ${Math.ceil(u.size / 1e6)} MB，下載時可以繼續使用。你的檔案、版本紀錄和設定都不會改變。`],
      body: [notes, u.prefer !== 'auto' && h('label.check', always, T`以後有新版本時自動更新，不用再問我`)],
      actions: [NOT_NOW, { label: T`更新`, primary: true, value: true }],
    });
    await callUpdate(go ? 'accept' : 'later', { always: always.checked });
  } else if (u.status === 'downloading') {
    const stop = await ask({ title: T`正在下載新版本 ${u.version}`, text: T`下載時可以繼續使用，好了會通知你。`, actions: [{ label: T`取消下載`, value: true }, { label: T`繼續下載`, primary: true, cancel: true, value: null }] });
    if (stop) await callUpdate('cancel');
  } else if (u.status === 'failed') {
    if (await ask({ title: T`更新沒有完成`, text: u.message, actions: [NOT_NOW, { label: T`再試一次`, primary: true, value: true }] })) await callUpdate('accept');
  } else if (u.status === 'ready') {
    const go = await ask({ title: T`新版本 ${u.version} 準備好了`, text: T`App 會關閉，換成新版後再自動打開，通常不到一分鐘。`, body: notes, actions: [{ label: T`下次打開時再更新`, cancel: true, value: null }, { label: T`重新開啟並更新`, primary: true, value: true }] });
    if (!go) return;
    setBusy(T`正在換上新版本…`);
    try { await callUpdate('install', { message: ui.amend ? '' : ui.message }); } catch (e) {
      setBusy(null);
      fresh = await callUpdate('state');
      render();
      if (fresh.blocked) openUpdate(); else showError(e);
    }
  }
}

/** 設定裡的「更新」 */
function updateFields() {
  const says = h('span', T`目前是 ${fresh.current} 版`);
  const check = button(T`檢查更新`, async () => {
    if (freshText()) { check.closest('dialog').dispatchEvent(new Event('cancel', { cancelable: true })); return openUpdate(); }
    check.disabled = true;
    says.textContent = T`正在檢查…`;
    try {
      fresh = await callUpdate('check');
      says.textContent = freshText() ?? T`${fresh.current} 已經是最新的版本`;
      if (freshText()) check.querySelector('span').textContent = T`看看新版本`;
    } catch (e) { says.textContent = e.message; }
    check.disabled = false;
  });
  if (freshText()) { says.textContent = T`目前是 ${fresh.current} 版，${freshText()}`; check.querySelector('span').textContent = T`看看新版本`; }
  const pick = h('select.input', { id: 'prefer' }, Object.entries(PREFER).map(([value, [text]]) => h('option', { value, selected: value === fresh.prefer }, text)));
  return {
    el: h('div', h('div.setting', says, check), h('div.setting', h('label', { for: 'prefer' }, T`有新版本時`), pick), h('p.hint', T`每天會到 GitHub 查有沒有新版本，只讀取版本資訊，不會送出你的資料。`)),
    async save() {
      if (pick.value === fresh.prefer) return null;
      await callUpdate('setPrefer', { value: pick.value });
      return PREFER[pick.value][1];
    },
  };
}

/* ───────────── 設定 ───────────── */

function speak({ lang, words }) {
  Lang.use(lang, words);
  document.documentElement.lang = lang;
  document.title = T`版本小幫手 for Git`;
}
/** 換成另一種語言，不用重新打開 App。留在同一頁，但內容要重新讀取，因為裡面也有文字 */
async function setLang(lang) {
  const b = await call('setLang', { lang });
  speak(b);
  fresh = { ...fresh, ...b.update };
  const { page } = ui;
  useMode(mode);
  ui.page = page;
  if (repo) await refresh(); else render();
}
const langMenu = (e) => menu(e.currentTarget, Object.entries(Lang.NAMES).map(([lang, name]) => ({ label: name, lang, checked: lang === Lang.code, run: () => lang !== Lang.code && setLang(lang).catch(showError) })));

async function openSettings() {
  const blocked = () => busy || document.querySelector('dialog');
  if (blocked()) return;
  let id;
  try { id = await call('getIdentity'); } catch (e) { return showError(e); }
  if (blocked()) return; // 等待的時候，可能已經打開了別的視窗
  const who = whoFields(id.usual, T`你的名字`);
  const own = [id.project.name && T`名字「${id.project.name}」`, id.project.email && T`電子郵件「${id.project.email}」`].filter(Boolean).join(T`和#連接兩個項目`);
  const news = [];
  const update = updateFields();
  const before = mode;
  let [choice, saved] = [mode, null];
  const lang = h('select.input', { id: 'lang', lang: Lang.code, onchange: () => { lang.lang = lang.value; } }, Object.entries(Lang.NAMES).map(([value, name]) => h('option', { value, lang: value, selected: value === Lang.code }, name)));
  const parts = (...list) => h('span.radio-more', list.map(([t, git]) => h('span.chip', t, small(git, t))));
  const ok = await ask({
    title: T`設定`, tone: 'wide',
    body: h('div', h('div.setting', h('label.lang', { for: 'lang' }, icon('globe', 17), term(T`語言`, 'Language')), lang), who.el, h('p.hint', T`會記在之後儲存的版本上，以前的版本不會改變。`),
      id.shared && h('p.hint', T`現在用的是這台電腦的 Git 設定，在這裡修改只會影響這個 App。`),
      own && h('p.hint', T`目前的專案另外指定了${own}，在這個專案裡會優先使用。`),
      h('h3', T`使用模式`), radioCards('mode', [
      { value: 'simple', title: MODES.simple, text: T`只留下最常用的功能，不需要懂 Git 也能用。`, more: parts([T`儲存版本`], [T`回到過去`], [T`分支與合併`], [T`雲端備份`]) },
      { value: 'full', title: MODES.full, text: T`給熟悉 Git 的人。包含簡單模式的全部功能，再加上：`, more: parts([T`暫存區`, 'Stage'], [T`修改提交`, 'Amend'], [T`暫時收起`, 'Stash'], [T`重排`, 'Rebase'], [T`套用`, 'Cherry-pick'], [T`抵銷`, 'Revert'], [T`退回`, 'Reset'], [T`操作紀錄`, 'Reflog'], [T`抓取、拉取、推送`, 'Fetch / Pull / Push'], [T`逐行追溯`, 'Blame']) },
    ], mode, (v) => { choice = v; }), h('p.hint', T`兩種模式用的是同一份紀錄，隨時可以切換，不會影響你的檔案。`),
      h('h3', T`更新#標題`), update.el),
    actions: [CANCEL, { label: T`套用#按鈕`, primary: true, run: async () => { if (who.changed()) saved = await who.save(); await call('setMode', { mode: choice }); if (lang.value !== Lang.code) { await setLang(lang.value); news.push(T`語言已改成${Lang.NAMES[Lang.code]}`); } const told = await update.save(); if (told) news.push(told); } }],
  });
  if (!ok) return;
  if (choice !== mode) { if (repo) await refresh(); else { useMode(choice); render(); } }
  if (choice !== before) news.unshift(T`已切換到${MODES[mode]}`);
  if (saved) news.push(saved.name === id.usual.name ? T`電子郵件已更新` : T`名字已改成「${saved.name}」`);
  if (news.length) toast(news.join(T`，#連接兩件事`));
}

/** 換一套畫面，但留在同一個專案；輸入到一半的說明也保留 */
function useMode(next) {
  if (ui.amend) stopAmend();
  const { message } = ui;
  mode = next;
  resetUi();
  ui.message = message;
}

/* ───────────── 共用動作 ───────────── */

const colors = () => Graph.branchColors(repo.branches.map((b) => b.name));
const go = (page) => {
  ui.page = page;
  ui.reflogKey = '';
  if (page === 'history' && repo.traveling && !ui.sel && !searching() && !ui.logFile) { ui.jump = repo.head.sha; pick(repo.head.sha); showJump(); } else render();
};

async function newBranch(sha, hint) {
  const r = await askText({
    title: T`建立新分支`, text: hint ?? T`分支就像一份平行的草稿。你可以放心嘗試，不會影響原本的內容，滿意了再合併回去。`,
    label: T`分支名稱`, action: T`建立並切換過去`, git: 'Branch',
    run: async (name) => {
      try { return await call('createBranch', { name, sha }); } catch (e) { if (e.code !== 'DIRTY') throw e; return { dirty: name, count: e.data?.count }; }
    },
  });
  if (r?.dirty) {
    if (!(await settleChanges(r.count))) return null;
    const again = await act(T`正在建立分支…`, 'createBranch', { name: r.dirty, sha });
    if (again) toast(T`已建立並切換到「${again.name}」`);
    return again;
  }
  if (r) { await refresh(); toast(T`已建立並切換到「${r.name}」`); }
  return r;
}

async function switchTo(name) {
  const r = await act(T`正在切換…`, 'switchBranch', { name });
  if (r) toast(T`已切換到「${name}」，資料夾裡的檔案也跟著換好了`);
}

async function travelTo(c) {
  const r = await act(T`正在轉移…`, 'travel', { sha: c.sha });
  if (r) toast(r.branch ? T`已切換到「${r.branch}」` : T`資料夾已經變成「${c.subject}」當時的樣子`);
}

async function backToLatest() {
  const name = repo.returnBranch;
  if (await act(T`正在回到最新版本…`, 'returnToLatest')) { toast(T`已回到「${name}」的最新版本`); return true; }
  return false;
}

async function restore(c) {
  const v = await ask({ title: T`恢復成這個版本？`, text: [T`檔案會變回「${c.subject}」（${when(c.time)}）的樣子，並記成一個新版本。`, T`後來儲存過的版本都還在，隨時可以再換回來。`], actions: [CANCEL, { label: T`恢復`, git: 'Restore', primary: true, value: true }] });
  if (!v) return;
  if (repo.traveling && !(await backToLatest())) return;
  if (await act(T`正在恢復…`, 'restoreVersion', { sha: c.sha })) toast(T`已恢復，並記成一個新版本`);
}

async function undoLast() {
  const merge = repo.head.isMerge;
  const v = await ask({
    title: merge ? T`取消剛剛的合併？` : T`取消上一次提交？`,
    text: merge ? T`檔案會回到合併之前的樣子。另一個分支不受影響。如果合併時你選過要保留哪一份，那些選擇會消失。` : T`「${repo.head.subject}」這個版本會被收回，檔案內容不會改變，你可以重新儲存。`,
    actions: [CANCEL, { label: merge ? T`取消合併` : T`取消提交`, git: 'Undo', primary: true, value: true }],
  });
  if (!v) return;
  const r = await act(T`正在取消…`, 'undoCommit');
  if (!r) return;
  if (r.message) ui.message = r.message;
  ui.page = r.merge ? ui.page : 'save';
  render();
  toast(r.merge ? T`已取消合併` : T`已取消，檔案內容都還在`);
}

async function syncNow() {
  const r = await act(T`正在和雲端同步…`, 'sync');
  if (!r) return;
  if (r.conflict) return toast(T`雲端和你都改了同一個地方，請選擇要保留哪一份`);
  toastTags(r.uploaded || r.downloaded ? T`同步完成：上傳 ${r.uploaded} 個、下載 ${r.downloaded} 個版本` : r.tags.changed ? T`同步完成，標籤也更新了` : r.tags.clash.length || r.tags.refused.length ? T`同步完成` : T`已經是最新的了`, r.tags);
}

/** 標籤自動刪除的（removed：別的電腦刪掉的；again：在這裡刪過，又被別的電腦傳上來的）、沒有更新的（clash：和雲端同名；refused：雲端不允許），接在原本的提示後面一起說明 */
function toastTags(text, { removed = [], again = [], clash = [], refused = [] } = {}) {
  const names = (list) => { const some = list.slice(0, 3).map((n) => T`「${n}」`).join(T`、`); return list.length > 3 ? T`${some}等 ${list.length} 個` : some; };
  const tags = (list) => [names(list.map((t) => t.name)), list.length];
  const gone = [...removed, ...again];
  toast([text, removed.length > 0 && T('標籤{0}在雲端上已經刪除，這裡也一起刪除了', ...tags(removed)), again.length > 0 && T('標籤{0}又從別的電腦傳上雲端，已經再刪除一次', ...tags(again)), clash.length > 0 && T('雲端上已經有同名的標籤{0}，標示的是別的版本，所以這裡的沒有上傳', names(clash), clash.length), refused.length > 0 && T('雲端不允許刪除標籤{0}，所以雲端上的還在', names(refused), refused.length)].filter(Boolean).join(T`。`),
    gone.length > 0 && { label: T`救回來`, run: async () => { for (const t of gone) if (!(await act(T`正在復原…`, 'undeleteTag', t))) return; toast(T('已救回標籤{0}', ...tags(gone))); } });
}

/* ───────────── 畫面 ───────────── */

function render() {
  if (repo?.op) ui.page = 'op'; else if (ui.page === 'op') ui.page = 'history';
  keepPlace(() => $app.replaceChildren(repo ? shell() : welcomePage()));
  lightUp();
}
/** 換掉畫面之後，捲動的位置和正在輸入的地方都留在原處 */
function keepPlace(draw) {
  const active = document.activeElement;
  const focus = active?.id && { id: active.id, a: active.selectionStart, b: active.selectionEnd };
  const scrolls = [...document.querySelectorAll('[data-scroll]')].map((e) => [e.dataset.scroll, e.scrollTop]);
  draw();
  for (const [k, top] of scrolls) { const e = document.querySelector(`[data-scroll="${k}"]`); if (e) e.scrollTop = top; }
  if (focus && !active.isConnected) { const e = document.getElementById(focus.id); e?.focus({ preventScroll: true }); if (e?.setSelectionRange && focus.a != null) e.setSelectionRange(focus.a, focus.b); }
}

function welcomePage() {
  return h('main.welcome',
    h('div.drag-region'),
    h('div.welcome-inner',
      h('div.logo', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      h('h1', T`選一個資料夾，開始管理版本`),
      h('p.lead', T`儲存每一個階段的成果，隨時回到過去，也能另開分支放心嘗試。`),
      h('button.drop', { type: 'button', onclick: () => openFolder() }, icon('folder', 34), h('strong', T`選擇資料夾`), h('span', T`也可以直接把資料夾拖進來`)),
      h('div.row', button(T`從雲端下載專案`, cloneRepo, { ico: 'cloud', git: 'Clone', kind: 'quiet' }), button(T`設定`, openSettings, { ico: 'gear', kind: 'quiet', id: 'settings' }), button(Lang.NAMES[Lang.code], langMenu, { ico: 'globe', kind: 'quiet', id: 'lang-menu', title: 'Language' }), h('div', { id: 'update-slot' }, updateNotice())),
      recent.length > 0 && h('section.recent', h('h2', T`最近開啟`), recent.map((r) => h('div.recent-row',
        h('button', { type: 'button', onclick: () => openFolder(r.dir) }, icon('folder'), h('strong', r.name), h('span.path', r.dir)),
        h('button.icon-btn', { type: 'button', 'aria-label': T`從清單移除 ${r.name}`, title: T`從清單移除（不會刪除檔案）`, onclick: async () => { await call('forgetRecent', { dir: r.dir }); recent = recent.filter((x) => x !== r); render(); } }, icon('x', 15)))))));
}

function shell() {
  const n = repo.changes.filter((c) => c.kind !== 'nested').length;
  const nav = full() ? fullNav() : [
    ['save', 'save', T`儲存版本`, 'Commit', n || null],
    ['history', 'history', T`歷史紀錄`, 'Log', null],
    ['branches', 'branch', T`分支`, 'Branch', repo.branches.length > 1 ? repo.branches.length : null],
    ['cloud', 'cloud', T`雲端備份`, 'Remote', waiting(repo.remote) || null],
  ];
  const c = colors();
  const here = repo.branch ?? repo.returnBranch;
  const pages = { save: savePage, history: historyPage, branches: branchPage, cloud: cloudPage, op: opPage, ...(full() ? FULL_PAGES : {}) };
  const working = repo.op && !repo.branch; // 重排進行中，暫時不在任何分支上
  return h('div.shell', { class: mode, style: { '--line': repo.traveling ? '#6b7683' : c[repo.branch ?? repo.op?.branch] ?? Graph.COLORS[0] } },
    h('aside.side',
      h('div.drag-region'),
      h('button.project', { type: 'button', id: 'project', onclick: (e) => menu(e.currentTarget, [
        { label: api.platform === 'darwin' ? T`在 Finder 中顯示` : T`在檔案總管中顯示`, run: () => call('reveal', {}).catch(showError) },
        { label: T`開啟其他資料夾…`, run: () => openFolder() }, { label: T`回到開始畫面`, run: welcome }, '-',
        { label: T`已忽略的檔案…`, git: '.gitignore', run: showIgnored }]) }, icon('folder'), h('strong', repo.name), icon('down', 14)),
      h('nav', nav.map(([id, ico, label, git, badge]) => h('button.nav', { type: 'button', id: `nav-${id}`, class: ui.page === id ? 'on' : '', 'aria-current': ui.page === id ? 'page' : null, disabled: !!repo.op, onclick: () => go(id) },
        icon(ico, 19), h('span.nav-text', term(label, git)), badge && h('span.badge', badge)))),
      h('span.grow'),
      h('div', { id: 'update-slot' }, updateNotice()),
      h('button.nav.settings', { type: 'button', id: 'settings', onclick: openSettings }, icon('gear', 19), h('span.nav-text', h('span', T`設定`), h('span.term', MODES[mode])))),
    h('div.main',
      h('header.top',
        h('button.station', { type: 'button', id: 'station', disabled: !!repo.op, onclick: (e) => menu(e.currentTarget, [
          ...repo.branches.map((b) => ({ label: b.name, color: c[b.name], checked: b.name === repo.branch, run: () => b.name !== repo.branch && switchTo(b.name) })), '-',
          { label: T`建立新分支…`, disabled: !repo.head, run: () => newBranch() }]) },
          h('span.station-dot'), h('span.station-text', h('small', working ? T`正在重排分支` : repo.traveling ? T`你正在看舊版本` : T`你現在在分支`), h('strong', working ? repo.op.branch ?? T`（沒有名稱）` : repo.traveling ? When(repo.head.time) : repo.branch)), icon('down', 14)),
        h('span.grow'),
        !repo.op && button(T`建立新分支`, () => newBranch(), { ico: 'plus', git: 'Branch', disabled: !repo.head, title: repo.head ? null : T`先儲存第一個版本，才能建立分支` }),
        full() ? remoteTools() : repo.remote && !repo.op && button(waiting(repo.remote) ? T`同步` : T`已同步`, syncNow, { ico: 'cloud', git: 'Sync', disabled: repo.traveling || !repo.head, kind: waiting(repo.remote) ? 'line' : '' })),
      repo.traveling && h('div.banner', icon('history'), h('p', h('strong', T`資料夾現在是「${repo.head.subject}」當時的樣子。`), ' ', T`看完後記得回到「${here}」的最新版本。`),
        h('div.row', full() && [button(T`從這裡建立分支`, () => newBranch(repo.head.sha, T`從這個舊版本開始一條新的分支，不會影響其他分支。`)), button(T`恢復成這個版本`, () => restore(repo.head))],
          button(T`回到最新版本`, backToLatest, { ico: 'back', kind: 'primary' }))),
      repo.otherOp && h('div.banner.warn', icon('warn'), h('p', h('strong', T`這個專案有其他 Git 工具做到一半的動作。`), ' ', T`請先用原本的工具完成它，再回來使用。`)),
      pages[ui.page]()));
}

/** 還有幾個版本和標籤沒有同步 */
const waiting = (r) => (r ? r.ahead + r.behind + (r.tags ?? 0) : 0);
const empty = (title, text, ...more) => h('div.empty', h('h2', title), text && h('p', text), ...more);
const fileName = (p) => { const i = p.lastIndexOf('/'); return h('span.file-name', h('strong', p.slice(i + 1)), i > 0 && h('small', p.slice(0, i))); };
const badge = (k) => h('span.kind', { class: k }, KIND[k]);

/* ── 儲存版本 ── */

function savePage() {
  const list = repo.changes;
  const can = list.filter((c) => c.kind !== 'nested');
  for (const p of ui.off) if (!can.some((c) => c.path === p)) ui.off.delete(p);
  if (!list.length) {
    return h('main.page', empty(repo.head ? T`所有修改都已經儲存` : T`這個資料夾是空的`, repo.head ? T`用平常的方式編輯資料夾裡的檔案，修改過的檔案會自動出現在這裡。` : T`放一些檔案進去，它們會自動出現在這裡。`,
      h('div.row', button(T`打開資料夾`, () => call('reveal', {}).catch(showError), { ico: 'folder' }), repo.head && !repo.traveling && button(T`取消上一次提交`, undoLast, { ico: 'back', git: 'Undo' })),
      repo.head && h('p.last', T`上一個版本：${h('strong', repo.head.subject)}，${when(repo.head.time)}`)));
  }
  if (!list.some((c) => c.path === ui.file)) ui.file = can[0]?.path ?? null;
  const chosen = can.filter((c) => !ui.off.has(c.path));
  const file = list.find((c) => c.path === ui.file);
  const big = chosen.filter((c) => c.size > 100 * 1048576);
  loadDiff(file);

  return h('main.page.split',
    h('section.files',
      h('div.files-head',
        h('label.check', h('input', { type: 'checkbox', id: 'all', checked: chosen.length === can.length && can.length > 0, indeterminate: chosen.length > 0 && chosen.length < can.length, onchange: () => { ui.off = chosen.length === can.length ? new Set(can.map((c) => c.path)) : new Set(); render(); } }), h('strong', T`${can.length} 個檔案有修改`)),
        can.length > 0 && h('button.link', { type: 'button', onclick: () => confirmDiscard(chosen.map((c) => c.path)), disabled: !chosen.length }, T`放棄修改`)),
      h('div.list', { 'data-scroll': 'files' }, list.slice(0, 1000).map((c) => h('div.file', { class: c.path === ui.file ? 'on' : '' },
        h('input', { type: 'checkbox', 'aria-label': T`儲存 ${c.path}`, checked: c.kind !== 'nested' && !ui.off.has(c.path), disabled: c.kind === 'nested', onchange: (e) => { e.target.checked ? ui.off.delete(c.path) : ui.off.add(c.path); render(); } }),
        h('button.file-main', { type: 'button', onclick: () => { ui.file = c.path; render(); } }, fileName(c.path.replace(/\/$/, '')), badge(c.kind)),
        c.kind !== 'nested' && h('button.icon-btn', { type: 'button', 'aria-label': T`${c.path} 的更多選項`, onclick: (e) => fileMenu(e.currentTarget, c) }, icon('more', 16)))),
        list.length > 1000 && h('p.hint', T`另外還有 ${list.length - 1000} 個檔案，也會一起儲存。`)),
      repo.traveling
        ? h('div.composer', h('p', T`你正在看舊版本，要先建立分支才能儲存這些修改。`), button(T`建立新分支`, () => newBranch(), { kind: 'primary', ico: 'plus' }))
        : h('form.composer', { onsubmit: async (e) => {
          e.preventDefault();
          if (busy || !chosen.length) return;
          const r = await act(T`正在儲存…`, 'commit', { message: ui.message, paths: chosen.map((c) => c.path) });
          if (r) { ui.message = ''; ui.off = new Set(); render(); toast(T`已儲存 ${r.count} 個檔案的版本`, { label: T`取消這次提交`, run: undoLast }); }
        } },
        h('label', { for: 'message' }, T`這次改了什麼？`, h('span.hint', T`可以不填，會自動產生說明`)),
        h('textarea.input', { id: 'message', rows: 2, maxlength: 2000, value: ui.message, oninput: (e) => { ui.message = e.target.value; } }),
        big.length > 0 && h('p.note', T`「${big[0].path}」超過 100 MB，之後會無法上傳到 GitHub。可以在檔案的選單中忽略它。`),
        h('button.btn.primary.wide', { type: 'submit', id: 'commit', disabled: !chosen.length || repo.otherOp }, icon('save', 17), term(chosen.length === can.length ? T`儲存這個版本` : T`儲存選取的 ${chosen.length} 個檔案`, T`提交 Commit`)))),
    h('section.viewer', file && h('div.viewer-head', fileName(file.path), badge(file.kind)), h('div.viewer-body', { 'data-scroll': 'diff' },
      file?.kind === 'nested' ? empty(T`這裡面有另一個獨立的專案`, T`它有自己的版本紀錄，所以不會一起儲存。要管理它，請另外開啟那個資料夾。`) : ui.diff?.key === diffKey(file) ? diffView(ui.diff.data) : h('p.loading', T`讀取中…`))));
}

function fileMenu(anchor, c) {
  const ext = /[^/]\.([^./]+)$/.exec(c.path)?.[1];
  const dir = c.path.includes('/') && c.path.slice(0, c.path.lastIndexOf('/'));
  const ignore = (scope) => async () => { if (await act(T`正在忽略…`, 'ignore', { path: c.path, scope })) toast(T`已忽略。可以從左上角專案選單的「已忽略的檔案」復原`); };
  menu(anchor, [
    c.kind !== 'deleted' && { label: T`顯示檔案位置`, run: () => call('revealIn', { path: c.path }) },
    { label: T`放棄這個檔案的修改…`, danger: true, run: () => confirmDiscard([c.path]) },
    ...(c.kind === 'new' ? ['-', { label: T`忽略這個檔案`, run: ignore('file') }, ext && { label: T`忽略所有 .${ext} 檔案`, run: ignore('ext') }, dir && { label: T`忽略整個「${dir}」資料夾`, run: ignore('folder') }] : []),
  ]);
}

async function showIgnored() {
  const rules = await call('getIgnored');
  const list = h('div.rules');
  const draw = () => list.replaceChildren(...(rules.length ? rules.map((r) => h('div.rule', h('span', r), button(T`取消忽略`, async () => { await call('unignore', { rule: r }); rules.splice(rules.indexOf(r), 1); draw(); }))) : [h('p.hint', T`目前沒有忽略任何檔案。`)]));
  draw();
  await ask({ title: T`已忽略的檔案`, text: T`符合這些名稱的檔案不會出現在修改清單，也不會存進版本。* 代表任何名稱。`, body: list, actions: [{ label: T`完成`, primary: true, cancel: true, value: true }] });
  refresh();
}

/** side：完整 Git 模式用來區分已暫存、未暫存 */
const diffKey = (c, side = '') => c && `${c.path}|${c.kind}|${c.size}|${c.mtime}|${repo.head?.sha}|${side && [side, c.oid, c.staged, c.unstaged]}`;
async function loadDiff(c, side) {
  const key = diffKey(c, side);
  if (!c || c.kind === 'nested' || ui.diff?.key === key || ui.diffLoading === key) return;
  ui.diffLoading = key;
  const data = await call('getDiff', { path: c.path, side }).catch((e) => ({ kind: 'error', message: e.message }));
  if (ui.diffLoading !== key) return;
  ui.diffLoading = null;
  ui.diff = { key, data };
  render();
}

/** 看不到改了哪裡的原因 */
let NO_PREVIEW; // [標題, 說明, 只有修改前的讀不出來時的標題, 只有修改後的讀不出來時的標題]
Lang.each(() => { NO_PREVIEW = {
  locked: [T`這個檔案有密碼保護`, T`所以看不到裡面改了哪裡。`, T`修改前的檔案有密碼保護`, T`修改後的檔案有密碼保護`],
  old: [T`舊格式的檔案看不到改了哪裡`, T`用 Word 或 Excel 另存成新格式（.docx 或 .xlsx），之後的修改就能在這裡看到。`],
  large: [T`這個檔案的內容太多`, T`沒辦法在這裡顯示改了哪裡。`],
  scan: [T`讀不到這個 PDF 裡的文字`, T`它可能是掃描或拍照的圖片，所以看不出改了哪裡。`, T`讀不到修改前的 PDF 裡的文字`, T`讀不到修改後的 PDF 裡的文字`],
  damaged: [T`這個 PDF 打不開`, T`它可能損壞了，或是還沒有存完。`, T`修改前的 PDF 打不開`, T`修改後的 PDF 打不開`],
}; });
/** 一段文字，改過的部分加上底色 */
const marked = (text, marks) => (marks ? marks.map(([s, on]) => (on ? h('mark', s) : s)) : text || ' ');
const TONE = { '+': 'add', '-': 'del' };

/** Excel：改過的格子，排成和 Excel 一樣的表格 */
function sheetView(s, { before, after }) {
  const n = s.count;
  const what = s.t !== ' ' ? [before != null && after != null && (s.t === '+' ? T`這張工作表是新增的` : T`這張工作表刪除了`), !s.rows.length && T`裡面沒有內容`] : [s.was && T`原本的名稱是「${s.was}」`,
    n.cells && T`改了 ${n.cells} 格`, n.added && T`新增 ${n.added} 列`, n.deleted && T`刪除 ${n.deleted} 列`, n.colsAdded && T`新增 ${n.colsAdded} 欄`, n.colsDeleted && T`刪除 ${n.colsDeleted} 欄`,
    n.moved && T`${n.moved} 列換了位置`, n.results && T`${n.results} 列的公式結果跟著改變`];
  const cell = (c, row, col) => {
    if (!c) return h('td', { class: TONE[col.t] ?? '' });
    if (c.was === undefined) return h('td', { class: TONE[c.t] ?? '' }, c.v);
    const [was, now] = c.marks ?? [];
    return h('td', { class: c.t === '~' ? 'result' : 'edited', title: `${col.name}${row.n}` }, c.was === c.v ? c.v : [c.was && h('del', { class: was ? 'marked' : '' }, marked(c.was, was)), c.v && h('ins', { class: now ? 'marked' : '' }, marked(c.v, now))],
      c.f && h('small', T`公式 ${c.f.map((f) => (f ? `=${f}` : T`沒有公式`)).join(' → ')}`));
  };
  return h('section.sheet', h('h3', T`工作表「${s.name}」`, h('span.hint', what.filter(Boolean).join(T`，`))),
    s.rows.length > 0 && h('div.sheet-table', h('table', h('thead', h('tr', h('th'), s.cols.map((c) => h('th', { scope: 'col', class: TONE[c.t] ?? '' }, c.name)))),
      h('tbody', s.rows.map((r) => h('tr', { class: TONE[r.t] ?? '' }, h('th', { scope: 'row' }, r.n, r.from && h('small', T`原第 ${r.from} 列`)), r.cells.map((c, i) => cell(c, r, s.cols[i]))))))),
    (s.more > 0 || s.hidden > 0) && h('p.hint', Lang.say(s.more > 0 && T`另外還有 ${s.more} 列沒有列出來。`, s.hidden > 0 && T`沒有改到的 ${s.hidden} 欄沒有列出來。`)));
}

/** PDF：頁數有沒有變、哪幾頁讀不到文字（例如 2、5–9） */
function pdfNotes({ pages: [was, now], blank }) {
  const runs = blank.reduce((out, n) => { if (out.at(-1)?.[1] === n - 1) out.at(-1)[1] = n; else out.push([n, n]); return out; }, []);
  const list = runs.map(([a, b]) => (a === b ? a : `${a}–${b}`)).join(T`、`);
  return [was && now && was !== now && T`原本有 ${was} 頁，現在有 ${now} 頁。`,
    blank.length === 1 && T`第 ${list} 頁讀不到文字，可能是圖片。這一頁如果有修改，這裡看不出來。`,
    blank.length > 1 && T`第 ${list} 頁讀不到文字，可能是圖片。這幾頁如果有修改，這裡看不出來。`].filter(Boolean).map((s) => h('p.hint', s));
}

/** 只是跟著變的號碼不逐段列出來，說有幾個就好（見 follow.js） */
function followNotes({ pages, refs }) {
  return [pages > 0 && T`目錄有 ${pages} 個頁碼跟著改變。`, refs > 0 && T`參考資料的編號跟著改變，影響 ${refs} 段文字。`].filter(Boolean).map((s) => h('p.hint', s));
}

/** tool：在每一段的開頭放一個按鈕（完整 Git 模式用來逐段暫存） */
function diffView(d, tool) {
  if (d.kind === 'error') return empty(T`無法顯示內容`, d.message);
  if (d.kind === 'image') {
    return h('div.images', [[T`修改前`, d.beforeImage, d.before], [T`修改後`, d.afterImage, d.after]].filter((x) => x[2] != null).map(([t, src, size]) => h('figure', h('figcaption', t, h('span.hint', sizeText(size))), src ? h('img', { src, alt: t }) : h('p.hint', T`圖片太大，無法預覽`))));
  }
  const whole = T`檔案一樣會完整存進版本，之後可以隨時取回。`;
  if (d.kind === 'binary') {
    const [title, why = '', before, after] = NO_PREVIEW[d.why] ?? [T`這種檔案無法在這裡預覽`];
    return empty({ before, after }[d.side] ?? title, Lang.say(why, whole), h('p.last', [d.before != null && T`修改前 ${sizeText(d.before)}`, d.after != null && T`修改後 ${sizeText(d.after)}`].filter(Boolean).join(T`，`)));
  }
  const legend = h('div.legend', h('span.add', T`新增的內容`), h('span.del', T`刪除的內容`));
  if (d.kind === 'sheets') {
    if (!d.sheets.length) return empty(T`格子裡的內容沒有改變`, Lang.say(T`可能只改了格式或圖表，或只是重新存檔。`, whole));
    if (d.sheets.some((s) => s.rows.some((r) => r.cells.some((c) => c?.t === '~')))) legend.append(h('span.calc', T`公式的結果跟著變`));
    return h('div.diff', legend, d.sheets.map((s) => sheetView(s, d)));
  }
  if (d.kind === 'doc') {
    const notes = [...(d.pdf ? pdfNotes(d) : []), ...followNotes(d.follow)];
    if (!d.lines.length) return d.before && d.after ? empty(T`文字沒有改變`, Lang.say(d.pdf ? T`可能只改了圖片、格式或排版，或只是重新輸出。` : T`可能只改了格式，例如字型、顏色、排版，或只是重新存檔。`, whole), ...notes) : empty(T`這個檔案裡沒有文字`, whole);
    return h('div.diff', legend, notes, d.lines.map((l, i) => l.t === '#' ? h('h3.part', l.text)
      : l.t === '@' ? (l.page || (i > 0 && d.lines[i - 1].t !== '#')) && h('div.gap', l.page ? (d.pdf ? T`第 ${l.page} 頁` : T`大約在第 ${l.page} 頁`) : '⋯')
        : h('div.ln', { class: `${TONE[l.t] ?? ''} ${l.marks ? 'marked' : ''}` }, h('i', { '+': '＋', '-': '－' }[l.t]), h('span', marked(l.text, l.marks)))),
    d.truncated && h('p.hint', T`內容很長，只顯示前面的部分。`));
  }
  if (!d.lines.length) return empty(d.after === 0 ? T`這是一個空白檔案` : T`文字內容沒有改變`, null);
  return h('div.diff', legend,
    d.lines.map((l, i) => l.t === '@' ? (tool && l.hunk ? h('div.gap.hunk', h('span', T`從第 ${l.line} 行開始`), tool(l.hunk)) : (i > 0 || l.line > 1) && h('div.gap', T`從第 ${l.line} 行開始`)) : h('div.ln', { class: TONE[l.t] ?? '' }, h('i', l.n), h('span', l.text || ' '))),
    d.truncated && h('p.hint', T`內容很長，只顯示前面的部分。`));
}

/* ── 歷史紀錄 ── */

const ROW = 60;
const TAGGED = ':tags'; // 只看有標籤的版本。分支名稱不能有冒號，所以不會弄混
async function loadLog() {
  if (ui.ref === TAGGED ? !repo.tags.length : ui.ref !== 'ALL' && !repo.branches.some((b) => b.name === ui.ref)) ui.ref = 'ALL';
  const key = JSON.stringify([ui.logFile, ui.ref, ui.limit, repo.head?.sha, repo.branches.map((b) => b.sha + b.name), repo.tags, repo.remote?.behind, repo.remote?.onlyCloud.length]);
  if (ui.logKey === key) return;
  ui.logKey = key;
  const log = await call('getLog', { ref: ui.ref, limit: ui.limit, file: ui.logFile }).catch(() => ({ commits: [], more: false }));
  if (ui.logKey !== key) return;
  // 單一檔案的歷史、有標籤的版本，中間會跳過很多版本，直接畫成一條線
  if (ui.logFile || ui.ref === TAGGED) log.commits.forEach((c, i) => { c.parents = log.commits[i + 1] ? [log.commits[i + 1].sha] : []; });
  ui.log = log;
  if (ui.sel !== ui.jump && !searching() && ui.ref !== TAGGED && !log.commits.some((c) => c.sha === ui.sel)) ui.sel = null;
  render();
  showJump();
}
/** 打開歷史紀錄，只看某個分支或檔案。原本在搜尋的話要先結束，不然看到的會是搜尋結果 */
function showLog(only) {
  Object.assign(ui, { find: '', logFile: null, ...only });
  go('history');
}
/** 從別的畫面跳到某個提交，並捲動到看得見的地方 */
function jumpTo(sha) {
  showLog({ ref: 'ALL', jump: sha });
  pick(sha);
  showJump();
}
function showJump() {
  const el = ui.jump && document.getElementById(`c-${ui.jump}`);
  if (!el) return;
  ui.jump = null;
  el.scrollIntoView({ block: 'center' });
}
/** paths：從搜尋結果點進來時，在哪些檔案裡找到的。排在最前面，並打開第一個 */
async function pick(sha, paths = []) {
  Object.assign(ui, { sel: sha, commit: null, openFile: null, reveal: false });
  render();
  const c = await call('getCommit', { sha }).catch(() => null);
  if (ui.sel !== sha) return;
  const [found, others] = [c?.files.filter((f) => paths.includes(f.path)) ?? [], c?.files.filter((f) => !paths.includes(f.path))];
  if (found.length) c.files = [...found, ...others];
  ui.commit = c;
  if (!found.length) return render();
  ui.reveal = true;
  openOldFile(sha, found[0].path);
}

function historyPage() {
  loadLog();
  startFind();
  if (!repo.head && !repo.branches.length) return h('main.page', empty(T`還沒有任何版本`, T`儲存第一個版本之後，這裡會出現時間軸。`, button(T`去儲存版本`, () => go('save'), { kind: 'primary' })));
  const chosen = ui.log?.commits.find((k) => k.sha === ui.sel) ?? foundOne(ui.sel) ?? (ui.sel && ui.commit?.sha === ui.sel ? { ...ui.commit, subject: ui.commit.message.split('\n')[0] } : null);
  return h('main.page.split.history',
    h('section.timeline',
      ui.logFile ? h('div.files-head', h('span.file-of', T`「${h('strong', ui.logFile.split('/').pop())}」的歷史`), button(T`看全部`, () => { ui.logFile = null; render(); }, { ico: 'x', kind: 'small' })) : findBox(),
      timeline()),
    h('section.viewer', chosen ? commitView(chosen) : empty(T`選一個版本`, T`點左邊的任何一個版本，看看當時改了什麼，或轉移到那個時間點。`)));
}

/** 搜尋框下面的部分：平常是路線圖，搜尋時是找到的版本 */
function timeline() {
  if (searching()) return foundPage();
  const commits = ui.log?.commits ?? [];
  const c = colors();
  const tips = repo.branches.map(({ name, sha }) => ({ name, sha }));
  const single = !ui.logFile && ui.ref !== TAGGED && ui.ref !== 'ALL'; // 只看一個分支
  const g = Graph.layout(commits, ui.logFile || ui.ref === TAGGED ? [] : single ? tips.filter((t) => t.name === ui.ref) : tips);
  if (single) { const own = c[ui.ref]; g.nodes.forEach((n) => { if (n.col === 0) n.color = own; }); g.edges.forEach((e) => { if (e.fromCol === 0 && e.toCol === 0) e.color = own; }); }
  const W = 20;
  const width = Math.min(g.width, 9) * W + 18;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', width); svg.setAttribute('height', commits.length * ROW); svg.setAttribute('aria-hidden', 'true'); svg.classList.add('graph');
  const add = (tag, attrs) => { const e = document.createElementNS(svg.namespaceURI, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); svg.append(e); };
  g.edges.forEach((e) => add('path', { d: Graph.edgePath(e, ROW, W, 18), stroke: e.color, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }));
  g.nodes.forEach((n, i) => { const here = commits[i].sha === repo.head?.sha; add('circle', { cx: 18 + n.col * W, cy: i * ROW + ROW / 2, r: here ? 9 : 6.5, fill: here ? n.color : '#fff', stroke: here ? '#fff' : n.color, 'stroke-width': here ? 3 : 3.5 }); });

  return h('div', { id: 'timeline' },
    !ui.logFile && h('div.files-head', h('label', { for: 'ref' }, T`顯示`), h('select.input', { id: 'ref', onchange: (e) => { ui.ref = e.target.value; ui.limit = 200; render(); } },
      h('option', { value: 'ALL', selected: ui.ref === 'ALL' }, T`所有分支的路線圖`), repo.tags.length > 0 && h('option', { value: TAGGED, selected: ui.ref === TAGGED }, T`有標籤的版本`), repo.branches.map((b) => h('option', { value: b.name, selected: ui.ref === b.name }, T`只看「${b.name}」`)))),
    h('div.list', { 'data-scroll': 'log' }, h('div.rail', svg, h('div.commits', { style: { 'margin-left': `${width}px` } }, commits.map((k) => {
        const here = k.sha === repo.head?.sha;
        return h('button.commit', { type: 'button', id: `c-${k.sha}`, class: k.sha === ui.sel ? 'on' : '', style: { height: `${ROW}px` }, onclick: () => pick(k.sha) },
          h('span.commit-title', h('strong', k.subject || T`（沒有說明）`)),
          h('span.commit-meta', here && h('span.here', T`你在這裡`),
            repo.branches.filter((b) => b.sha === k.sha).map((b) => h('span.ref', { style: { '--c': c[b.name] } }, b.name)),
            repo.tags.filter((t) => t.sha === k.sha).map((t) => h('span.tag', icon('tag', 12), t.name)),
            full() && h('span.hash', k.sha.slice(0, 7)), h('span', When(k.time)), h('span.author', k.author)));
      }))), !ui.log && h('p.loading', T`讀取中…`), ui.log?.more && h('div.more', button(T`載入更早的版本`, () => { ui.limit += 300; render(); }))));
}

/**
 * 這個版本可以做的事。簡單模式一次只給需要的：先轉移過去看看，到了那裡才出現建立分支、恢復和加標籤
 */
function versionActions(k) {
  const [here, simple] = [k.sha === repo.head?.sha, !full()];
  const there = here && repo.traveling; // 已經轉移到這個舊版本
  return [h('div.actions',
    here ? h('p.here-note', icon('check', 16), T`資料夾現在就是這個版本`) : button(T`轉移到這個版本`, () => travelTo(k), { kind: 'primary', ico: 'history', git: 'Checkout' }),
    (simple ? there : !here) && button(T`恢復成這個版本`, () => restore(k), { ico: 'back', git: 'Restore' }),
    (!simple || there) && button(T`從這裡建立分支`, () => newBranch(k.sha, T`從這個版本開始一條新的分支，不會影響其他分支。`), { ico: 'branch', git: 'Branch' }),
    (!simple || here) && button(T`加標籤`, () => tagIt(k), { ico: 'tag', git: 'Tag' }),
    here && repo.branch && button(T`取消這次提交`, undoLast, { git: 'Undo' })),
  !here && simple && h('p.explain', T`先去看看當時的樣子，隨時可以回來。`),
  !here && !simple && [h('p.explain', T`${h('strong', T`轉移`)}：先去看看當時的樣子，隨時可以回來。`), h('p.explain', T`${h('strong', T`恢復`)}：確定要用回當時的內容。`)],
  there && simple && [h('p.explain', T`${h('strong', T`恢復`)}：確定要用回當時的內容。`), h('p.explain', T`${h('strong', T`建立分支`)}：從這裡另外開始，不會影響原本的內容。`)]];
}

function commitView(k) {
  const d = ui.commit;
  const tags = repo.tags.filter((t) => t.sha === k.sha);
  const rest = d && d.message.split('\n').slice(1).join('\n').trim();
  return h('div.viewer-body.detail', { 'data-scroll': 'commit' },
    h('h2', k.subject || T`（沒有說明）`), rest && h('p.message', rest),
    h('p.hint', T`${When(k.time)}，由 ${k.author} 儲存`), full() && commitFacts(k, d),
    tags.length > 0 && h('div.row', tags.map((t) => h('span.tag.big', icon('tag', 13), h('span', t.name), h('button.link', { type: 'button', 'aria-label': T`刪除標籤 ${t.name}`, onclick: () => untagIt(t.name) }, T`刪除`)))),
    versionActions(k),
    full() && commitTools(k, d),
    h('h3', d ? (d.files.length ? T`這個版本改了 ${d.files.length} 個檔案` : T`這個版本沒有改動檔案`) : T`讀取中…`),
    d && fileRows(d.files, () => k.sha, (f) => [
        f.kind !== 'deleted' && (full() || ui.openFile === f.path) && button(T`另存這份檔案`, async () => { try { const r = await call('exportFile', { sha: k.sha, path: f.path, time: k.time }); if (r) toast(T`已另存舊版檔案`, { label: T`顯示位置`, run: () => call('reveal', { file: r.file }) }); } catch (e) { showError(e); } }, { kind: 'small' }), full() && historyFileMenu(k, f)]));
}

/** 可以展開看內容的檔案清單。shaOf：這個檔案屬於哪個版本；extra：右邊的按鈕 */
function fileRows(files, shaOf, extra) {
  return files.slice(0, 500).map((f) => h('div.changed', { class: ui.openFile === f.path ? 'open' : '' },
    h('div.changed-row', h('button.file-main', { type: 'button', 'aria-expanded': String(ui.openFile === f.path), onclick: () => openOldFile(shaOf(f), f.path) }, icon('down', 14), fileName(f.path), badge(f.kind)), extra?.(f)),
    ui.openFile === f.path && h('div.changed-diff', ui.fileDiff ? diffView(ui.fileDiff) : h('p.loading', T`讀取中…`))));
}

async function openOldFile(sha, file) {
  ui.fileDiff = null;
  ui.openFile = ui.openFile === file ? null : file;
  const key = ui.openFile && `${sha}|${file}`;
  ui.fileKey = key;
  render();
  if (!key) return;
  const d = await call('getDiff', { sha, path: file }).catch((e) => ({ kind: 'error', message: e.message }));
  if (ui.fileKey === key && ui.openFile === file) { ui.fileDiff = d; render(); }
}

async function tagIt(k) {
  let r = await askText({ title: T`替這個版本加上標籤`, text: T`標籤就像書籤，方便之後快速找到重要的版本。`, label: T`標籤名稱`, action: T`加上標籤`, git: 'Tag', run: async (name) => { try { return await call('addTag', { name, sha: k.sha }); } catch (e) { if (e.code !== 'IDENTITY') throw e; return { retry: name }; } } });
  if (r?.retry) r = (await askIdentity()) && (await act(T`正在加標籤…`, 'addTag', { name: r.retry, sha: k.sha })); else if (r) await refresh();
  if (r) toast(T`已加上標籤「${r.name}」`);
}

async function untagIt(name) {
  const far = full() && repo.remotes.length > 0 && h('input', { type: 'checkbox' });
  const v = await ask({
    title: T`刪除標籤「${name}」？`, text: [T`只會拿掉標籤，版本和檔案都不會改變。`, ...(!full() && repo.remote ? [T`如果雲端上也有這個標籤，下次同步時會一起刪除。`] : [])],
    body: far && [h('label.check', far, T`也從遠端刪除`), h('p.hint', T`沒有勾選的話，之後抓取或拉取時，可能會再下載回來。`)], actions: [CANCEL, { label: T`刪除`, git: 'Delete', danger: true, value: true }],
  });
  if (!v) return;
  const r = await act(T`正在刪除標籤…`, full() ? 'dropTag' : 'deleteTag', { name, remote: far && far.checked }, {
    ONLY_TAG: (e) => ask({ title: T`有版本會跟著消失`, text: e.message, tone: 'warn', actions: [CANCEL, { label: T`還是要刪除`, danger: true, value: { force: true } }] }),
  });
  if (r) toast(T`已刪除標籤「${name}」`, { label: T`復原`, run: async () => { if (await act(T`正在復原…`, 'undeleteTag', r)) toast(T`已救回標籤「${name}」`); } });
}

/* ── 分支 ── */

function branchPage() {
  if (!repo.head) return h('main.page', empty(T`還不能建立分支`, T`先儲存第一個版本，才有內容可以分出去。`, button(T`去儲存版本`, () => go('save'), { kind: 'primary' })));
  const c = colors();
  return h('main.page.scroll', { 'data-scroll': 'branches' },
    h('div.column',
      repo.branches.length > 1 && mergePanel(c),
      h('div.section-head', h('h2', T`電腦上的分支`), button(T`建立新分支`, () => newBranch(), { ico: 'plus' })),
      repo.branches.length === 1 && h('p.explain', T`分支就像一份平行的草稿。建立之後怎麼改都不會影響「${repo.branches[0].name}」，滿意了再合併回來。`),
      h('div.cards', repo.branches.map((b) => h('div.branch', { class: b.name === repo.branch ? 'on' : '', style: { '--c': c[b.name] } },
        h('span.dot'), h('div.branch-text', h('strong', b.name), h('span', T`${b.subject}，${when(b.time)}`)),
        b.name === repo.branch ? h('span.here', T`你在這裡`) : button(T`切換過去`, () => switchTo(b.name), { git: 'Switch' }),
        h('button.icon-btn', { type: 'button', 'aria-label': T`${b.name} 的更多選項`, onclick: (e) => menu(e.currentTarget, [
          { label: T`看這個分支的歷史`, run: () => showLog({ ref: b.name }) },
          { label: T`改名…`, git: 'Rename', run: () => renameIt(b.name) },
          { label: b.name === repo.branch ? T`刪除（請先切換到別的分支）` : T`刪除…`, danger: true, disabled: b.name === repo.branch, run: () => deleteIt(b.name) }]) }, icon('more', 16))))),
      repo.remote?.onlyCloud.length > 0 && [h('div.section-head', h('h2', T`只在雲端上的分支`)), h('div.cards', repo.remote.onlyCloud.map((b) => h('div.branch', { style: { '--c': '#9aa5b1' } }, h('span.dot'), h('div.branch-text', h('strong', b.name), h('span', T`${b.subject}，${when(b.time)}`)),
        button(T`下載並切換`, async () => { if (await act(T`正在切換…`, 'getCloudBranch', { name: b.name })) toast(T`已切換到「${b.name}」`); }))))]));
}

/** 預設把目前的分支合併到主分支 */
function pickPair() {
  const names = repo.branches.map((b) => b.name);
  if (!names.includes(ui.from)) ui.from = repo.branch && repo.branch !== repo.main ? repo.branch : names.find((n) => n !== (repo.main ?? names[0]));
  if (!names.includes(ui.into) || ui.into === ui.from) ui.into = repo.main && repo.main !== ui.from ? repo.main : names.find((n) => n !== ui.from);
  return names;
}
function pairRow(c, names, [first, second]) {
  const select = (id, label, val, set) => h('div.stop', { style: { '--c': c[val] } }, h('label', { for: id }, label), h('div.stop-pick', h('span.dot'), h('select.input', { id, onchange: (e) => { set(e.target.value); render(); } }, names.map((n) => h('option', { value: n, selected: n === val }, n)))));
  return h('div.stops', select('from', first, ui.from, (v) => { if (v === ui.into) ui.into = ui.from; ui.from = v; }), h('span.arrow', { style: { '--c': c[ui.from] } }), select('into', second, ui.into, (v) => { if (v === ui.from) ui.from = ui.into; ui.into = v; }));
}

function mergePanel(c) {
  const names = pickPair();
  loadPreview();
  const p = ui.preview;
  return h('section.merge-panel',
    h('h2', term(T`合併分支`, 'Merge')),
    pairRow(c, names, [T`把這個分支的成果`, T`放進這個分支`]),
    h('div.merge-foot', h('p', !p ? T`正在比對…` : p.error ? p.error : !p.commits ? T`「${ui.into}」已經包含「${ui.from}」的所有內容，不需要合併。`
      : [T`會帶入 ${p.commits} 個版本，更動 ${p.files.length} 個檔案。`, p.conflicts.length > 0 && [' ', h('strong', T`其中 ${p.conflicts.length} 個檔案兩邊都改過，會請你選擇要保留哪一份。`)]]),
    button(T`開始合併`, doMerge, { kind: 'primary', ico: 'merge', id: 'merge', disabled: !p?.commits })));
}

async function loadPreview() {
  const key = JSON.stringify([ui.from, ui.into, repo.branches.map((b) => b.sha)]);
  if (ui.previewKey === key) return;
  ui.previewKey = key; ui.preview = null;
  const p = await call('previewMerge', { from: ui.from, into: ui.into }).catch((e) => ({ error: e.message }));
  if (ui.previewKey === key) { ui.preview = p; render(); }
}

async function doMerge() {
  const { from, into } = ui;
  const r = await act(T`正在合併…`, 'merge', { from, into });
  if (!r) return;
  if (r.conflict) toast(T`有些地方兩邊都改過，請選擇要保留哪一份`);
  else toast(T`已把「${from}」合併到「${into}」`, { label: T`取消合併`, run: undoLast });
}

async function renameIt(from) {
  const r = await askText({ title: T`替「${from}」改名`, label: T`新名稱`, value: from, action: T`改名`, git: 'Rename', run: (to) => call('renameBranch', { from, to }) });
  if (r) { if (ui.ref === from) ui.ref = r.name; await refresh(); toast(T`已改名為「${r.name}」`); }
}

async function deleteIt(name) {
  const v = await ask({ title: T`刪除分支「${name}」？`, text: T`只會刪除這台電腦上的分支，不會影響其他分支的檔案。`, actions: [CANCEL, { label: T`刪除`, git: 'Delete', danger: true, value: true }] });
  if (!v) return;
  let r;
  try { r = await call('deleteBranch', { name }); } catch (e) {
    if (e.code !== 'UNMERGED') return showError(e);
    const sure = await ask({ title: T`還有內容沒有合併`, text: e.message, tone: 'warn', actions: [CANCEL, { label: T`還是要刪除`, danger: true, value: true }] });
    if (!sure) return;
    r = await act(T`正在刪除…`, 'deleteBranch', { name, force: true });
  }
  if (!r) return;
  await refresh();
  toast(T`已刪除「${name}」`, { label: T`復原`, run: async () => { if (await act(T`正在復原…`, 'undeleteBranch', r)) toast(T`已救回「${name}」`); } });
}

/* ── 處理衝突（合併、重排、套用…共用） ── */

let OPS; // 放在「完成…」、「取消…」這類句子裡的動作名稱
Lang.each(() => {
  OPS = { merge: [T`合併#動作的名稱`, 'Merge'], squash: [T`合併#動作的名稱`, 'Squash'], rebase: [T`重排#動作的名稱`, 'Rebase'], 'cherry-pick': [T`套用#動作的名稱`, 'Cherry-pick'], revert: [T`抵銷#動作的名稱`, 'Revert'], stash: [T`放回#動作的名稱`, 'Stash'], apply: [T`處理#動作的名稱`, 'Resolve'] };
});

function opPage() {
  const { type, files, step, total } = repo.op;
  const [name, git] = OPS[type];
  const mine = repo.op.ours;
  const label = type === 'revert' ? T`${repo.op.theirs}（抵銷後）` : repo.op.theirs;
  const left = files.filter((f) => !f.done).length;
  const last = type !== 'rebase' || step >= total;
  const next = last ? T`完成${name}` : T`繼續${name}`;
  if (!files.some((f) => f.path === ui.file)) ui.file = (files.find((f) => !f.done) ?? files[0])?.path;
  loadConflict(ui.file);
  const now = ui.conflict?.key === conflictKey(ui.file) ? ui.conflict : null;
  const f = files.find((x) => x.path === ui.file);
  const after = { merge: T`按下「${next}」，就會記成一個新版本。`, stash: T`按下「${next}」，就可以繼續編輯。收起的那一份還會留在清單裡。`, apply: T`按下「${next}」，就可以繼續編輯。`, rebase: last ? T`按下「${next}」，重排就完成了。` : T`按下「${next}」，會接著處理下一個提交。` }[type] ?? T`按下「${next}」，就會記成一個新的提交。`;
  return h('main.page.split.merging',
    h('section.files',
      h('div.merge-intro', type === 'rebase' && total > 1 && h('p.step-of', T`第 ${step} 個提交，共 ${total} 個`), h('h2', left ? T`選擇要保留哪一份` : files.length ? T`都選好了` : T`可以繼續了`),
        h('p', !left ? after : Lang.say(type === 'rebase' ? T`「${mine}」和你的提交「${label}」都改了同一個地方。` : T`「${mine}」和「${label}」都改了同一個地方。`, T`請逐一選擇，還剩 ${left} 個檔案。`))),
      h('div.list', { 'data-scroll': 'conflicts' }, files.map((x) => h('div.file', { class: x.path === ui.file ? 'on' : '' }, h('button.file-main', { type: 'button', onclick: () => { ui.file = x.path; render(); } }, h('span.state', { class: x.done ? 'done' : '' }, x.done && icon('check', 13)), fileName(x.path), h('span.kind', { class: x.done ? 'new' : 'conflict' }, x.done ? T`已選好` : T`待選擇`))))),
      h('div.composer', button(next, finishOp, { kind: 'primary wide', git, disabled: left > 0, id: 'finish' }),
        type === 'rebase' && button(T`略過這個提交`, skipOp, { kind: 'wide', git: 'Skip' }),
        type !== 'apply' && button(T`取消${name}，回到原本的樣子`, abortOp, { kind: 'wide' }))),
    h('section.viewer', !f ? empty(T`沒有需要選擇的檔案`) : !now ? h('p.loading', T`讀取中…`) : [
      h('div.viewer-head', fileName(now.path), f.done && h('span.hint', T`已選好，仍可重新選擇`)),
      h('div.viewer-body', { 'data-scroll': 'conflict' }, conflictView(now, mine, label, f.edited))]));
}

async function finishOp() {
  const { type } = repo.op;
  const [name] = OPS[type];
  const r = await act(T`正在完成${name}…`, 'continueOp');
  if (!r) return;
  if (r.conflict) toast(T`下一個提交也有衝突，請繼續選擇`);
  else {
    ui.picks = {};
    const text = r.nothing ? T`選擇的結果和原本的內容相同，所以沒有建立新的提交` : T`${name}完成`;
    if (full()) undoable(text, r); else toast(text);
  }
  await tellLost(r);
}

async function skipOp() {
  if (!(await ask({ title: T`略過這個提交？`, text: T`「${repo.op.theirs}」這個提交的修改不會放進重排後的分支。`, actions: [CANCEL, { label: T`略過`, git: 'Skip', primary: true, value: true }] }))) return;
  const r = await act(T`正在略過…`, 'skipOp');
  if (!r) return;
  if (r.conflict) toast(T`下一個提交也有衝突，請繼續選擇`); else undoable(T`重排完成`, r);
  await tellLost(r);
}

async function abortOp() {
  const [name] = OPS[repo.op.type];
  const yes = await ask({ title: T`取消這次${name}？`, text: T`剛才的選擇不會保留，檔案會回到${name}之前的樣子。這段時間另外改過的其他檔案，修改都會留著。`, actions: [{ label: T`繼續${name}`, cancel: true, value: null }, { label: T`取消${name}`, git: 'Abort', danger: true, value: true }] });
  const r = yes && await act(T`正在取消${name}…`, 'abortOp');
  if (!r) return;
  ui.picks = {};
  toast(r.stayed ? T`已取消${name}。因為你另外改過檔案，所以目前還在「${r.stayed}」` : T`已取消${name}`);
  await tellLost(r);
}

/** 另外改過的檔案也被這次動作換掉時，兩份無法並存，一定要讓使用者知道自己那一份放在哪裡 */
async function tellLost({ lost, beside }) {
  if (!lost) return;
  await ask({ title: beside ? T`你另外改過的 ${lost} 個檔案，已另外存成一份` : T`你另外改過的 ${lost} 個檔案，已移到${BIN}`, text: [T`這個動作也換掉了這些檔案的內容，兩份沒辦法放在同一個位置。`,
    beside ? T`你改的那一份就在原本的檔案旁邊，檔名後面有「${T`你另外改過的`}」。` : T`你改的那一份放在${BIN}裡的「${T`你另外改過的檔案`}」資料夾，需要時可以拿回來。`] });
}

/** 重排時，同一個檔案可能連續好幾次衝突，所以要連同「第幾次停下來」一起分辨 */
const conflictKey = (file) => `${repo.op?.key}|${file}`;
async function loadConflict(file) {
  const key = conflictKey(file);
  if (!file || ui.conflict?.key === key || ui.conflictLoading === key) return;
  ui.conflictLoading = key;
  const c = await call('getConflict', { path: file }).catch((e) => ({ path: file, error: e.message }));
  ui.conflictLoading = null;
  if (repo?.op && conflictKey(ui.file) === key) ui.conflict = { ...c, key };
  render();
}

async function decide(choice, picks) {
  const file = ui.file;
  const r = await act(T`正在套用…`, 'resolveConflict', { path: file, choice, picks });
  if (!r) return;
  if (r.copy) toast(T`兩份都留下了，另一份存成「${r.copy.split('/').pop()}」`);
  const next = repo.op?.files.find((x) => !x.done);
  if (next) ui.file = next.path;
  render();
  await tellLost(r);
}

function conflictView(c, mine, label, edited) {
  if (c.error) return empty(T`無法顯示內容`, c.error);
  const side = (who, name, s, choice) => h('div.side-card', { class: who }, h('h3', name), s ? (s.image ? h('img', { src: s.image, alt: name }) : h('p.hint', T`檔案大小 ${sizeText(s.size)}`)) : h('p', T`這一邊把檔案刪除了`),
    button(s ? T`整份用這個` : T`同意刪除`, () => decide(choice), { kind: who }));
  const whole = h('div.sides', side('ours', T`「${mine}」的版本`, c.ours, 'ours'), side('theirs', T`「${label}」的版本`, c.theirs, 'theirs'));
  const both = c.ours && c.theirs && h('div.both', button(T`兩份都留下`, () => decide('both')), h('span.hint', T`另一份會存成新的檔案，之後可以慢慢比較`));
  // 簡單模式只在使用者真的自己改過檔案時才出現，不然他改的內容就沒有辦法留下來
  const mineNow = edited && h('div.both.edited', button(T`我已經自己改好了`, () => decide('manual'), { git: 'Mark resolved' }), h('span', T`你自己改過這個檔案，按這個就會保留下來。`));
  const manual = full() && !edited && h('div.both', button(T`我已經自己改好了`, () => decide('manual'), { git: 'Mark resolved' }), h('span.hint', T`也可以用其他程式打開檔案修改，存檔後再按這個`));
  if (!c.sections) return [mineNow, whole, both, manual];
  const picks = (ui.picks[c.key] ??= []);
  let i = 0;
  const total = c.sections.filter((s) => s.type === 'conflict').length;
  const chosen = picks.filter(Boolean).length;
  const block = (s, k, who, name) => h('button.option', { type: 'button', class: `${who} ${picks[k] === who || picks[k] === 'both' ? 'picked' : ''}`, 'aria-pressed': String(picks[k] === who || picks[k] === 'both'), onclick: () => { picks[k] = who; render(); } }, h('span.option-name', name, picks[k] && (picks[k] === who || picks[k] === 'both') && icon('check', 14)), h('pre', s[who] || T`（這一邊沒有這段文字）`));
  return [mineNow, h('p.explain', T`有 ${total} 個段落不一樣。點選你想保留的那一份，或直接選擇整份檔案。`),
    c.sections.map((s) => {
      if (s.type === 'same') { const lines = s.text.replace(/\n$/, '').split('\n'); return h('pre.same', lines.length > 7 ? [...lines.slice(0, 3), T`⋯ 相同的 ${lines.length - 6} 行 ⋯`, ...lines.slice(-3)].join('\n') : lines.join('\n')); }
      const k = i++;
      return h('div.choice', h('div.options', block(s, k, 'ours', T`「${mine}」`), block(s, k, 'theirs', T`「${label}」`)), h('button.link', { type: 'button', onclick: () => { picks[k] = 'both'; render(); } }, T`兩段都留下`));
    }),
    h('div.apply', button(chosen < total ? T`還有 ${total - chosen} 個段落沒選` : T`套用這些選擇`, () => decide('picks', picks), { kind: 'primary', disabled: chosen < total, id: 'apply' })),
    h('h3.or', T`或者，直接選擇整份檔案`), whole, both, manual];
}

/* ── 雲端 ── */

function cloudPage() {
  const r = repo.remote;
  if (!r) {
    const ready = !!repo.head;
    return h('main.page.scroll', h('div.column',
      h('h1', T`把專案備份到雲端`), h('p.lead', T`電腦壞了也不怕，還能和別人一起編輯。需要一個免費的 GitHub 帳號。`),
      !ready && h('p.note', T`先儲存第一個版本，才能備份到雲端。`),
      h('div.cloud-options',
        h('div.cloud-card', h('h2', T`自動建立雲端備份`), h('p', T`會打開瀏覽器請你登入 GitHub，接著自動建立專案並上傳。`), button(T`用 GitHub 備份`, createCloud, { kind: 'primary', ico: 'cloud', disabled: !ready })),
        h('div.cloud-card', h('h2', T`連接現有的雲端專案`), h('p', T`已經有專案網址了？貼上就能連接，GitHub、GitLab 等都可以。`), button(T`貼上網址`, connectUrl, { git: 'Remote', disabled: !ready })))));
  }
  const local = r.url.startsWith('file:');
  return h('main.page.scroll', h('div.column',
    h('h1', waiting(r) ? T`有內容還沒同步` : r.uploaded ? T`已經和雲端同步` : T`準備好上傳了`),
    h('p.lead', T`「同步」會先下載雲端的新版本，再上傳你電腦上所有分支的版本。`),
    h('div.counts', h('div', h('strong', r.ahead), term(T('個版本等待上傳', r.ahead), 'Push')), h('div', h('strong', r.behind), term(T('個雲端更新等待下載', r.behind), 'Pull')), r.tags > 0 && h('div', h('strong', r.tags), term(T('個標籤等待更新', r.tags), 'Tag'))),
    h('p.hint', T`雲端更新的數量，會在按下「同步」時重新檢查。`),
    h('div.row', button(T`立即同步`, syncNow, { kind: 'primary', ico: 'cloud', git: 'Sync', disabled: repo.traveling || !repo.head }), !local && button(T`在瀏覽器中查看`, () => call('openWeb').catch(showError))),
    h('section.connection', h('h2', T`連接的位置`), h('p.url', r.url), h('div.row', button(T`換一個網址`, connectUrl), button(T`中斷連接`, async () => {
      if (await ask({ title: T`中斷和雲端的連接？`, text: T`電腦和雲端上的檔案都不會被刪除，只是不再同步。`, actions: [CANCEL, { label: T`中斷連接`, value: true, primary: true }] }) && await act(T`正在中斷連接…`, 'disconnectRemote')) toast(T`已中斷連接`);
    })))));
}

async function connectUrl() {
  if (full()) return editRemote();
  let url;
  if (!(await askText({ title: T`連接雲端專案`, text: T`到雲端專案的頁面複製網址，再貼到這裡。`, label: T`專案網址`, action: T`連接`, run: async (v) => { url = v.trim(); if (!url) throw new Error(T`請貼上網址。`); } }))) return;
  if (await act(T`正在連接…`, 'connectRemote', { url })) await syncNow();
}

async function createCloud() {
  const open = h('input', { type: 'checkbox' });
  let args;
  const ok = await askText({
    title: T`用 GitHub 備份`, text: T`接下來會打開瀏覽器，請登入你的 GitHub 帳號。`, label: T`雲端專案名稱（英文或數字）`, value: repo.name.normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/^[-.]+|[-.]+$/g, ''), action: T`建立並上傳`,
    extra: h('label.check', open, T`公開給所有人看（不勾選就只有你看得到）`),
    run: async (name) => { if (!/[A-Za-z0-9]/.test(name)) throw new Error(T`請使用英文或數字，例如 my-project。`); args = { name, isPrivate: !open.checked }; },
  });
  if (ok && await act(T`正在建立雲端專案…`, 'createOnGitHub', args)) await (full() ? pushNow() : syncNow());
}

welcome();
