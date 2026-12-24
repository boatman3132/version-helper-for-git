'use strict';
/* 完整 Git 模式多出來的畫面：暫存區、暫時收起、遠端、操作紀錄，以及歷史與分支的進階操作 */

/** 完成後的提示；分支有移動時附上「復原」 */
function undoable(text, r, mode) {
  const moved = r?.before && r.after && r.before !== r.after;
  toast(text, moved && { label: T`復原`, run: async () => { if (await act(T`正在復原…`, 'undoMove', { branch: r.branch, before: r.before, after: r.after, mode })) toast(T`已復原`); } });
}

const REWRITE = (n) => T`其中 ${n} 個提交已經推送過。改寫之後，需要用「強制推送」才能更新遠端；如果有別人也在用這個分支，請先和對方確認。`;

/** 還有沒提交的修改時，讓使用者決定。回傳 true 代表可以繼續原本的動作 */
async function settleFull(count) {
  const files = repo.files.filter((f) => !f.untracked && f.unstaged !== 'nested');
  const choice = await ask({
    title: T`有 ${count ?? files.length} 個檔案的修改還沒提交`, text: T`要先處理這些修改，才能繼續。你想怎麼做？`, tone: 'wide',
    actions: [CANCEL, { label: T`放棄這些修改`, value: 'discard' }, { label: T`全部提交`, git: 'Commit', value: 'commit' }, { label: T`暫時收起`, git: 'Stash', value: 'stash', primary: true }],
  });
  const paths = files.map((f) => f.path);
  if (choice === 'discard') return confirmDiscard(paths);
  if (choice === 'stash') return !!(await stashIt({ untracked: false }));
  if (choice !== 'commit') return false;
  if (repo.traveling && !(await newBranch())) return false;
  return !!(await act(T`正在提交…`, 'commit', { paths }));
}

/* ───────────── 主框架 ───────────── */

function fullNav() {
  const t = repo.tracking[repo.branch];
  return [
    ['save', 'save', T`提交`, 'Commit', repo.files.filter((f) => f.unstaged !== 'nested').length || null],
    ['history', 'history', T`歷史紀錄`, 'Log', null],
    ['branches', 'branch', T`分支`, 'Branch', repo.branches.length > 1 ? repo.branches.length : null],
    ['stash', 'stash', T`暫時收起`, 'Stash', repo.stashes.length || null],
    ['remote', 'cloud', T`遠端`, 'Remote', t ? t.ahead + t.behind || null : null],
    ['reflog', 'list', T`操作紀錄`, 'Reflog', null],
  ];
}

function remoteTools() {
  if (repo.op || !repo.remotes.length) return null;
  const t = repo.tracking[repo.branch];
  const off = repo.traveling || !repo.head;
  return [
    button(T`抓取`, fetchNow, { ico: 'fetch', git: 'Fetch', id: 'fetch', title: T`Fetch：看看遠端有什麼新內容，不會改變你的檔案` }),
    button(t?.behind ? T`拉取 ${t.behind} 個` : T`拉取`, pullNow, { ico: 'pull', git: 'Pull', id: 'pull', title: T`Pull：下載遠端的新提交，放進目前的分支`, disabled: off, kind: t?.behind ? 'line' : '' }),
    button(t?.ahead ? T`推送 ${t.ahead} 個` : T`推送`, () => pushNow(), { ico: 'push', git: 'Push', id: 'push', title: T`Push：把目前分支的提交上傳到遠端`, disabled: off, kind: t?.ahead || !t || t.gone ? 'line' : '' }),
  ];
}

/* ───────────── 提交頁：暫存區 ───────────── */

function stagePage() {
  const lists = { staged: repo.files.filter((f) => f.staged), unstaged: repo.files.filter((f) => f.unstaged) };
  const has = (side) => lists[side].some((f) => f.path === ui.file);
  if (!has(ui.side)) {
    ui.side = has('unstaged') ? 'unstaged' : has('staged') || !lists.unstaged.length ? 'staged' : 'unstaged';
    if (!has(ui.side)) ui.file = lists[ui.side][0]?.path ?? null;
  }
  const file = lists[ui.side].find((f) => f.path === ui.file);
  loadDiff(file, ui.side);
  if (ui.amend && ui.amend.sha !== repo.head?.sha) stopAmend();
  const n = lists.staged.length;
  const loose = lists.unstaged.filter((f) => f.unstaged !== 'nested');

  const section = (side, word, git, all, hint, extra) => h('section.zone', { class: side, 'aria-label': word },
    h('div.zone-head', h('strong', term(word, git)), h('span.num', lists[side].length), h('span.grow'), extra,
      h('button.link', { type: 'button', disabled: !(side === 'staged' ? n : loose.length), onclick: () => moveFiles(side) }, all)),
    lists[side].length ? lists[side].slice(0, 1000).map((f) => stageRow(f, side)) : h('p.zone-empty', hint),
    lists[side].length > 1000 && h('p.hint.zone-empty', T`另外還有 ${lists[side].length - 1000} 個檔案沒有列出。`));

  return h('main.page.split',
    h('section.files',
      h('div.list', { 'data-scroll': 'stage' },
        section('staged', T`已暫存`, 'Staged', T`全部移出`, T`按檔案右邊的 ＋，把要提交的檔案加進來。`),
        section('unstaged', T`未暫存`, 'Changes', T`全部加入`, T`沒有其他修改。用平常的方式編輯檔案，修改會自動出現在這裡。`,
          h('button.icon-btn', { type: 'button', 'aria-label': T`未暫存修改的更多選項`, disabled: !loose.length && !n, onclick: (e) => menu(e.currentTarget, [
            { label: T`暫時收起所有修改…`, git: 'Stash', disabled: !repo.head, run: stashNow },
            { label: T`放棄所有未暫存的修改…`, git: 'Discard', danger: true, disabled: !loose.length, run: () => dropChanges(loose.map((f) => f.path)) }]) }, icon('more', 16)))),
      repo.traveling
        ? h('div.composer', h('p', T`你正在看舊版本，要先建立分支才能提交這些修改。`), button(T`建立新分支`, () => newBranch(), { kind: 'primary', ico: 'plus' }))
        : h('form.composer', { onsubmit: (e) => { e.preventDefault(); if (!busy) commitNow(); } },
          h('label', { for: 'message' }, ui.amend ? T`上一個提交的說明` : T`提交說明`, h('span.hint', ui.amend ? T`可以直接修改` : T`可以不填，會自動產生說明`)),
          h('textarea.input', { id: 'message', rows: 3, maxlength: 5000, value: ui.message, oninput: (e) => { ui.message = e.target.value; } }),
          repo.head && h('label.check', h('input', { type: 'checkbox', id: 'amend', checked: !!ui.amend, onchange: (e) => (e.target.checked ? startAmend() : (stopAmend(), render())) }), h('span', term(T`併入上一個提交`, 'Amend'))),
          h('button.btn.primary.wide', { type: 'submit', id: 'commit', disabled: (!n && !ui.amend) || repo.otherOp }, icon('save', 17), term(ui.amend ? T`修改上一個提交` : n ? T`提交 ${n} 個檔案` : T`提交`, ui.amend ? 'Amend' : 'Commit')))),
    h('section.viewer', !file ? empty(repo.files.length ? T`選一個檔案` : T`所有修改都已經提交`, repo.head && !repo.files.length ? T`上一個提交：${repo.head.subject}，${when(repo.head.time)}` : null) : [
      h('div.viewer-head', fileName(file.path.replace(/\/$/, '')), h('span.hint', ui.side === 'staged' ? T`已暫存的修改` : T`未暫存的修改`), badge(file[ui.side])),
      h('div.viewer-body', { 'data-scroll': 'diff' }, file.unstaged === 'nested' ? empty(T`這裡面有另一個獨立的專案`, T`它有自己的版本紀錄，所以不會一起提交。要管理它，請另外開啟那個資料夾。`)
        : ui.diff?.key === diffKey(file, ui.side) ? diffView(ui.diff.data, (id) => hunkButton(file, id)) : h('p.loading', T`讀取中…`))]));
}

function stageRow(f, side) {
  const nested = f.unstaged === 'nested';
  const out = side === 'staged';
  return h('div.file', { class: f.path === ui.file && side === ui.side ? 'on' : '' },
    h('button.file-main', { type: 'button', onclick: () => { ui.file = f.path; ui.side = side; render(); } }, fileName(f.path.replace(/\/$/, '')), badge(f[side])),
    !nested && h('button.icon-btn', { type: 'button', 'aria-label': T`${f.path} 的更多選項`, onclick: (e) => stageMenu(e.currentTarget, f, side) }, icon('more', 16)),
    !nested && h('button.icon-btn.move', { type: 'button', title: out ? T`移出暫存區` : T`加入暫存區`, 'aria-label': out ? T`移出 ${f.path}` : T`加入 ${f.path}`, onclick: () => moveFiles(side, [f.path]) }, icon(out ? 'minus' : 'plus', 16)));
}

const moveFiles = (side, paths) => act(side === 'staged' ? T`正在移出暫存區…` : T`正在加入暫存區…`, side === 'staged' ? 'unstage' : 'stage', { paths });

function hunkButton(f, id) {
  const out = ui.side === 'staged';
  return button(out ? T`移出這一段` : T`加入這一段`, () => act(T`正在更新暫存區…`, 'moveHunk', { path: f.path, id, side: ui.side }), { kind: 'small', git: out ? 'Unstage hunk' : 'Stage hunk' });
}

function stageMenu(anchor, f, side) {
  const ext = /[^/]\.([^./]+)$/.exec(f.path)?.[1];
  const dir = f.path.includes('/') && f.path.slice(0, f.path.lastIndexOf('/'));
  const ignore = (scope) => async () => { if (await act(T`正在忽略…`, 'ignore', { path: f.path, scope })) toast(T`已忽略。可以從左上角專案選單的「已忽略的檔案」復原`); };
  const old = !f.untracked && f.staged !== 'new';
  menu(anchor, [
    f.unstaged !== 'deleted' && f.staged !== 'deleted' && { label: T`顯示檔案位置`, run: () => call('revealIn', { path: f.path }) },
    old && { label: T`看這個檔案的歷史`, git: 'Log', run: () => fileHistory(f.path) },
    old && f.kind === 'modified' && { label: T`逐行看是誰改的`, git: 'Blame', run: () => showBlame(f.path) },
    side === 'unstaged' && { label: T`放棄這個檔案未暫存的修改…`, git: 'Discard', danger: true, run: () => dropChanges([f.path]) },
    ...(f.untracked ? ['-', { label: T`忽略這個檔案`, run: ignore('file') }, ext && { label: T`忽略所有 .${ext} 檔案`, run: ignore('ext') }, dir && { label: T`忽略整個「${dir}」資料夾`, run: ignore('folder') }] : []),
  ]);
}

async function dropChanges(paths) {
  const yes = await ask({ title: T`放棄 ${paths.length} 個檔案未暫存的修改？`, text: T`檔案會回到暫存區裡的樣子；沒有暫存過的，會回到上一個提交的樣子。目前的內容會移到${BIN}，需要時還找得回來。`, tone: 'warn', actions: [CANCEL, { label: T`放棄修改`, git: 'Discard', danger: true, value: true }] });
  const r = yes && await act(T`正在還原檔案…`, 'discardFiles', { paths });
  if (r) toast(T`已放棄 ${r.count} 個檔案的修改`);
}

async function startAmend() {
  if (ui.amend) return;
  const { sha } = repo.head;
  const c = await call('getCommit', { sha }).catch(() => null);
  if (!c || ui.amend) return render(); // 等待的時候又點了一次
  ui.amend = { sha, text: c.message, was: ui.message };
  if (!ui.message.trim()) ui.message = c.message;
  render();
}
function stopAmend() {
  if (ui.message === ui.amend.text) ui.message = ui.amend.was;
  ui.amend = null;
}

async function commitNow() {
  const { message } = ui;
  const amend = !!ui.amend;
  const r = await act(amend ? T`正在修改提交…` : T`正在提交…`, 'commitStaged', { message, amend }, {
    PUSHED: (e) => ask({ title: T`上一個提交已經推送過了`, text: [e.message, T`如果有別人也在用這個分支，建議改成建立新的提交。`], actions: [CANCEL, { label: T`還是要修改`, git: 'Amend', primary: true, value: { force: true } }] }),
  });
  if (!r) return;
  Object.assign(ui, { message: '', amend: null });
  render();
  toast(amend ? T`已修改上一個提交` : T`已提交 ${r.count} 個檔案`, { label: T`復原`, run: async () => {
    if (!(await (r.before ? act(T`正在復原…`, 'undoMove', { branch: r.branch, before: r.before, after: r.after, mode: 'soft' }) : act(T`正在復原…`, 'undoCommit')))) return;
    if (!amend) ui.message = message;
    ui.page = 'save';
    render();
    toast(T`已復原，檔案都還在暫存區`);
  } });
}

/* ───────────── 暫時收起（Stash） ───────────── */

/** 收起後，清單會自動選到最新的這一份 */
async function stashIt(args) {
  const r = await act(T`正在收起修改…`, 'stashSave', args);
  if (r) { Object.assign(ui, { stash: r.sha, openFile: null }); render(); }
  return r;
}

async function stashNow() {
  const fresh = repo.files.filter((f) => f.untracked).length;
  const input = h('input.input', { type: 'text', id: 'stash-name', maxlength: 200 });
  const check = h('input', { type: 'checkbox', checked: true });
  const ok = await ask({
    title: T`暫時收起目前的修改`, text: T`檔案會回到上一個提交的樣子，之後隨時可以放回來，也可以在別的分支上放回來。`,
    body: h('div.field', h('label', { for: 'stash-name' }, T`說明（可以不填，會自動產生）`), input, fresh > 0 && h('label.check', check, T`連同 ${fresh} 個新檔案一起收起來`)),
    actions: [CANCEL, { label: T`收起來`, git: 'Stash', primary: true, value: true }],
  });
  if (!ok) return;
  const r = await stashIt({ message: input.value, untracked: check.checked });
  if (r) toast(T`已收起 ${r.count} 個檔案的修改`, { label: T`放回來`, run: () => putBack(r.sha, true) });
}

async function putBack(sha, drop) {
  const r = await act(T`正在放回修改…`, 'stashApply', { sha, drop });
  if (!r) return;
  if (r.conflict) return toast(T`有些地方和目前的內容不同，請選擇要保留哪一份`);
  go('save');
  toast(drop ? T`已放回收起的修改` : T`已放回，清單裡也還留著一份`);
}

async function dropStash(s) {
  if (!(await ask({ title: T`刪除這份收起的修改？`, text: T`「${stashName(s)}」裡的修改會從清單移除，不會影響目前的檔案。`, tone: 'warn', actions: [CANCEL, { label: T`刪除`, git: 'Drop', danger: true, value: true }] }))) return;
  const r = await act(T`正在刪除…`, 'stashDrop', { sha: s.sha });
  if (r) toast(T`已刪除`, { label: T`復原`, run: async () => { if (await act(T`正在復原…`, 'stashRestore', r)) toast(T`已救回來了`); } });
}

const stashName = (s) => s.message || T`（沒有說明）`;

async function loadStash(sha) {
  if (ui.stashFiles?.sha === sha || ui.stashLoading === sha) return;
  ui.stashLoading = sha;
  const s = await call('getStash', { sha }).catch(() => ({ sha, files: [] }));
  ui.stashLoading = null;
  if (ui.stash === sha) { ui.stashFiles = s; render(); }
}

function stashPage() {
  const list = repo.stashes;
  const save = (kind) => button(T`收起目前的修改`, stashNow, { git: 'Stash', ico: 'stash', kind, id: 'stash-now', disabled: !repo.head || !repo.files.some((f) => f.unstaged !== 'nested') });
  if (!list.length) return h('main.page', empty(T`沒有暫時收起的修改`, T`做到一半想先切換分支或拉取更新時，可以把修改收起來，之後再放回來。`, save('primary')));
  if (!list.some((s) => s.sha === ui.stash)) { ui.stash = list[0].sha; ui.openFile = null; }
  const s = list.find((x) => x.sha === ui.stash);
  const files = ui.stashFiles?.sha === s.sha ? ui.stashFiles.files : null;
  loadStash(s.sha);
  return h('main.page.split.history',
    h('section.timeline',
      h('div.files-head', h('strong', T`收起了 ${list.length} 份修改`), save('small')),
      h('div.list', { 'data-scroll': 'stashes' }, list.map((x) => h('button.commit.plain', { type: 'button', class: x.sha === s.sha ? 'on' : '', onclick: () => { ui.stash = x.sha; ui.openFile = null; render(); } },
        h('span.commit-title', h('strong', stashName(x))), h('span.commit-meta', x.branch && h('span', T`在「${x.branch}」收起`), h('span', When(x.time))))))),
    h('section.viewer', h('div.viewer-body.detail', { 'data-scroll': 'stash' },
      h('h2', stashName(s)), h('p.hint', s.branch ? T`${When(s.time)}，在「${s.branch}」收起` : When(s.time)),
      h('div.actions',
        button(T`放回來`, () => putBack(s.sha, true), { kind: 'primary', ico: 'back', git: 'Pop' }),
        button(T`放回來，並保留這一份`, () => putBack(s.sha, false), { git: 'Apply' }),
        button(T`刪除`, () => dropStash(s), { git: 'Drop' })),
      h('h3', files ? T`${files.length} 個檔案` : T`讀取中…`), files && fileRows(files, (f) => f.sha))));
}

/* ───────────── 歷史頁的進階操作 ───────────── */

function commitFacts(k, d) {
  return h('div.facts', h('span.fact', h('span', T`版本代碼`), h('code.hash', k.sha.slice(0, 10)),
    h('button.icon-btn', { type: 'button', title: T`複製完整代碼`, 'aria-label': T`複製版本代碼`, onclick: async () => { await call('copy', { text: k.sha }); toast(T`已複製版本代碼`); } }, icon('copy', 15))),
    d?.parents?.length > 0 && h('span.fact', h('span', d.parents.length > 1 ? T`合併自` : T`上一個提交`), d.parents.map((p) => h('code.hash', p.slice(0, 7)))),
    d && (d.pushed ? h('span.chip', T`已推送`) : repo.remotes.length > 0 && h('span.chip', T`還沒推送`)));
}

function commitTools(k, d) {
  const here = k.sha === repo.head?.sha;
  const on = repo.branch;
  return h('section.tools', h('h3', T`進階操作`),
    !on ? h('p.hint', T`你正在看舊版本。先回到分支的最新版本，才能使用進階操作。`) : !d ? h('p.hint', T`讀取中…`) : h('div.row',
      !d.inHead && button(T`套用到「${on}」`, () => pickIt(k), { git: 'Cherry-pick' }),
      here && button(T`修改這個提交`, async () => { go('save'); await startAmend(); }, { git: 'Amend' }),
      d.inHead && button(T`抵銷這個提交`, () => revertIt(k, d), { git: 'Revert' }),
      !here && button(d.inHead ? T`退回到這裡` : T`把「${on}」移到這裡`, () => resetTo(k, d), { git: 'Reset' }),
      d.inHead && !d.isMerge && button(T`從這裡開始整理提交`, () => tidy(k), { git: 'Interactive rebase' })));
}

async function pickIt(k) {
  const r = await act(T`正在套用…`, 'cherryPick', { sha: k.sha });
  if (r) r.conflict ? toast(T`有些地方和目前的內容不同，請選擇要保留哪一份`) : undoable(T`已把「${k.subject}」套用到「${r.branch}」`, r);
}

async function revertIt(k, d) {
  const yes = await ask({ title: T`抵銷這個提交？`, text: [T`會建立一個內容相反的新提交，把「${k.subject}」的修改抵銷掉。原本的提交還會留在歷史裡。`, d.isMerge && T`這是一個合併。抵銷之後，再次合併同一個分支時，這些內容不會自動回來。`].filter(Boolean), actions: [CANCEL, { label: T`抵銷`, git: 'Revert', primary: true, value: true }] });
  const r = yes && await act(T`正在抵銷…`, 'revert', { sha: k.sha });
  if (r) r.conflict ? toast(T`後來的提交也改過同一個地方，請選擇要保留哪一份`) : undoable(T`已抵銷「${k.subject}」`, r);
}

async function resetTo(k, d) {
  let how = 'mixed';
  let p;
  try { p = await call('previewReset', { sha: k.sha }); } catch (e) { return showError(e); }
  const ok = await ask({
    title: d.inHead ? T`退回到這個提交？` : T`把「${repo.branch}」移到這個提交？`, tone: 'wide',
    text: Lang.say(T`「${repo.branch}」會移到「${k.subject}」。`, p.count > 0 && T`後面的 ${p.count} 個提交會離開這個分支，需要時可以從「操作紀錄」找回來。`),
    body: h('div', radioCards('reset', [
      { value: 'soft', title: T`只退回提交`, git: 'Soft', text: T`檔案不變，差異留在暫存區。` },
      { value: 'mixed', title: T`退回提交，並清空暫存區`, git: 'Mixed', text: T`檔案不變，差異變成未暫存的修改。` },
      { value: 'hard', title: T`檔案也變回當時的樣子`, git: 'Hard', text: T`還沒提交的修改，會先請你處理，不會直接消失。` },
    ], how, (v) => { how = v; }), p.pushed > 0 && h('p.note', REWRITE(p.pushed))),
    actions: [CANCEL, { label: T`退回`, git: 'Reset', primary: true, value: true }],
  });
  const r = ok && await act(T`正在退回…`, 'reset', { sha: k.sha, mode: how });
  if (r) undoable(T`「${r.branch}」已移到「${k.subject}」`, r, how);
}

/** 整理提交：調整順序、合併、移除、改說明。畫面由新到舊，和歷史紀錄一致 */
async function tidy(k) {
  let plan;
  try { plan = await call('planHistory', { sha: k.sha }); } catch (e) { return showError(e); }
  const steps = plan.commits.map((c) => { const [title, ...rest] = c.message.split('\n'); return { sha: c.sha, title, rest: rest.join('\n'), action: 'pick' }; });
  const pushed = plan.commits.filter((c) => c.pushed).length;
  const list = h('div.steps');
  const swap = (i, j) => { [steps[i], steps[j]] = [steps[j], steps[i]]; draw(); list.children[j].querySelector(j < i ? '.up' : '.down')?.focus(); };
  const draw = () => {
    const oldest = steps.findLastIndex((s) => s.action !== 'drop');
    if (steps[oldest]?.action === 'squash') steps[oldest].action = 'pick'; // 最早的一個前面沒有東西可以併入
    list.replaceChildren(...steps.map((s, i) => h('div.step', { class: `is-${s.action}` },
      h('span.step-move',
        h('button.icon-btn.up', { type: 'button', disabled: i === 0, 'aria-label': T`第 ${i + 1} 個往上移`, onclick: () => swap(i, i - 1) }, icon('up', 15)),
        h('button.icon-btn.down', { type: 'button', disabled: i === steps.length - 1, 'aria-label': T`第 ${i + 1} 個往下移`, onclick: () => swap(i, i + 1) }, icon('down', 15))),
      h('input.input', { type: 'text', value: s.title, disabled: s.action !== 'pick', 'aria-label': T`第 ${i + 1} 個提交的說明`, oninput: (e) => { s.title = e.target.value; } }),
      h('select.input', { 'aria-label': T`第 ${i + 1} 個提交要怎麼處理`, onchange: (e) => { s.action = e.target.value; draw(); list.children[i].querySelector('select').focus(); } },
        [['pick', T`保留（Pick）`], ['squash', T`併入下面那個（Squash）`], ['drop', T`移除（Drop）`]].map(([v, t]) => h('option', { value: v, selected: s.action === v, disabled: v === 'squash' && i >= oldest }, t))))));
  };
  draw();
  const go = await ask({
    title: T`整理 ${steps.length} 個提交`, tone: 'huge', text: T`最新的在最上面。可以調整順序、直接修改說明、把提交併入比較早的那一個，或整個移除。`,
    body: h('div', list, pushed > 0 && h('p.note', REWRITE(pushed))),
    actions: [CANCEL, { label: T`開始整理`, git: 'Rebase', primary: true, run: async () => { if (steps.some((s) => s.action === 'pick' && !s.title.trim())) throw new Error(T`保留的提交需要有說明。`); return true; } }],
  });
  if (!go) return;
  const r = await act(T`正在整理提交…`, 'editHistory', { sha: k.sha, steps: [...steps].reverse().map((s) => ({ sha: s.sha, action: s.action, message: `${s.title.trim()}\n${s.rest}`.trim() })) });
  if (!r) return;
  if (r.conflict) return toast(T`調整之後，有些地方互相衝突，請選擇要保留哪一份`);
  ui.sel = null;
  render();
  if (r.changed) undoable(T`整理完成`, r); else toast(T`沒有需要調整的地方`);
}

function historyFileMenu(k, f) {
  return h('button.icon-btn', { type: 'button', 'aria-label': T`${f.path} 的更多選項`, onclick: (e) => menu(e.currentTarget, [
    { label: T`看這個檔案的歷史`, git: 'Log', run: () => fileHistory(f.path) },
    f.kind !== 'deleted' && { label: T`逐行看是誰改的`, git: 'Blame', run: () => showBlame(f.path, k.sha) }]) }, icon('more', 16));
}

const fileHistory = (path) => showLog({ logFile: path, limit: 200, sel: null, log: null, logKey: '' });

async function showBlame(path, sha) {
  setBusy(T`正在查詢每一行的紀錄…`);
  let r;
  try { r = await call('blame', { path, sha }); } catch (e) { setBusy(null); return showError(e); }
  setBusy(null);
  const jump = (id) => {
    document.querySelector('dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
    jumpTo(id);
  };
  let last = null;
  const rows = r.lines.map((l) => {
    const first = l.sha !== last;
    last = l.sha;
    return h('div.bl', { class: first ? 'first' : '' },
      first ? (l.pending ? h('span.bl-who', h('strong', T`還沒提交`)) : h('button.bl-who', { type: 'button', title: T`${l.subject}（${l.author}）`, onclick: () => jump(l.sha) }, h('strong', l.subject), h('small', T`${l.author}，${when(l.time)}`))) : h('span.bl-who'),
      h('i', l.n), h('span.bl-text', l.text || ' '));
  });
  await ask({ title: T`「${path.split('/').pop()}」每一行是誰改的`, tone: 'huge', body: h('div.blame', rows, r.truncated && h('p.hint', T`檔案很長，只顯示前面的部分。`)), text: T`點左邊的說明，可以跳到那個提交。`, actions: [{ label: T`關閉`, cancel: true, value: null }] });
}

/* ───────────── 操作紀錄（Reflog） ───────────── */

async function loadReflog() {
  const key = JSON.stringify([repo.head?.sha, repo.branch, repo.branches.map((b) => b.sha), ui.reflogLimit]);
  if (ui.reflogKey === key) return;
  ui.reflogKey = key;
  const r = await call('getReflog', { limit: ui.reflogLimit }).catch(() => ({ entries: [], more: false }));
  if (ui.reflogKey !== key) return;
  ui.reflog = r;
  ui.step = null; // 多了新的一步，原本的順序就不準了
  render();
}

function reflogPage() {
  loadReflog();
  const list = ui.reflog?.entries ?? [];
  if (ui.reflog && !list.length) return h('main.page', empty(T`還沒有任何操作紀錄`, T`提交、切換、合併、退回等動作，都會記在這裡。`));
  const now = list[ui.step];
  return h('main.page.split.history',
    h('section.timeline', h('div.files-head', h('strong', T`做過的每一步`)),
      h('div.list', { 'data-scroll': 'reflog' }, !ui.reflog && h('p.loading', T`讀取中…`), list.map((e, i) => h('button.commit.plain', { type: 'button', class: i === ui.step ? 'on' : '', onclick: () => { ui.step = i; pick(e.sha); } },
        h('span.commit-title', h('strong', h('span.what', e.what, small(e.git, e.what)), e.detail || e.subject)),
        h('span.commit-meta', i === 0 && h('span.here', T`你在這裡`), h('span.hash', e.sha.slice(0, 7)), h('span', When(e.at)), e.detail && e.detail !== e.subject && h('span.author', e.subject)))),
      ui.reflog?.more && h('div.more', button(T`載入更早的紀錄`, () => { ui.reflogLimit += 300; render(); })))),
    h('section.viewer', now ? commitView(now) : empty(T`提交不見了嗎？`, T`退回、重排或刪除分支之後，原本的提交還會保留一段時間。點左邊的任何一步，就能看到當時的內容，再從那裡建立分支把它找回來。`)));
}

/* ───────────── 分支 ───────────── */

function fullBranchPage() {
  if (!repo.head) return branchPage();
  const c = colors();
  const status = (b) => {
    const t = repo.tracking[b.name];
    if (!repo.remotes.length) return null;
    if (!t) return h('span.chip', T`還沒推送`);
    if (t.gone) return h('span.chip', T`遠端已刪除`);
    return h('span.chip', { title: T`對應到 ${t.remote}/${t.name}` }, t.ahead || t.behind ? [t.ahead > 0 && T`領先 ${t.ahead}`, t.behind > 0 && T`落後 ${t.behind}`].filter(Boolean).join(T`、`) : T`和遠端一致`);
  };
  return h('main.page.scroll', { 'data-scroll': 'branches' }, h('div.column',
    repo.branches.length > 1 && joinPanel(c),
    h('div.section-head', h('h2', T`電腦上的分支`), button(T`建立新分支`, () => newBranch(), { ico: 'plus' })),
    h('div.cards', repo.branches.map((b) => h('div.branch', { class: b.name === repo.branch ? 'on' : '', style: { '--c': c[b.name] } },
      h('span.dot'), h('div.branch-text', h('strong', b.name), h('span', T`${b.subject}，${when(b.time)}`)), status(b),
      b.name === repo.branch ? h('span.here', T`你在這裡`) : button(T`切換過去`, () => switchTo(b.name), { git: 'Switch' }),
      h('button.icon-btn', { type: 'button', 'aria-label': T`${b.name} 的更多選項`, onclick: (e) => menu(e.currentTarget, [
        { label: T`看這個分支的歷史`, git: 'Log', run: () => showLog({ ref: b.name }) },
        repo.remotes.length > 0 && { label: T`推送這個分支`, git: 'Push', run: () => pushNow(b.name) },
        { label: T`改名…`, git: 'Rename', run: () => renameIt(b.name) },
        { label: b.name === repo.branch ? T`刪除（請先切換到別的分支）` : T`刪除…`, git: b.name === repo.branch ? null : 'Delete', danger: true, disabled: b.name === repo.branch, run: () => deleteIt(b.name) }]) }, icon('more', 16))))),
    repo.remoteBranches.length > 0 && [h('div.section-head', h('h2', T`遠端的分支`)), h('div.cards', repo.remoteBranches.map((b) => {
      const local = repo.branches.some((x) => x.name === b.name);
      const label = `${b.remote}/${b.name}`;
      return h('div.branch', { style: { '--c': c[b.name] ?? '#9aa5b1' } }, h('span.dot'), h('div.branch-text', h('strong', label), h('span', T`${b.subject}，${when(b.time)}`)),
        !local && button(T`下載並切換`, async () => { if (await act(T`正在切換…`, 'getCloudBranch', { name: b.name, from: b.remote })) toast(T`已切換到「${b.name}」`); }, { git: 'Checkout' }),
        h('button.icon-btn', { type: 'button', 'aria-label': T`${label} 的更多選項`, onclick: (e) => menu(e.currentTarget, [
          repo.branch && { label: T`把「${repo.branch}」接到它後面…`, git: 'Rebase', run: () => rebaseOnto(repo.branch, b.name, b.remote) },
          { label: T`刪除遠端的這個分支…`, git: 'Push --delete', danger: true, run: () => deleteRemote(b) }]) }, icon('more', 16)));
    }))]));
}

let STYLES;
Lang.each(() => { STYLES = { 'no-ff': T`留下一筆合併紀錄（Merge commit）`, ff: T`可以的話直接前進，不留紀錄（Fast-forward）`, squash: T`把所有提交壓成一個（Squash）` }; });

function joinPanel(c) {
  const names = pickPair();
  const rebasing = ui.join === 'rebase';
  if (rebasing) loadRebase(); else loadPreview();
  const p = rebasing ? ui.rebase : ui.preview;
  const { from, into } = ui;
  const tab = (id, word, git) => h('button.tab', { type: 'button', role: 'tab', id: `join-${id}`, 'aria-selected': String(ui.join === id), onclick: () => { ui.join = id; render(); } }, term(word, git));
  const foot = !p ? T`正在比對…` : p.error ? p.error
    : rebasing ? (!p.needed ? T`「${from}」已經接在「${into}」的最新版本後面，不需要重排。` : [
      p.commits ? T`會把「${from}」的 ${p.commits} 個提交，重新接到「${into}」的最新版本後面，歷史會變成一直線。` : T`「${from}」沒有自己的提交，會直接前進到「${into}」的最新版本。`,
      p.merges > 0 && [' ', T`其中的 ${p.merges} 個合併紀錄會被攤平。`], p.conflicts.length > 0 && [' ', h('strong', T`可能有 ${p.conflicts.length} 個檔案需要你選擇要保留哪一份。`)], p.pushed > 0 && [' ', h('strong', T`${p.pushed} 個提交已經推送過，之後需要強制推送。`)]])
      : !p.commits ? T`「${into}」已經包含「${from}」的所有內容，不需要合併。`
        : [T`會帶入 ${p.commits} 個提交，更動 ${p.files.length} 個檔案。`, p.conflicts.length > 0 && [' ', h('strong', T`其中 ${p.conflicts.length} 個檔案兩邊都改過，會請你選擇要保留哪一份。`)]];
  return h('section.merge-panel',
    h('div.tabs', { role: 'tablist', 'aria-label': T`整合分支的方式` }, tab('merge', T`合併`, 'Merge'), tab('rebase', T`重排`, 'Rebase')),
    pairRow(c, names, rebasing ? [T`把這個分支的提交`, T`接到這個分支後面`] : [T`把這個分支的成果`, T`放進這個分支`]),
    !rebasing && h('div.style-row', h('label', { for: 'style' }, T`合併的方式`), h('select.input', { id: 'style', onchange: (e) => { ui.style = e.target.value; } }, Object.entries(STYLES).map(([v, t]) => h('option', { value: v, selected: ui.style === v }, t)))),
    h('div.merge-foot', h('p', foot), rebasing ? button(T`開始重排`, () => rebaseOnto(from, into), { kind: 'primary', ico: 'branch', id: 'rebase', disabled: !p?.needed })
      : button(T`開始合併`, joinNow, { kind: 'primary', ico: 'merge', id: 'merge', disabled: !p?.commits })));
}

async function loadRebase() {
  const key = JSON.stringify([ui.from, ui.into, repo.branches.map((b) => b.sha), repo.remoteBranches.map((b) => b.sha)]);
  if (ui.rebaseKey === key) return;
  ui.rebaseKey = key; ui.rebase = null;
  const p = await call('previewRebase', { from: ui.from, onto: ui.into }).catch((e) => ({ error: e.message }));
  if (ui.rebaseKey === key) { ui.rebase = p; render(); }
}

async function joinNow() {
  const { from, into, style } = ui;
  const r = await act(T`正在合併…`, 'mergeBranch', { from, into, style });
  if (!r) return;
  if (r.conflict) toast(T`有些地方兩邊都改過，請選擇要保留哪一份`);
  else if (!r.changed) toast(T`兩邊的內容已經一樣，不需要建立新的提交`);
  else undoable(T`已把「${from}」合併到「${into}」`, r);
}

async function rebaseOnto(from, onto, remote) {
  const label = remote ? `${remote}/${onto}` : onto;
  let p;
  try { p = await call('previewRebase', { from, onto, remote }); } catch (e) { return showError(e); }
  if (!p.needed) return toast(T`「${from}」已經接在「${label}」後面了`);
  if (remote || p.pushed) {
    const yes = await ask({ title: T`把「${from}」接到「${label}」後面？`, text: [T`「${from}」的 ${p.commits} 個提交會重新接到「${label}」的最新版本後面。`, p.pushed > 0 && REWRITE(p.pushed)].filter(Boolean), actions: [CANCEL, { label: T`開始重排`, git: 'Rebase', primary: true, value: true }] });
    if (!yes) return;
  }
  const r = await act(T`正在重排…`, 'rebase', { from, onto, remote });
  if (r) r.conflict ? toast(T`有些地方兩邊都改過，請選擇要保留哪一份`) : undoable(T`已把「${from}」接到「${label}」後面`, r);
}

async function deleteRemote(b) {
  const yes = await ask({ title: T`刪除遠端的「${b.name}」？`, text: [T`「${b.remote}」上的這個分支會被刪除，其他人也會看不到它。`, repo.branches.some((x) => x.name === b.name) ? T`你電腦上的同名分支不受影響。` : T`你的電腦上沒有這個分支，刪除後就找不回來了。`], tone: 'warn', actions: [CANCEL, { label: T`從遠端刪除`, git: 'Delete', danger: true, value: true }] });
  if (yes && await act(T`正在刪除遠端分支…`, 'deleteRemoteBranch', { remote: b.remote, name: b.name })) toast(T`已刪除 ${b.remote}/${b.name}`);
}

/* ───────────── 遠端（Fetch、Pull、Push） ───────────── */

async function fetchNow() {
  const r = await act(T`正在抓取遠端的最新狀態…`, 'fetchRemotes');
  if (r) toast(r.changed ? T`抓取完成，有 ${r.changed} 個遠端分支更新了` : T`抓取完成，沒有新的內容`);
}

async function pullNow() {
  const r = await act(T`正在拉取…`, 'pull', {}, {
    DIVERGED: (e) => ask({ title: T`兩邊都有新的提交`, tone: 'wide', text: [e.message, h('span', T`${h('strong', T`合併`)}：保留兩邊原本的歷史，多一筆合併紀錄。`), h('span', T`${h('strong', T`重排`)}：把你的提交接到遠端的後面，歷史是一直線。`)],
      actions: [CANCEL, { label: T`重排`, git: 'Rebase', value: { mode: 'rebase' } }, { label: T`合併`, git: 'Merge', value: { mode: 'merge' }, primary: true }] }),
  });
  if (!r) return;
  if (r.conflict) return toast(T`遠端和你都改了同一個地方，請選擇要保留哪一份`);
  if (r.downloaded) undoable(T`已拉取 ${r.downloaded} 個提交`, r); else toast(T`已經是最新的了`);
}

async function pushNow(name) {
  const mine = !name || name === repo.branch;
  const r = await act(T`正在推送…`, 'push', { name }, {
    REJECTED: async (e) => {
      const choice = await ask({ title: T`遠端有你這裡沒有的提交`, tone: 'wide', text: [e.message, T`如果是別人推送了新內容，請先拉取。如果是你自己改寫過歷史（重排、修改提交、退回），可以強制推送。`],
        actions: [CANCEL, { label: T`強制推送…`, git: 'Force push', value: 'force' }, ...(mine ? [{ label: T`先拉取`, git: 'Pull', value: 'pull', primary: true }] : [])] });
      if (choice === 'pull') await pullNow();
      if (choice !== 'force') return null;
      return ask({ title: T`用你的版本取代遠端的版本？`, tone: 'warn', text: [T`遠端有、但你這裡沒有的提交，會從遠端的這個分支消失。`, T`如果遠端在你上次抓取之後又有新的提交，這次推送會自動停下來，不會覆蓋。`], actions: [CANCEL, { label: T`強制推送`, git: 'Force with lease', danger: true, value: { force: true } }] });
    },
  });
  if (r) toastTags(r.uploaded ? T`已推送 ${r.uploaded} 個提交到 ${r.remote}/${r.name}` : T`已更新 ${r.remote}/${r.name}`, r.tags);
}

/** 加入遠端，或更換網址（old 有值時） */
async function editRemote(old) {
  const name = h('input.input', { type: 'text', id: 'remote-name', value: repo.remotes.length ? '' : 'origin', maxlength: 60 });
  let args;
  const ok = await askText({
    title: old ? T`更換「${old.name}」的網址` : T`加入遠端`, text: old ? null : T`到 GitHub、GitLab 等網站的專案頁面複製網址，再貼到這裡。`, label: T`專案網址`, value: old?.url ?? '', action: old ? T`更換` : T`加入`, git: 'Remote',
    extra: !old && h('div.field', h('label', { for: 'remote-name' }, T`名稱（第一個通常叫 origin）`), name),
    run: async (v) => { args = { url: v.trim(), name: old?.name ?? name.value.trim() }; if (!args.url) throw new Error(T`請貼上網址。`); if (!args.name) throw new Error(T`請輸入名稱。`); },
  });
  if (ok && await act(T`正在連接…`, old ? 'setRemoteUrl' : 'addRemote', args)) toast(old ? T`已更換網址` : T`已加入遠端，可以拉取或推送了`);
}

function remotePage() {
  if (!repo.remotes.length) return cloudPage();
  const t = repo.tracking[repo.branch];
  const off = repo.traveling || !repo.head;
  const title = repo.traveling ? T`你正在看舊版本` : !t ? T`「${repo.branch}」還沒有推送過` : t.gone ? T`遠端的分支已經被刪除` : t.ahead || t.behind ? T`和遠端有差異` : T`和遠端一致`;
  return h('main.page.scroll', h('div.column',
    h('h1', title),
    h('p.lead', repo.traveling ? T`回到分支的最新版本之後，才能拉取或推送。` : t && !t.gone ? T`「${repo.branch}」對應到 ${t.remote}/${t.name}。` : T`按「推送」，就會在遠端建立同名的分支。`),
    t && !t.gone && h('div.counts', h('div', h('strong', t.ahead), term(T('個提交等待推送', t.ahead), 'Push')), h('div', h('strong', t.behind), term(T('個提交等待拉取', t.behind), 'Pull'))),
    h('p.hint', T`遠端的狀態是上次抓取時看到的。按「抓取」可以更新，不會改變你的檔案。`),
    h('div.row', button(T`推送`, () => pushNow(), { kind: 'primary', ico: 'push', git: 'Push', disabled: off }), button(T`拉取`, pullNow, { ico: 'pull', git: 'Pull', disabled: off }), button(T`抓取`, fetchNow, { ico: 'fetch', git: 'Fetch' }),
      repo.tags.length > 0 && button(T`推送所有標籤`, async () => { if (await act(T`正在推送標籤…`, 'pushTags')) toast(T`已推送所有標籤`); }, { ico: 'tag', git: 'Tags' })),
    h('section.connection', h('div.section-head', h('h2', T`已連接的遠端`), button(T`加入遠端`, () => editRemote(), { ico: 'plus' })),
      h('div.cards', repo.remotes.map((r) => h('div.branch', h('div.branch-text', h('strong', r.name), h('span', r.url)),
        h('button.icon-btn', { type: 'button', 'aria-label': T`${r.name} 的更多選項`, onclick: (e) => menu(e.currentTarget, [
          !r.url.startsWith('file:') && { label: T`在瀏覽器中查看`, run: () => call('openWeb', { name: r.name }).catch(showError) },
          { label: T`更換網址…`, run: () => editRemote(r) },
          { label: T`移除…`, danger: true, run: async () => {
            if (await ask({ title: T`移除遠端「${r.name}」？`, text: T`只會中斷連接。電腦和遠端上的檔案都不會被刪除。`, actions: [CANCEL, { label: T`移除`, primary: true, value: true }] }) && await act(T`正在移除…`, 'removeRemote', { name: r.name })) toast(T`已移除`);
          } }]) }, icon('more', 16))))))));
}

const FULL_PAGES = { save: stagePage, branches: fullBranchPage, stash: stashPage, remote: remotePage, reflog: reflogPage };
