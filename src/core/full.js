'use strict';
/**
 * 完整 Git 模式的操作：暫存區、暫時收起、套用、抵銷、退回、重排、操作紀錄，以及抓取／拉取／推送。
 *
 * 原則和簡單模式相同，另外：
 *  - 會移動分支的操作都回傳 { branch, before, after }，畫面可以用 undoMove 復原。
 *  - 停在衝突時回傳 { conflict: true }，之後用 continueOp、skipOp、abortOp 處理。
 */
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const Lang = require('./lang');
const git = require('./git');

const { T } = Lang;
const { FriendlyError, run } = git;
const {
  SHA, PATCH, FORGET, text, test, splitZ, explain, needSha, inside, gitDir, readMemo, writeMemo, headSha, currentBranch, readStatus, getBranches, listStashes, getTracking,
  findOp, noteConflicts, conflictPath, ensureNoOp, ensureClean, ensureNoClobber, ensureNotCovering, blockerOf, ensureUnlocked, assertBranch, identityEnv, isPushed, checkUrl,
  moveToTrash, removeEmptyDirs, indexChanges, keepEdits, backOut, returnTo, splitPatch, startMerge, tagToDrop, noteGone, dropTags, fetchFrom, matchTags, pushedTags,
} = git.internals;

const LOOSE = { loose: true };
const FROM_STDIN = ['--pathspec-from-file=-', '--pathspec-file-nul'];
/** 這些操作保留原作者，只記下是誰執行的 */
const committer = ({ GIT_COMMITTER_NAME, GIT_COMMITTER_EMAIL }) => ({ GIT_COMMITTER_NAME, GIT_COMMITTER_EMAIL });
const count = async (dir, ...args) => Number(await text(dir, ['rev-list', '--count', ...args]));
const hasConflict = async (dir) => !!(await text(dir, ['ls-files', '-u']));
const isAncestor = (dir, a, b) => test(dir, ['merge-base', '--is-ancestor', a, b]);

/** 兩個版本之間有變動的檔案；filter 例如 'd' 代表不含刪除 */
const pathsBetween = async (dir, a, b, filter) => splitZ(await text(dir, ['diff-tree', '-r', '-z', '--no-renames', '--name-only', ...(filter ? [`--diff-filter=${filter}`] : []), a, b]));
/** 一段提交裡動過的所有檔案 */
async function pathsIn(dir, range, filter) {
  const shas = await text(dir, ['rev-list', ...range]);
  if (!shas) return [];
  return [...new Set(splitZ(await text(dir, ['diff-tree', '--stdin', '-r', '-m', '-z', '--root', '--no-commit-id', '--no-renames', '--name-only', ...(filter ? [`--diff-filter=${filter}`] : [])], { input: shas + '\n' })))];
}

/** 會移動目前分支的操作，共同的事前檢查 */
async function ready(dir) {
  await ensureNoOp(dir);
  const branch = await currentBranch(dir);
  if (!branch) throw new FriendlyError(T`你正在看舊版本。請先回到分支的最新版本，或從這裡建立新分支。`, 'TRAVELING');
  const before = await headSha(dir);
  if (!before) throw new FriendlyError(T`請先建立第一個提交。`, 'UNBORN');
  await ensureClean(dir, LOOSE);
  return { branch, before };
}

/* ───────────── 暫存區 ───────────── */

async function stage(dir, { paths }) {
  const pick = paths && new Set(paths);
  const list = (await readStatus(dir)).filter((c) => c.unstaged && c.unstaged !== 'nested' && (!pick || pick.has(c.path)));
  if (list.length) await run(dir, ['add', '-A', ...FROM_STDIN], { input: list.map((c) => c.path).join('\0') });
  return { count: list.length };
}

async function unstage(dir, { paths }) {
  const pick = paths && new Set(paths);
  const list = (await readStatus(dir)).filter((c) => c.staged && (!pick || pick.has(c.path)));
  if (list.length) await run(dir, ['reset', '-q', ...FROM_STDIN], { input: list.map((c) => c.path).join('\0') });
  return { count: list.length };
}

/** 只暫存（side = unstaged）或只移出（side = staged）檔案裡的某一段 */
async function moveHunk(dir, { path: file, id, side }) {
  inside(dir, file);
  const out = side === 'staged';
  const raw = (await run(dir, ['diff', ...PATCH, ...(out ? ['--cached'] : []), '--', file], { binary: true })).stdout;
  const { head, hunks } = splitPatch(raw);
  const x = hunks.find((k) => k.id === id);
  if (!x) throw new FriendlyError(T`這個檔案剛剛又有變動，請看過新的內容後再試一次。`, 'STALE');
  // 只套用這一段時，前面的段落都沒有套用，所以兩邊的起始行號要一致
  const a = out ? x.b + (x.bn ? 0 : 1) - (x.an ? 0 : 1) : x.a;
  const b = out ? x.b : x.a + (x.an ? 0 : 1) - (x.bn ? 0 : 1);
  const patch = head.filter((l) => !/^(old|new) mode /.test(l)).join('') + `@@ -${a},${x.an} +${b},${x.bn} @@\n${x.body}`;
  await run(dir, ['apply', '--cached', '--whitespace=nowarn', ...(out ? ['-R'] : []), '-'], { input: Buffer.from(patch, 'latin1') });
  return {};
}

/** 提交暫存區的內容。amend：併入上一個提交 */
async function commitStaged(dir, { message, amend = false, force = false, identity }) {
  await ensureNoOp(dir);
  const branch = await currentBranch(dir);
  if (!branch) throw new FriendlyError(T`你正在看舊版本。請先從這裡建立新分支，再提交。`, 'TRAVELING');
  const before = await headSha(dir);
  if (amend && !before) throw new FriendlyError(T`還沒有任何提交可以修改。`, 'NOTHING');
  const list = (await readStatus(dir)).filter((c) => c.staged);
  if (!list.length && !amend) throw new FriendlyError(T`暫存區是空的。請先把要提交的檔案加入暫存區。`, 'NOTHING');
  if (amend && !force && await isPushed(dir, before)) throw new FriendlyError(T`上一個提交已經推送到遠端了。修改之後，需要用「強制推送」才能更新遠端。`, 'PUSHED');
  const env = await identityEnv(dir, identity);
  const msg = message?.trim();
  const args = ['commit', '-q', '--cleanup=whitespace', ...(amend ? ['--amend'] : [])];
  if (amend && !msg) await run(dir, [...args, '--no-edit'], { env });
  else await run(dir, [...args, '-F', '-'], { input: msg || git.autoMessage(list.map((c) => ({ path: c.path, kind: c.staged }))), env });
  return { branch, before, after: await headSha(dir), count: list.length };
}

/** 放棄未暫存的修改，回到暫存區裡的樣子。目前的檔案會先移到垃圾桶。 */
async function discardFiles(dir, { paths, trash }) {
  await ensureNoOp(dir);
  const pick = new Set(paths);
  const list = (await readStatus(dir)).filter((c) => c.unstaged && c.unstaged !== 'nested' && !c.sub && pick.has(c.path));
  if (!list.length) return { count: 0 };
  const away = list.filter((c) => c.unstaged !== 'deleted').map((c) => c.path);
  const back = list.filter((c) => c.unstaged !== 'new').map((c) => c.path);
  await ensureNotCovering(dir, back, { leaving: away });
  await moveToTrash(dir, away, trash);
  if (back.length) await run(dir, ['checkout', '-q', ...FROM_STDIN], { input: back.join('\0') });
  await removeEmptyDirs(dir, list.map((c) => c.path));
  return { count: list.length };
}

/* ───────────── 暫時收起（Stash） ───────────── */

async function findStash(dir, sha) {
  const list = await listStashes(dir);
  const index = list.findIndex((s) => s.sha === needSha(sha));
  if (index < 0) throw new FriendlyError(T`找不到這份收起的修改，它可能已經被刪除。`, 'NO_STASH');
  return { ...list[index], index };
}

/** 收起時一併帶走的新檔案（存在第三個上層提交裡） */
async function stashedNewFiles(dir, sha) {
  const third = (await text(dir, ['show', '-s', '--format=%P', sha])).split(' ')[2];
  if (!third) return { sha: null, files: [] };
  return { sha: third, files: splitZ(await text(dir, ['ls-tree', '-r', '-z', third])).map((l) => { const [info, p] = l.split('\t'); return { path: p, oid: info.split(' ')[2] }; }) };
}

/** 拿掉完全沒有檔案的資料夾。只用 rmdir，裡面有檔案時不會被刪掉 */
async function dropEmptyDir(at) {
  for (const e of await fsp.readdir(at, { withFileTypes: true }).catch(() => [])) if (e.isDirectory()) await dropEmptyDir(path.join(at, e.name));
  await fsp.rmdir(at).catch(() => {});
}

async function stashSave(dir, { message, untracked = true, identity }) {
  await ensureNoOp(dir);
  if (!(await headSha(dir))) throw new FriendlyError(T`請先建立第一個提交，才能暫時收起修改。`, 'UNBORN');
  const list = (await readStatus(dir)).filter((c) => c.unstaged !== 'nested' && (untracked || !c.untracked));
  if (!list.length) throw new FriendlyError(T`沒有可以收起的修改。`, 'NOTHING');
  // 檔案換成同名的資料夾（或反過來）時，Git 收起之後會放不回來，所以先擋下
  await ensureNotCovering(dir, list.filter((c) => c.kind === 'deleted').map((c) => c.path), { leaving: [] });
  await ensureUnlocked(dir, list.filter((c) => c.kind && c.kind !== 'deleted' && !c.sub).map((c) => c.path));
  const env = await identityEnv(dir, identity);
  const top = async () => text(dir, ['rev-parse', '--verify', '-q', 'refs/stash'], { ok: [0, 1] });
  const was = await top();
  // 加入暫存區的是「刪除」、之後又建立同名檔案：Git 會重複收兩份而放不回來，所以先還原成一般的修改
  const again = list.filter((c) => c.staged === 'deleted' && c.unstaged === 'new').map((c) => c.path);
  if (again.length) await unstage(dir, { paths: again });
  // Git 收起新檔案時會用到 :/ 這種寫法，所以這裡不能把路徑都當成純文字
  await run(dir, ['stash', 'push', '-q', ...(untracked ? ['--include-untracked'] : []), '-m', message?.trim() || git.autoMessage(list.map((c) => ({ path: c.path, kind: c.kind ?? 'deleted' })))], { env: { ...env, GIT_LITERAL_PATHSPECS: '0' } });
  const sha = await top();
  if (!sha || sha === was) throw new FriendlyError(T`沒有可以收起的修改。`, 'NOTHING');
  return { sha, count: list.length };
}

/** 收起的修改裡有哪些檔案；每個檔案的 sha 可以直接拿去 getDiff */
async function getStash(dir, { sha }) {
  const item = await findStash(dir, sha);
  const extra = await stashedNewFiles(dir, sha);
  const { files } = await git.getCommit(dir, { sha });
  return { ...item, files: [...files.map((f) => ({ ...f, sha })), ...extra.files.map((f) => ({ path: f.path, kind: 'new', sha: extra.sha }))].sort((a, b) => a.path.localeCompare(b.path, Lang.code)) };
}

/** 放回收起的修改；drop：成功放回後從清單移除 */
async function stashApply(dir, { sha, drop = false, identity }) {
  const item = await findStash(dir, sha);
  await ensureClean(dir, LOOSE);
  const extra = await stashedNewFiles(dir, sha);
  const hit = extra.files.map((f) => blockerOf(dir, f.path)).find(Boolean);
  if (hit) throw new FriendlyError(T`資料夾裡已經有「${hit}」，放回來會蓋掉它。請先把它移到別的地方或改名，再試一次。`, 'CLOBBER', { files: [hit] });
  await ensureNotCovering(dir, await pathsBetween(dir, `${sha}^1`, sha, 'd'));
  await ensureUnlocked(dir, await pathsBetween(dir, `${sha}^1`, sha));
  const env = await identityEnv(dir, identity);
  const head = await headSha(dir);
  for (const f of extra.files) await dropEmptyDir(inside(dir, f.path)); // 同名的空資料夾會讓 Git 放不回新檔案
  const apply = (...more) => run(dir, ['stash', 'apply', '-q', ...more, sha], { env, ok: [0, 1, 128] });
  // 先試著連暫存區的狀態一起還原；做不到時 Git 不會動到任何檔案，再改用一般方式
  let r = await apply('--index');
  if (r.code !== 0 && !(await hasConflict(dir))) r = await apply();
  if (await hasConflict(dir)) {
    await writeMemo(dir, { pending: { type: 'stash', id: `${sha}:${Date.now()}`, sha, head, label: item.message || T`收起的修改` } });
    await noteConflicts(dir);
    return { conflict: true };
  }
  if (r.code !== 0) throw explain(r.stderr + r.stdout);
  if (drop) await stashDrop(dir, { sha });
  return { conflict: false };
}

async function stashDrop(dir, { sha }) {
  const item = await findStash(dir, sha);
  await run(dir, ['stash', 'drop', '-q', `stash@{${item.index}}`]);
  return { sha, raw: item.raw };
}

/** 復原剛剛刪除的那一份 */
async function stashRestore(dir, { sha, raw }) {
  await run(dir, ['stash', 'store', '-q', '-m', String(raw), needSha(sha)]);
  return {};
}

/* ───────────── 停在衝突時的共同處理 ───────────── */

/** 整理剛執行的結果。first：剛開始的動作，失敗時要自動回到原狀 */
async function settle(dir, r, { first = false } = {}) {
  const op = await findOp(dir);
  if (op && (await hasConflict(dir))) { await noteConflicts(dir, op); return { conflict: true }; }
  if (r.code !== 0) {
    if (first && op) { await run(dir, [op.type, '--abort'], { ok: [0, 1, 128] }); }
    if (first) await writeMemo(dir, FORGET);
    throw explain(r.stderr + '\n' + r.stdout);
  }
  if (op) return { conflict: true };
  const { start } = await readMemo(dir);
  const after = await headSha(dir);
  await writeMemo(dir, FORGET);
  return { conflict: false, changed: after !== start?.before, branch: start?.branch, before: start?.before, after };
}

/** 接下來會寫入的檔案；重排時還包括後面每一個提交的檔案 */
const touchedBy = async (dir, op) => [...await indexChanges(dir), ...(op.orig ? await pathsIn(dir, [`HEAD..${op.orig}`]) : [])];

async function continueOp(dir, { identity, trash }) {
  const op = await findOp(dir);
  if (!op) return { conflict: false };
  if (await hasConflict(dir)) throw new FriendlyError(T`還有檔案沒有選擇要保留哪一份。`, 'UNRESOLVED');
  const memo = await readMemo(dir);
  const done = async () => { const after = await headSha(dir); await writeMemo(dir, FORGET); return { conflict: false, type: op.type, branch: memo.start?.branch, before: memo.start?.before, after }; };
  if (op.type === 'stash' || op.type === 'apply') return done();

  const env = await identityEnv(dir, identity);
  // 有衝突的檔案選好之後，又用其他程式調整過的內容也要算進來；其他檔案的修改和這次動作無關，留著不動
  const chosen = new Set((memo.conflicts ?? []).map(conflictPath));
  const late = (await readStatus(dir)).filter((c) => c.unstaged && c.unstaged !== 'nested' && !c.untracked && chosen.has(c.path));
  if (late.length) await run(dir, ['add', '-A', ...FROM_STDIN], { input: late.map((c) => c.path).join('\0') });
  if (op.type === 'merge') { await git.finishMerge(dir, { identity }); return { ...(memo.start ?? {}), conflict: false, type: 'merge', after: await headSha(dir) }; }
  const same = await test(dir, ['diff', '--cached', '--quiet']); // 選完之後和目前的版本完全一樣

  if (op.type === 'squash') {
    if (!same) await run(dir, ['commit', '-q', '--cleanup=whitespace', '-F', '-'], { input: memo.pending.message, env });
    return { ...(await done()), nothing: same };
  }
  if (op.type === 'revert' && !same && op.sha) {
    await run(dir, ['commit', '-q', '--cleanup=whitespace', '-F', '-'], { input: await revertMessage(dir, op.sha), env });
    return done();
  }
  if (op.type === 'rebase' && same) await ensureSomeLeft(dir);
  const { result, ...rest } = await keepEdits(dir, { trash, touches: await touchedBy(dir, op) }, () => proceed(dir, op, { how: op.type !== 'rebase' && same ? '--skip' : '--continue', vanish: same, env: committer(env) }));
  return { ...result, type: op.type, nothing: same && op.type !== 'rebase', ...rest };
}

/** 略過目前這一個提交，繼續後面的 */
async function skipOp(dir, { identity, trash }) {
  const op = await findOp(dir);
  if (!op || !['rebase', 'cherry-pick', 'revert'].includes(op.type)) throw new FriendlyError(T`目前沒有可以略過的提交。`, 'NOTHING');
  const env = committer(await identityEnv(dir, identity));
  if (op.type === 'rebase') await ensureSomeLeft(dir);
  const { result, ...rest } = await keepEdits(dir, { trash, touches: await touchedBy(dir, op), dropping: true }, () => proceed(dir, op, { how: '--skip', vanish: true, env }));
  return { ...result, type: op.type, ...rest };
}

/** 讓停下來的動作往下走。vanish：目前這個提交不會留下來（被略過，或選完之後沒有任何修改） */
async function proceed(dir, op, { how, vanish, env }) {
  if (op.type === 'rebase') await (vanish ? detachNext(dir) : plantRoot(dir, env));
  return settle(dir, await runThrough(dir, [op.type, how], env));
}
/** 重排進行到哪裡。done 是已經做過的步驟（最後一個是目前停住的），todo 是還沒做的 */
async function rebaseSteps(dir) {
  const box = path.join(await gitDir(dir), 'rebase-merge');
  const read = (f) => fsp.readFile(path.join(box, f), 'utf8').catch(() => '');
  const [done, todo, root] = await Promise.all(['done', 'git-rebase-todo', 'squash-onto'].map(read));
  return { done: done.trim().split('\n'), todo, root: root.trim(), write: (s) => fsp.writeFile(path.join(box, 'git-rebase-todo'), s) };
}
const PICK = /^p(?:ick)? ([0-9a-f]+)/;
/** 從第一個提交開始整理時，如果連最後一個提交也不留，整個分支和資料夾都會變成空的 */
async function ensureSomeLeft(dir) {
  const { todo, root } = await rebaseSteps(dir);
  if (root && root === await headSha(dir) && !/^(?!drop |d |#)\S+ /m.test(todo)) throw new FriendlyError(T`這樣就沒有任何提交了，資料夾也會變成空的。請保留這個提交的內容，或是取消整理。`, 'NOTHING');
}
/**
 * 目前這個提交不會留下來時，原本要併入它的下一個提交，會被 Git 併到更前面、使用者沒有選的提交，或是直接卡住。
 * 所以讓下一個提交改成自己獨立。
 */
async function detachNext(dir) {
  const { done, todo, write } = await rebaseSteps(dir);
  const next = todo.replace(/^((?:(?:#.*|d(?:rop)? .*|)\n)*)f(?:ixup)? /, '$1pick ');
  if (PICK.test(done.at(-1)) && next !== todo) await write(next);
}
/** 從第一個提交開始整理，而且第一步就有衝突時，Git 會在歷史最前面多留一個沒有說明的空提交。所以由 App 自己建立第一個提交 */
async function plantRoot(dir, env) {
  const { done, root } = await rebaseSteps(dir);
  const sha = PICK.exec(done.at(-1))?.[1];
  if (!sha || !root || root !== await headSha(dir)) return;
  await run(dir, ['update-ref', '--no-deref', 'HEAD', await copyCommit(dir, sha, { tree: await text(dir, ['write-tree']), parents: '' }, env)]);
}
/** 執行重排。「併入前一個」之後兩邊的修改剛好互相抵銷時，Git 會停住；這時留下沒有內容的提交，繼續做完 */
async function runThrough(dir, args, env, more = {}) {
  // 從第一個提交開始整理時，Git 會先做一個暫時的空提交，連作者也要有名字。電腦沒有設定過 Git 的名字就會失敗，所以在這裡補上。
  // 用 -c 只是預設值，不會改到原本那些提交的作者；用 GIT_AUTHOR_NAME 則會優先採用，所以不用
  const who = ['-c', `user.name=${env.GIT_COMMITTER_NAME}`, '-c', `user.email=${env.GIT_COMMITTER_EMAIL}`];
  let r = await run(dir, [...who, ...args], { env: { ...env, ...more }, ok: [0, 1, 128] });
  while (r.code !== 0 && /would make\s+it empty/i.test(r.stderr + r.stdout)) {
    const { done } = await rebaseSteps(dir);
    const into = PICK.exec(done.findLast((l) => PICK.test(l)))?.[1];
    if (!into || !/^f(ixup)? /.test(done.at(-1))) break;
    await run(dir, ['commit', '-q', '--amend', '--allow-empty', '--no-verify', '--cleanup=whitespace', '-F', '-'], { input: await text(dir, ['show', '-s', '--format=%B', into]), env });
    r = await run(dir, [...who, 'rebase', '--continue'], { env, ok: [0, 1, 128] });
  }
  return r;
}

/** 取消做到一半的動作，回到開始之前的樣子。過程中另外改過的其他檔案會留著 */
async function abortOp(dir, { trash } = {}) {
  const op = await findOp(dir);
  if (!op) return {};
  if (op.type === 'merge') return git.abortMerge(dir, { ...LOOSE, trash });
  if (op.type === 'apply') throw new FriendlyError(T`這個衝突是由其他 Git 工具開始的，無法在這裡取消。請逐一選擇要保留的內容。`, 'NO_ABORT');
  const memo = await readMemo(dir);
  if (op.orig) await ensureNoClobber(dir, op.orig);
  const { lost, beside } = await keepEdits(dir, { trash, touches: await indexChanges(dir), dropping: true }, () => {
    if (op.type === 'rebase') return run(dir, ['rebase', '--abort']);
    return backOut(dir, ['stash', 'squash'].includes(op.type) ? ['reset', '-q', '--merge'] : [op.type, '--abort']);
  });
  if (op.type === 'stash') await removeStashedNewFiles(dir, op.sha);
  await writeMemo(dir, FORGET);
  return { lost, beside, ...(await returnTo(dir, memo.mergeOrigin, LOOSE)) };
}

/** 取消放回時，把剛放回來的新檔案移走。只移除和收起的那一份完全相同的，內容都還在清單裡。 */
async function removeStashedNewFiles(dir, sha) {
  const { files } = await stashedNewFiles(dir, sha);
  const gone = [];
  for (const f of files) {
    const full = path.join(dir, f.path);
    if (!fs.lstatSync(full, { throwIfNoEntry: false })?.isFile()) continue;
    if ((await text(dir, ['hash-object', '--', f.path])) !== f.oid) continue;
    await fsp.rm(full);
    gone.push(f.path);
  }
  await removeEmptyDirs(dir, gone);
}

/* ───────────── 套用、抵銷、退回 ───────────── */

async function baseOf(dir, sha) {
  const parents = (await text(dir, ['show', '-s', '--format=%P', needSha(sha)])).split(' ').filter(Boolean);
  return { merge: parents.length > 1, base: parents[0] ?? (await text(dir, ['hash-object', '-w', '-t', 'tree', '--stdin'], { input: '' })) };
}

/** 把別的分支上的一個提交，套用到目前的分支 */
async function cherryPick(dir, { sha, identity }) {
  const { merge, base } = await baseOf(dir, sha);
  const start = await ready(dir);
  const env = committer(await identityEnv(dir, identity));
  await ensureNotCovering(dir, await pathsBetween(dir, base, sha, 'd'));
  await ensureUnlocked(dir, await pathsBetween(dir, base, sha));
  await writeMemo(dir, { ...FORGET, start });
  const r = await run(dir, ['cherry-pick', '--allow-empty', '--empty=drop', ...(merge ? ['-m', '1'] : []), sha], { env, ok: [0, 1, 128] });
  const done = await settle(dir, r, { first: true });
  if (!done.conflict && !done.changed) throw new FriendlyError(T`目前的分支已經有這個提交的內容了，不需要再套用。`, 'SAME');
  return done;
}

const revertMessage = async (dir, sha) => `${T`抵銷「${await text(dir, ['show', '-s', '--format=%s', sha])}」`}\n\nThis reverts commit ${sha}.`;

/** 建立一個內容相反的提交，抵銷某個提交的修改 */
async function revert(dir, { sha, identity }) {
  const { merge, base } = await baseOf(dir, sha);
  const start = await ready(dir);
  if (!(await isAncestor(dir, sha, 'HEAD'))) throw new FriendlyError(T`這個提交不在目前的分支上，不需要抵銷。`, 'NOT_HERE');
  const env = await identityEnv(dir, identity);
  await ensureNotCovering(dir, await pathsBetween(dir, sha, base, 'd'));
  await ensureUnlocked(dir, await pathsBetween(dir, sha, base));
  await writeMemo(dir, { ...FORGET, start });
  // 先不提交，才能直接用自己的說明一次完成
  const r = await run(dir, ['revert', '--no-commit', ...(merge ? ['-m', '1'] : []), sha], { env, ok: [0, 1, 128] });
  if (r.code === 0) {
    try {
      if (await test(dir, ['diff', '--cached', '--quiet'])) throw new FriendlyError(T`目前的內容裡已經沒有這個提交的修改了，不需要抵銷。`, 'SAME');
      await run(dir, ['commit', '-q', '--no-verify', '--cleanup=whitespace', '-F', '-'], { input: await revertMessage(dir, sha), env });
    } catch (e) {
      await run(dir, ['revert', '--abort'], { ok: [0, 1, 128] });
      await writeMemo(dir, FORGET);
      throw e;
    }
  }
  return settle(dir, r, { first: true });
}

/** 退回之前先告訴使用者會影響幾個提交 */
async function previewReset(dir, { sha }) {
  const total = await count(dir, `${needSha(sha)}..HEAD`);
  return { count: total, pushed: total - (await count(dir, `${sha}..HEAD`, '--not', '--remotes')) };
}

/** soft：只移動分支；mixed：連暫存區一起重設；hard：檔案也變回當時的樣子 */
async function reset(dir, { sha, mode }) {
  needSha(sha);
  if (!['soft', 'mixed', 'hard'].includes(mode)) throw new FriendlyError(T`請選擇退回的方式。`, 'BAD_CHOICE');
  await ensureNoOp(dir);
  const branch = await currentBranch(dir);
  if (!branch) throw new FriendlyError(T`你正在看舊版本。請先回到分支的最新版本。`, 'TRAVELING');
  const before = await headSha(dir);
  if (mode === 'hard') {
    // 先確認沒有未提交的修改，所以用比較安全的 --keep 就能得到相同的結果
    await ensureClean(dir, LOOSE);
    await ensureNoClobber(dir, sha);
    await run(dir, ['reset', '-q', '--keep', sha]);
  } else await run(dir, ['reset', '-q', `--${mode}`, sha]);
  return { branch, before, after: await headSha(dir), mode };
}

/** 把分支移回動作之前的位置 */
async function undoMove(dir, { branch, before, after, mode = 'hard' }) {
  if ((await currentBranch(dir)) !== branch || (await headSha(dir)) !== after) {
    throw new FriendlyError(T`在那之後又有新的變動，無法直接復原。可以到「操作紀錄」找到原本的提交。`, 'STALE');
  }
  return reset(dir, { sha: before, mode });
}

/* ───────────── 合併的不同方式 ───────────── */

/** style：no-ff | ff | squash */
async function mergeBranch(dir, { from, into, style = 'no-ff', identity }) {
  await assertBranch(dir, into);
  const before = await text(dir, ['rev-parse', '--verify', `refs/heads/${into}`]);
  const start = { branch: into, before };
  if (style !== 'squash') {
    const r = await git.merge(dir, { from, into, style, identity, loose: true });
    if (r.conflict) { await writeMemo(dir, { start }); return r; }
    return { ...r, ...start, after: await headSha(dir) };
  }
  if (from === into) throw new FriendlyError(T`請選擇兩個不同的分支。`, 'SAME');
  await assertBranch(dir, from);
  await ensureClean(dir, LOOSE);
  const env = await identityEnv(dir, identity);
  const original = await currentBranch(dir);
  await git.switchBranch(dir, { name: into, loose: true });
  try {
    const ref = `refs/heads/${from}`;
    await ensureNoClobber(dir, ref);
    const titles = (await text(dir, ['log', '--no-merges', '--reverse', '--format=- %s', `HEAD..${ref}`]));
    const message = `${T`合併「${from}」到「${into}」（壓成一個提交）`}\n\n${titles}`;
    const r = await run(dir, ['merge', '--squash', '-q', '--allow-unrelated-histories', ref], { env, ok: [0, 1, 2, 128] });
    if (await hasConflict(dir)) {
      await writeMemo(dir, { ...FORGET, start, mergeOrigin: original, pending: { type: 'squash', id: `${await text(dir, ['rev-parse', ref])}:${Date.now()}`, head: before, label: from, message } });
      await noteConflicts(dir);
      return { conflict: true };
    }
    if (r.code !== 0) throw explain(r.stderr + r.stdout);
    if (await test(dir, ['diff', '--cached', '--quiet'])) return { conflict: false, changed: false };
    try { await run(dir, ['commit', '-q', '--cleanup=whitespace', '-F', '-'], { input: message, env }); } catch (e) {
      await run(dir, ['reset', '-q', '--merge']); // 沒有通過專案的自動檢查，回到合併之前
      throw e;
    }
    return { conflict: false, changed: true, ...start, after: await headSha(dir) };
  } catch (e) {
    if (original && original !== into) await git.switchBranch(dir, { name: original, loose: true }).catch(() => {});
    throw e;
  }
}

/* ───────────── 重排（Rebase） ───────────── */

// 明確指定每個選項，結果才不會因為電腦上的個人設定、或 Mac 與 Windows 的預設值而不同
const REBASE = ['--merge', '--no-autosquash', '--no-autostash', '--no-update-refs', '--no-rebase-merges', '--empty=drop'];

async function refOf(dir, name, remote) {
  const ref = remote ? `refs/remotes/${remote}/${name}` : `refs/heads/${name}`;
  const label = remote ? `${remote}/${name}` : name;
  if (!name || !(await test(dir, ['show-ref', '--verify', '-q', ref]))) throw new FriendlyError(T`找不到分支「${label}」。`, 'NO_BRANCH');
  return { ref, label };
}

async function previewRebase(dir, { from, onto, remote }) {
  await assertBranch(dir, from);
  const a = `refs/heads/${from}`;
  const { ref: b } = await refOf(dir, onto, remote);
  if (await isAncestor(dir, b, a)) return { commits: 0, needed: false };
  const commits = await count(dir, '--no-merges', `${b}..${a}`);
  const fresh = await count(dir, '--no-merges', `${b}..${a}`, '--not', '--remotes');
  const r = await run(dir, ['merge-tree', '--write-tree', '--name-only', '--no-messages', '--allow-unrelated-histories', '-z', b, a], { ok: [0, 1] });
  return { needed: true, commits, merges: await count(dir, '--merges', `${b}..${a}`), pushed: commits - fresh, conflicts: r.code === 1 ? splitZ(r.stdout).slice(1) : [] };
}

/** 把目前分支的提交，重新接到 ref 的後面 */
async function replay(dir, { ref, label, identity }) {
  const start = { ...(await ready(dir)), label };
  if (await isAncestor(dir, ref, 'HEAD')) return { conflict: false, changed: false };
  await ensureNoClobber(dir, ref);
  await ensureNotCovering(dir, await pathsIn(dir, [`${ref}..HEAD`], 'd'));
  await ensureUnlocked(dir, await pathsIn(dir, [`${ref}..HEAD`]));
  const env = committer(await identityEnv(dir, identity));
  await writeMemo(dir, { ...FORGET, start });
  const r = await run(dir, ['rebase', '-q', ...REBASE, ref], { env, ok: [0, 1, 128] });
  return settle(dir, r, { first: true });
}

async function rebase(dir, { from, onto, remote, identity }) {
  await assertBranch(dir, from);
  const target = await refOf(dir, onto, remote);
  if (!remote && from === onto) throw new FriendlyError(T`請選擇兩個不同的分支。`, 'SAME');
  await ensureClean(dir, LOOSE);
  const original = await currentBranch(dir);
  await git.switchBranch(dir, { name: from, loose: true });
  try {
    const r = await replay(dir, { ...target, identity });
    if (r.conflict && original !== from) await writeMemo(dir, { mergeOrigin: original });
    return r;
  } catch (e) {
    if (original && original !== from) await git.switchBranch(dir, { name: original, loose: true }).catch(() => {});
    throw e;
  }
}

/** 列出從 sha 到最新的提交（由新到舊），準備整理 */
async function planHistory(dir, { sha }) {
  needSha(sha);
  if (!(await currentBranch(dir))) throw new FriendlyError(T`你正在看舊版本。請先回到分支的最新版本。`, 'TRAVELING');
  if (!(await isAncestor(dir, sha, 'HEAD'))) throw new FriendlyError(T`這個提交不在目前的分支上。`, 'NOT_HERE');
  const parent = (await text(dir, ['show', '-s', '--format=%P', sha])).split(' ')[0] || null;
  const range = parent ? [`${parent}..HEAD`] : ['HEAD'];
  if (await count(dir, '--merges', ...range)) throw new FriendlyError(T`這一段歷史裡有合併，整理會讓合併消失。請改選合併之後的提交。`, 'MERGES');
  if (await count(dir, ...range) > 50) throw new FriendlyError(T`一次最多整理 50 個提交，請選擇比較新的提交。`, 'TOO_MANY');
  const fresh = new Set((await text(dir, ['rev-list', ...range, '--not', '--remotes'])).split('\n'));
  const commits = splitZ(await text(dir, ['log', '-z', '--topo-order', '--format=%H%x1f%an%x1f%ct%x1f%B', ...range])).map((l) => {
    const [id, author, time, body] = l.split('\x1f');
    return { sha: id, author, time: Number(time), message: body.trim(), pushed: !fresh.has(id) };
  });
  return { base: parent, commits };
}

/**
 * 整理提交：steps 由舊到新，action 為 pick（保留）、squash（併入前一個）、drop（移除）。
 * 說明有改的提交，會先做出內容相同、只換說明的替身，重排時直接採用，所以不需要開啟文字編輯器。
 */
async function editHistory(dir, { sha, steps, identity }) {
  const plan = await planHistory(dir, { sha });
  const known = new Map(plan.commits.map((c) => [c.sha, c]));
  if (steps.length !== known.size || new Set(steps.map((s) => s.sha)).size !== known.size || steps.some((s) => !known.has(s.sha))) {
    throw new FriendlyError(T`在那之後又有新的提交，請重新開啟再整理一次。`, 'STALE');
  }
  const start = { ...(await ready(dir)), label: T`前面的提交` };
  const full = await identityEnv(dir, identity);
  const env = committer(full);
  const lines = [];
  let kept = 0;
  let touched = steps.some((s, i) => s.sha !== plan.commits[plan.commits.length - 1 - i].sha);
  for (const s of steps) {
    if (s.action === 'drop') { lines.push(`drop ${s.sha}`); touched = true; continue; }
    if (s.action === 'squash') {
      if (!kept) throw new FriendlyError(T`最早的提交前面沒有東西可以併入，請改選「保留」。`, 'BAD_CHOICE');
      lines.push(`fixup ${s.sha}`); touched = true; continue;
    }
    kept++;
    const message = s.message?.trim();
    if (message && message !== known.get(s.sha).message) { lines.push(`pick ${await copyCommit(dir, s.sha, { message }, env)}`); touched = true; }
    else lines.push(`pick ${s.sha}`);
  }
  if (!kept) throw new FriendlyError(T`至少要保留一個提交。想全部拿掉的話，請改用「退回到這裡」。`, 'NOTHING');
  if (!touched) return { conflict: false, changed: false };

  const range = plan.base ? [`${plan.base}..HEAD`] : ['HEAD'];
  await ensureNotCovering(dir, await pathsIn(dir, range, 'd'));
  await ensureUnlocked(dir, await pathsIn(dir, range));
  await writeMemo(dir, { ...FORGET, start });
  const todo = path.join(await gitDir(dir), 'gitsimple-todo');
  await fsp.writeFile(todo, lines.join('\n') + '\n');
  try {
    // 用環境變數帶入路徑，就不必擔心資料夾名稱裡的空格和引號
    // 換過順序後變成空的提交也留著：後面的提交要併入它時，才不會併到更前面、不在整理範圍裡的提交
    const r = await runThrough(dir, ['-c', 'sequence.editor=cat "$GIT_SIMPLE_TODO" >', '-c', 'rebase.missingCommitsCheck=ignore', 'rebase', '-q', '-i', ...REBASE, '--empty=keep', plan.base ?? '--root'],
      env, { GIT_SIMPLE_TODO: todo.replace(/\\/g, '/') });
    return await settle(dir, r, { first: true });
  } finally { await fsp.rm(todo, { force: true }); }
}

/** 做一個作者和時間都相同的提交，只換掉 change 裡指定的部分（說明、內容、前一個提交） */
async function copyCommit(dir, sha, change, env) {
  const [tree, parents, name, email, date, message] = (await text(dir, ['show', '-s', '--date=raw', '--format=%T%x00%P%x00%an%x00%ae%x00%ad%x00%B', sha])).split('\0');
  const c = { tree, parents, message, ...change };
  return text(dir, ['commit-tree', c.tree, ...c.parents.split(' ').filter(Boolean).flatMap((p) => ['-p', p]), '-F', '-'],
    { input: `${c.message.trimEnd()}\n`, env: { ...env, GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_AUTHOR_DATE: date } });
}

/* ───────────── 操作紀錄（Reflog）與逐行追溯（Blame） ───────────── */

const short = (s) => s.replace(/\b([0-9a-f]{7})[0-9a-f]{33,57}\b/g, '$1').replace(/refs\/(heads|remotes|tags)\//g, '');
/** [Git 的紀錄, 白話, 原詞, 補充說明]；沒有補充說明時，畫面會顯示那個提交的說明 */
let LOGS;
Lang.each(() => { LOGS = [
  [/^commit \(amend\): ([\s\S]*)/, T`修改提交#操作紀錄`, 'Amend'], [/^commit \(merge\): ([\s\S]*)/, T`合併#操作紀錄`, 'Merge'], [/^commit(?: \([^)]*\))?: ([\s\S]*)/, T`提交#操作紀錄`, 'Commit'],
  [/^checkout: moving from (.*) to (.*)/, T`切換#操作紀錄`, 'Checkout', (m, subject) => `${SHA.test(m[1]) ? T`舊版本` : m[1]} → ${SHA.test(m[2]) ? T`「${subject}」` : m[2]}`],
  [/^reset: /, T`退回#操作紀錄`, 'Reset'], [/^rebase[^:]*\(abort\)/, T`取消重排#操作紀錄`, 'Rebase'],
  [/^rebase[^:]*\(start\)/, T`重排#操作紀錄`, 'Rebase', () => T`開始#操作紀錄`], [/^rebase[^:]*\(finish\)/, T`重排#操作紀錄`, 'Rebase', () => T`完成#操作紀錄`], [/^rebase[^:]*: ([\s\S]*)/, T`重排#操作紀錄`, 'Rebase'],
  [/^cherry-pick[^:]*: ([\s\S]*)/, T`套用#操作紀錄`, 'Cherry-pick'], [/^revert[^:]*: ([\s\S]*)/, T`抵銷#操作紀錄`, 'Revert'],
  [/^Branch: renamed (.*) to (.*)/, T`分支改名#操作紀錄`, 'Rename', (m) => `${m[1]} → ${m[2]}`], [/^pull/, T`拉取#操作紀錄`, 'Pull'], [/^merge ([^:]*)/, T`合併#操作紀錄`, 'Merge'], [/^clone: /, T`下載專案#操作紀錄`, 'Clone'],
]; });

/** 目前位置移動過的每一步，由新到舊。就算提交已經不在任何分支上，也能從這裡找回來。 */
async function getReflog(dir, { limit = 200 } = {}) {
  if (!(await headSha(dir))) return { entries: [], more: false };
  const n = Math.min(Number(limit) || 200, 3000);
  const out = await text(dir, ['log', '-g', '-z', '--date=unix', `--max-count=${n + 1}`, '--no-patch', '--format=%H%x1f%gd%x1f%gs%x1f%an%x1f%ct%x1f%s', 'HEAD', '--'], { ok: [0, 128] });
  const all = splitZ(out).map((l) => l.split('\x1f'));
  // 儲存版本時會順便整理暫存區，留下「退回到 HEAD」的紀錄；位置沒有移動，不需要顯示
  const entries = all.filter(([, , raw]) => raw !== 'reset: moving to HEAD').map(([sha, at, raw, author, time, subject]) => {
    const [re, what = T`其他#操作紀錄`, term = '', say = (m) => m[1] ?? ''] = LOGS.find(([x]) => x.test(raw)) ?? [/^([\s\S]*)$/];
    return { sha, at: Number(/\{(\d+)\}/.exec(at)?.[1] ?? time), what, git: term, detail: short(say(re.exec(raw), subject)), author, time: Number(time), subject };
  });
  return { entries, more: all.length > n };
}

/** 每一行最後是誰、在哪個提交改的。sha 為空時看目前的檔案 */
async function blame(dir, { sha, path: file }) {
  inside(dir, file);
  const raw = (await run(dir, ['blame', '--line-porcelain', ...(sha ? [needSha(sha)] : []), '--', file], { binary: true })).stdout.toString('latin1');
  const utf8 = (s) => Buffer.from(s, 'latin1').toString('utf8');
  const lines = [];
  let cur = {};
  let truncated = false;
  for (const l of raw.split('\n')) {
    if (l[0] === '\t') {
      if (lines.length >= 5000) { truncated = true; break; }
      lines.push({ ...cur, n: lines.length + 1, text: l.slice(1).replace(/\r$/, '') });
      cur = {};
    } else if (!cur.sha) { const id = l.split(' ')[0]; if (id) cur.sha = id; }
    else if (l.startsWith('author ')) cur.author = utf8(l.slice(7));
    else if (l.startsWith('author-time ')) cur.time = Number(l.slice(12));
    else if (l.startsWith('summary ')) cur.subject = utf8(l.slice(8));
  }
  const body = Buffer.from(lines.map((l) => l.text).join('\n'), 'latin1');
  if (body.includes(0)) throw new FriendlyError(T`這種檔案沒有分行，無法逐行查看。`, 'BINARY');
  let out = null;
  for (const enc of ['utf-8', 'big5']) { try { out = new TextDecoder(enc, { fatal: true, ignoreBOM: true }).decode(body).split('\n'); break; } catch { /* 換下一種編碼 */ } }
  if (!out) throw new FriendlyError(T`無法辨識這個檔案的文字編碼。`, 'BINARY');
  return { lines: lines.map((l, i) => ({ ...l, text: out[i], pending: /^0+$/.test(l.sha) })), truncated };
}

/* ───────────── 遠端（Fetch、Pull、Push） ───────────── */

const remoteNames = async (dir) => (await text(dir, ['remote'])).split('\n').filter(Boolean);
async function needRemote(dir, name) {
  const names = await remoteNames(dir);
  if (!names.length) throw new FriendlyError(T`還沒有連接遠端。`, 'NO_REMOTE');
  if (name && !names.includes(name)) throw new FriendlyError(T`找不到遠端「${name}」。`, 'NO_REMOTE');
  return name ?? (names.includes('origin') ? 'origin' : names[0]);
}

/** 某個分支對應到遠端的哪裡；還沒設定時，預設為同名分支 */
async function counterpart(dir, branch) {
  const track = (await getTracking(dir))[branch];
  const remote = await needRemote(dir, track && (await remoteNames(dir)).includes(track.remote) ? track.remote : undefined);
  const name = track?.remote === remote ? track.name : branch;
  const ref = `refs/remotes/${remote}/${name}`;
  return { remote, name, ref, sha: (await text(dir, ['rev-parse', '--verify', '-q', ref], { ok: [0, 1] })) || null };
}

/** 只下載遠端的最新狀態，不會改變任何檔案 */
async function fetchRemotes(dir, _args, net = {}) {
  await needRemote(dir);
  const look = async () => (await getBranches(dir)).remote.map((r) => `${r.remote}/${r.name} ${r.sha}`);
  const was = new Set(await look());
  await fetchFrom(dir, ['--prune', '--all'], net);
  return { changed: (await look()).filter((r) => !was.has(r)).length };
}

/** 抓取並整合到目前的分支。兩邊都有新提交時，要指定 mode：merge | rebase */
async function pull(dir, { mode, allowUnrelated = false, identity }, net = {}) {
  await ensureNoOp(dir);
  const branch = await currentBranch(dir);
  if (!branch) throw new FriendlyError(T`你正在看舊版本，請先回到分支的最新版本再拉取。`, 'TRAVELING');
  const before = await headSha(dir);
  if (!before) throw new FriendlyError(T`請先建立第一個提交，再從遠端拉取。`, 'UNBORN');
  const { remote } = await counterpart(dir, branch);
  await fetchFrom(dir, ['--prune', remote], net);
  const { name, ref, sha } = await counterpart(dir, branch);
  if (!sha) throw new FriendlyError(T`遠端「${remote}」上還沒有「${name}」這個分支，請先推送。`, 'NO_UPSTREAM');
  const downloaded = await count(dir, `HEAD..${ref}`);
  if (!downloaded) return { downloaded: 0, conflict: false, changed: false };
  await ensureClean(dir, LOOSE);
  const start = { branch, before };
  if (!(await count(dir, `${ref}..HEAD`))) {
    await ensureNoClobber(dir, ref);
    await run(dir, ['merge', '-q', '--ff-only', ref]);
    return { downloaded, conflict: false, changed: true, ...start, after: await headSha(dir) };
  }
  const label = `${remote}/${name}`;
  if (!mode) throw new FriendlyError(T`「${branch}」和「${label}」都有對方沒有的提交，請選擇整合的方式。`, 'DIVERGED', { downloaded, label });
  if (mode === 'rebase') return { downloaded, ...(await replay(dir, { ref, label, identity })) };
  const related = await test(dir, ['merge-base', 'HEAD', ref]);
  if (!related && !allowUnrelated) throw new FriendlyError(T`遠端上已經有其他內容，和這個資料夾沒有關係。要把兩邊的內容放在一起嗎？`, 'UNRELATED');
  const r = await startMerge(dir, { ref, label, message: T`合併 ${label} 的更新`, env: await identityEnv(dir, identity), extra: related ? [] : ['--allow-unrelated-histories'] });
  if (r.conflict) { await writeMemo(dir, { start }); return { downloaded, conflict: true }; }
  return { downloaded, ...r, ...start, after: await headSha(dir) };
}

/** 推送一個分支。force：遠端和本機已經分岔時，以本機為準（遠端有沒看過的新提交時仍會拒絕） */
async function push(dir, { name, force = false }, net = {}) {
  const branch = name ?? (await currentBranch(dir));
  if (!branch) throw new FriendlyError(T`你正在看舊版本，請先回到分支的最新版本再推送。`, 'TRAVELING');
  if (!(await headSha(dir))) throw new FriendlyError(T`請先建立第一個提交，再推送。`, 'UNBORN');
  await assertBranch(dir, branch);
  const to = await counterpart(dir, branch);
  const uploaded = await count(dir, `refs/heads/${branch}`, '--not', `--remotes=${to.remote}`);
  const lease = force ? [`--force-with-lease=refs/heads/${to.name}:${to.sha ?? ''}`] : [];
  const finish = to.remote === (await needRemote(dir)) ? await matchTags(dir, to.remote, net) : () => ({}); // 只和主要的遠端保持一致
  let out;
  try {
    out = await run(dir, ['push', '--porcelain', '--progress', '--follow-tags', '-u', ...lease, to.remote, `refs/heads/${branch}:refs/heads/${to.name}`], { network: true, ...net });
  } catch (e) {
    if (e.code === 'REJECTED') throw new FriendlyError(T`遠端的「${to.name}」有你這裡沒有的提交，所以沒有推送。`, 'REJECTED', e.data);
    throw e;
  }
  return { uploaded, remote: to.remote, name: to.name, tags: await finish(out.stdout) };
}

async function pushTags(dir, { remote }, net = {}) {
  const { stdout } = await run(dir, ['push', '--porcelain', '--progress', await needRemote(dir, remote), '--tags'], { network: true, ...net, ok: [0, 1] });
  const list = pushedTags(stdout);
  const clash = list.filter((t) => t.why.includes('already exists')).map((t) => T`「${t.name}」`);
  if (clash.length) throw new FriendlyError(T('遠端已經有同名的標籤{0}，標示的是別的提交，所以沒有推送。其他標籤都推送了。', clash.slice(0, 5).join(T`、`), clash.length), 'TAG_CLASH');
  if (list.some((t) => t.mark === '!')) throw new FriendlyError(T`遠端不接受其中的標籤，可能是受到保護。`, 'TAG_REFUSED', stdout);
  return {};
}

/** 刪除標籤。remote：連遠端上的也一起刪除；遠端沒有成功的話，這裡的也會留著。沒有選的話和 Git 一樣，之後抓取時可能會再下載回來 */
async function dropTag(dir, { name, remote, force }, net = {}) {
  const id = await tagToDrop(dir, { name, force });
  const ref = `refs/tags/${name}`;
  for (const r of remote ? await remoteNames(dir) : []) {
    const found = await text(dir, ['ls-remote', '--refs', '--tags', r, ref], { network: true, ...net });
    if (!found.split('\n').some((l) => l.endsWith(`\t${ref}`))) continue;
    const { code, stdout, stderr } = await run(dir, ['push', '--porcelain', r, `:${ref}`], { network: true, ...net, ok: [0, 1] });
    if (code) throw new FriendlyError(T`遠端「${r}」不允許刪除這個標籤，可能是受到保護，所以沒有刪除。`, 'TAG_REFUSED', `${stderr}\n${stdout}`);
  }
  if (remote) {
    await noteGone(dir, { name, id });
    const { cloudTags } = await readMemo(dir);
    if (cloudTags) { delete cloudTags.tags[name]; await writeMemo(dir, { cloudTags }); } // 之後又救回來時，要當成新加的標籤
  }
  await dropTags(dir, [[name, id]]);
  return { name, id };
}

async function deleteRemoteBranch(dir, { remote, name }, net = {}) {
  const { ref } = await refOf(dir, name, await needRemote(dir, remote));
  const sha = await text(dir, ['rev-parse', ref]);
  await run(dir, ['push', '--progress', `--force-with-lease=refs/heads/${name}:${sha}`, remote, `:refs/heads/${name}`], { network: true, ...net });
  return {};
}

async function addRemote(dir, { name, url }, net = {}) {
  const clean = git.cleanName(name).replace(/\//g, '-');
  if (!clean) throw new FriendlyError(T`請輸入遠端名稱。`, 'BAD_NAME');
  if ((await remoteNames(dir)).some((n) => n.toLowerCase() === clean.toLowerCase())) throw new FriendlyError(T`已經有叫做「${clean}」的遠端了，請換一個名稱。`, 'EXISTS');
  const u = checkUrl(url);
  await run(dir, ['ls-remote', '--heads', '--', u], { network: true, ...net });
  await run(dir, ['remote', 'add', clean, u]);
  await fetchFrom(dir, [clean], net);
  return { name: clean };
}

async function setRemoteUrl(dir, { name, url }, net = {}) {
  const remote = await needRemote(dir, name);
  const u = checkUrl(url);
  await run(dir, ['ls-remote', '--heads', '--', u], { network: true, ...net });
  await run(dir, ['remote', 'set-url', remote, u]);
  return {};
}

async function removeRemote(dir, { name }) {
  await run(dir, ['remote', 'remove', await needRemote(dir, name)]);
  return {};
}

module.exports = {
  stage, unstage, moveHunk, commitStaged, discardFiles,
  stashSave, getStash, stashApply, stashDrop, stashRestore,
  continueOp, skipOp, abortOp,
  cherryPick, revert, previewReset, reset, undoMove,
  mergeBranch, previewRebase, rebase, planHistory, editHistory,
  getReflog, blame,
  fetchRemotes, pull, push, pushTags, dropTag, deleteRemoteBranch, addRemote, setRemoteUrl, removeRemote,
};
