'use strict';
/**
 * 隨機亂按測試：隨機修改檔案、儲存、合併、重排、收起、取消……每一步之後都檢查：
 *  - 使用者寫在資料夾裡的內容還找得到（資料夾、垃圾桶，或任何一個提交、收起的修改）
 *  - 失敗時檔案沒有被改動、有說清楚原因，而且不會卡在做到一半的狀態
 * 用法：npm run test:random -- [同時幾組] [每組幾輪] [每輪幾步] [起始種子]
 * 前面加上 LIKE_WINDOWS=1，會改用 Windows 內建 Git 的預設值。同一個種子每次結果都一樣，方便重現問題；種子是奇數測完整 Git 模式，偶數測簡單模式。
 * 每四個種子裡有兩個，會更常把檔案和同名的資料夾互換、暫存、取消提交，而且常常只放棄其中幾個檔案。
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const NAMES = ['a.txt', 'b.txt', '資料/一.txt', '資料/二.txt', '名單', '照片 (1).txt', 'c'];
const tokensIn = (s) => new Set(s.match(/T\d+_\d+(?!\d)/g) ?? []);
/** 固定種子的亂數 */
const random = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** 資料夾裡所有的檔案（不含 .git） */
const filesIn = (root) => (fs.existsSync(root) ? fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(root, path.join(e.parentPath, e.name))).filter((f) => !f.startsWith(`.git${path.sep}`)).sort() : []);

async function round(seed, steps, stats, bugs) {
  const { git, identity, project } = require('./helpers');
  const full = require('../src/core/full');
  const rand = random(seed * 7919);
  const pick = (l) => l[Math.floor(rand() * l.length)];
  const chance = (x) => rand() < x;
  const some = (l) => l.filter(() => chance(0.5));
  const loose = seed % 2 === 1;
  const messy = seed % 4 < 2;
  const [EDIT, ADD, REMOVE, TO_DIR, TO_FILE, ENDING, RESAVE] = messy ? [0.3, 0.4, 0.48, 0.7, 0.84, 0.88, 0.94] : [0.5, 0.66, 0.78, 0.84, 0.88, 0.91, 0.95];
  const often = (fn) => Array(messy ? 5 : 1).fill(fn);
  const p = await project();
  const { dir } = p;
  const at = (f) => path.join(dir, f);
  const write = (f, c) => { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), c); };
  const snapshot = () => Object.fromEntries(filesIn(dir).map((f) => [f, fs.readFileSync(at(f), 'utf8')]));
  const log = [];
  const aside = [];
  let n = 0;
  let floor = null; // 整理提交時，範圍之前的那一個提交，不可以被改到
  const token = () => `T${seed}_${++n}`;
  const bug = (what) => bugs.push(`種子 ${seed}（${loose ? '完整' : '簡單'}模式）：${what}\n   最後幾步：\n     ${log.slice(-14).join('\n     ')}`);

  /** 使用者用其他程式做的事 */
  const human = () => {
    const files = filesIn(dir); const r = rand();
    try {
      if (r < EDIT && files.length) { const f = pick(files); const l = fs.readFileSync(at(f), 'utf8').split('\n'); l[Math.floor(rand() * Math.min(6, l.length))] = token(); fs.writeFileSync(at(f), l.join('\n')); log.push(`改 ${f}`); }
      else if (r < ADD) { const f = chance(0.6) ? pick(NAMES) : `新${Math.floor(rand() * 5)}.txt`; if (!fs.existsSync(at(f))) { write(f, `${token()}\n${'y\n'.repeat(5)}`); log.push(`新增 ${f}`); } }
      else if (r < REMOVE && files.length > 2) { const f = pick(files); fs.unlinkSync(at(f)); log.push(`刪除 ${f}`); }
      else if (r < TO_DIR && files.length) { const f = pick(files.filter((x) => !x.includes(path.sep))); if (f) { fs.unlinkSync(at(f)); write(`${f}/裡面.txt`, `${token()}\n`); log.push(`${f} 換成資料夾`); } }
      else if (r < TO_FILE && fs.existsSync(at('資料')) && fs.statSync(at('資料')).isDirectory()) { fs.rmSync(at('資料'), { recursive: true }); write('資料', `${token()}\n`); log.push('資料 換成檔案'); }
      else if (r < ENDING && files.length) { const f = pick(files); const s = fs.readFileSync(at(f), 'utf8'); fs.writeFileSync(at(f), s.includes('\r\n') ? s.replaceAll('\r\n', '\n') : s.replaceAll('\n', '\r\n')); log.push(`換行格式 ${f}`); }
      else if (r < RESAVE && files.length) { const f = pick(files); fs.writeFileSync(at(f), fs.readFileSync(at(f))); const d = new Date(Date.now() + 3000 + n * 1000); fs.utimesSync(at(f), d, d); log.push(`重新存檔 ${f}`); }
      else if (files.length) { const f = pick(files); const to = `改名${Math.floor(rand() * 4)}.txt`; if (!fs.existsSync(at(to))) { fs.renameSync(at(f), at(to)); log.push(`改名 ${f} → ${to}`); } }
    } catch (e) { if (!['ENOTDIR', 'EEXIST', 'EISDIR'].includes(e.code)) throw e; }
  };
  /** 這些內容裡，已經找不到的 */
  const missing = async (mine) => {
    const seen = new Set();
    const add = (s) => { for (const t of tokensIn(s)) seen.add(t); };
    Object.values(snapshot()).forEach(add);
    for (const t of [...p.trashed, ...aside]) for (const f of filesIn(t)) add(fs.readFileSync(path.join(t, f), 'utf8'));
    let left = [...mine].filter((t) => !seen.has(t));
    if (!left.length) return left;
    const objects = (await git.run(dir, ['rev-list', '--objects', '--all', '--reflog'])).stdout.split('\n').map((l) => l.split(' ')[0]);
    const staged = (await git.run(dir, ['ls-files', '-s'])).stdout.split('\n').map((l) => l.split(' ')[1]);
    add((await git.run(dir, ['cat-file', '--batch', '--buffer'], { input: `${[...new Set([...objects, ...staged])].filter(Boolean).join('\n')}\n` })).stdout);
    left = left.filter((t) => !seen.has(t));
    return left;
  };
  const once = async (name, fn) => {
    const before = snapshot(); const mine = new Set(Object.values(before).flatMap((c) => [...tokensIn(c)])); const opBefore = (await git.getState(dir)).op;
    let err = null; let out; let state;
    try { out = await fn(); } catch (e) { err = e; }
    log.push(`${name} → ${err ? `${err.code ?? '?'} ${String(err.message).slice(0, 60)}` : JSON.stringify(out)?.slice(0, 90)}`);
    const key = `${name}:${err ? err.code ?? '?' : out?.conflict ? '衝突' : '成功'}`; stats[key] = (stats[key] ?? 0) + 1;
    const gone = await missing(mine);
    if (gone.length) bug(`「${name}」弄丟了內容 ${gone.map((t) => `${t}（${Object.entries(before).find(([, c]) => tokensIn(c).has(t))[0]}）`)}`);
    try { state = await git.getState(dir, { full: true }); } catch (e) { bug(`「${name}」之後讀不到狀態：${e.message}`); }
    if (filesIn(at('.git/gitsimple-aside')).length) bug(`「${name}」之後還有檔案留在旁邊`);
    const shown = state?.files.filter((f) => f.unstaged === 'modified').map((f) => f.path) ?? [];
    if (shown.length) { const real = (await git.run(dir, ['diff', '--no-renames', '--name-only', '-z'])).stdout.split('\0'); const same = shown.filter((f) => !real.includes(f)); if (same.length) bug(`「${name}」之後列出沒有差異的修改：${same}`); }
    if (floor !== null && state && !state.op) {
      if (floor && !(await git.run(dir, ['merge-base', '--is-ancestor', floor, 'HEAD'], { ok: [0, 1] }).then((r) => r.code === 0))) bug(`「${name}」之後，不在整理範圍裡的提交被改掉了`);
      if (!(await git.run(dir, ['log', '--format=%s', 'HEAD'])).stdout.trimEnd().split('\n').every(Boolean)) bug(`「${name}」之後，歷史裡多了沒有說明的提交`);
      floor = null;
    }
    if (err && !(err instanceof git.FriendlyError)) bug(`「${name}」發生沒有預期的錯誤：${err.stack?.split('\n').slice(0, 5).join(' | ')}`);
    else if (err) {
      if (JSON.stringify(snapshot()) !== JSON.stringify(before)) bug(`「${name}」失敗（${err.message}），但檔案已經改變`);
      if (!opBefore && state?.op) bug(`「${name}」失敗後卡在 ${state.op.type}`);
      if (err.code === 'GIT') bug(`「${name}」沒有說清楚原因：${String(err.data).replace(/\n/g, ' ⏎ ').slice(0, 300)}`);
    }
    return { err, out, state };
  };
  /** 做一個動作；被擋下時照著提示把檔案移開，再試一次 */
  const act = async (name, fn) => {
    let r = await once(name, fn);
    for (let k = 0; r.err?.code === 'CLOBBER' && k < 8; k++) {
      const f = r.err.data?.files?.[0];
      if (!f || !fs.existsSync(at(f))) { bug(`「${name}」要求移開的檔案不存在：${f}（${r.err.message}）`); break; }
      const to = path.join(p.root, `移開${++n}`); fs.mkdirSync(to); fs.renameSync(at(f), path.join(to, 'x')); aside.push(to); log.push(`照提示移開 ${f}`);
      r = await once(name, fn);
      if (k === 7) bug(`「${name}」移開 8 次還是被擋：${r.err?.message}`);
    }
    return r;
  };

  await git.initRepo(dir);
  for (const f of NAMES.slice(0, 5)) write(f, 'x\n'.repeat(6));
  await git.commit(dir, { message: '起點', identity });
  const { trash } = p;

  for (let i = 0; i < steps && bugs.length < 12; i++) {
    let s = await git.getState(dir, { full: true });
    while (chance(s.op ? 0.55 : 0.4)) human();
    if (!s.op && s.branch && chance(messy ? 0.25 : 0.65)) await git.commit(dir, { message: `先存${i}`, identity }).then(() => log.push(`先存${i}`), () => {});
    s = await git.getState(dir, { full: true });

    if (s.op) { // 處理衝突中
      const { type } = s.op; const todo = s.op.files.filter((f) => !f.done); const r = rand();
      if (todo.length && r < 0.7) {
        const f = pick(todo).path; const c = await git.getConflict(dir, { path: f });
        const parts = c.sections?.filter((x) => x.type === 'conflict').length ?? 0; const choice = parts && chance(0.4) ? 'picks' : pick(['ours', 'theirs', 'both', 'manual']);
        if (choice === 'manual' && fs.existsSync(at(f)) && fs.statSync(at(f)).isFile()) fs.writeFileSync(at(f), `${token()}\n自己改好\n`);
        const picks = Array.from({ length: parts }, () => pick(['ours', 'theirs', 'both']));
        await act(`選擇 ${choice}`, () => git.resolveConflict(dir, { path: f, choice, picks, trash }));
      } else if (r < 0.86) await act(`繼續 ${type}`, () => full.continueOp(dir, { identity, trash }));
      else if (r < 0.9 && type === 'rebase') await act('略過 rebase', () => full.skipOp(dir, { identity, trash }));
      else if (r < 0.98) { const x = await act(`取消 ${type}`, () => full.abortOp(dir, { trash })); if (!x.err && x.state?.op) bug(`取消 ${type} 之後還在 ${x.state.op.type}`); }
      else await act('處理衝突時切換', () => git.switchBranch(dir, { name: pick(s.branches).name, loose }));
      continue;
    }

    const branches = s.branches.map((b) => b.name); const other = branches.filter((b) => b !== s.branch); const stashes = s.stashes ?? [];
    const shas = (await git.run(dir, ['log', '--all', '--format=%H', '-n', '40'], { ok: [0, 128] })).stdout.trim().split('\n').filter(Boolean);
    const changed = s.files.map((f) => f.path).filter((f) => !f.endsWith('/'));
    const merge = (from, into) => act('合併', () => (loose ? full.mergeBranch(dir, { from, into, style: pick(['no-ff', 'ff', 'squash']), identity }) : git.merge(dir, { from, into, identity })));
    const save = () => act('儲存', () => git.commit(dir, { message: chance(0.5) ? `版本${i}` : '', paths: chance(0.3) && changed.length ? some(changed) : undefined, identity }));
    const go = () => other.length && act('切換', () => git.switchBranch(dir, { name: pick(other), loose }));
    const back = () => s.traveling && act('回到最新', () => git.returnToLatest(dir, { loose }));
    const both = [save, save, save, go, go, back, back,
      ...often(() => act('放棄', () => git.discard(dir, { paths: chance(messy ? 0.9 : 0.7) ? some(changed) : undefined, trash }))),
      () => branches.length < 5 && act('建立分支', () => git.createBranch(dir, { name: `分支${i}`, sha: chance(0.4) ? pick(shas) : undefined, loose })),
      () => shas.length && act('轉移', () => git.travel(dir, { sha: pick(shas), loose })),
      () => shas.length && act('恢復', () => git.restoreVersion(dir, { sha: pick(shas), identity, loose })),
      ...(messy ? [1, 2] : [1]).map(() => () => chance(messy ? 1 : 0.4) && act('取消提交', () => git.undoCommit(dir, { loose }))),
      () => other.length && merge(pick(branches), pick(branches)), () => other.length && merge(pick(other), s.branch ?? pick(branches)),
      () => branches.length > 3 && act('刪除分支', () => git.deleteBranch(dir, { name: pick(other), force: true })),
      () => shas.length && act('加標籤', () => git.addTag(dir, { name: `標籤${i}`, sha: pick(shas), identity })),
      async () => { if (!s.tags.length) return; const { err, out } = await act('刪除標籤', () => git.deleteTag(dir, { name: pick(s.tags).name, force: chance(0.5) })); if (!err && chance(0.5)) await act('救回標籤', () => git.undeleteTag(dir, out)); }];
    const stash = () => act('收起', () => full.stashSave(dir, { message: chance(0.5) ? `收起${i}` : '', untracked: chance(0.7), identity }));
    const unstash = () => stashes.length && act('放回', () => full.stashApply(dir, { sha: pick(stashes).sha, drop: chance(0.5), identity }));
    const rebase = () => other.length && act('重排', () => full.rebase(dir, { from: chance(0.5) ? s.branch ?? pick(branches) : pick(branches), onto: pick(other), identity }));
    const tidy = async () => {
      const list = (await git.run(dir, ['log', '--first-parent', '--no-merges', '--format=%H', '-n', '6', 'HEAD'])).stdout.trim().split('\n');
      const plan = await full.planHistory(dir, { sha: pick(list) });
      const steps2 = plan.commits.map((c) => ({ sha: c.sha, action: pick(['pick', 'pick', 'squash', 'drop']), message: chance(0.3) ? `改說明${i}` : undefined })).reverse();
      if (chance(0.5)) steps2.reverse();
      if (chance(0.7)) steps2[0].action = 'pick';
      floor = plan.base ?? '';
      return full.editHistory(dir, { sha: plan.commits.at(-1).sha, steps: steps2, identity });
    };
    const more = [stash, stash, unstash, unstash, rebase, rebase,
      ...often(() => act('加入', () => full.stage(dir, { paths: some(changed) }))), () => act('移出', () => full.unstage(dir, { paths: some(changed) })),
      () => act('提交', () => full.commitStaged(dir, { message: `提交${i}`, amend: chance(0.3), identity })),
      () => act('放棄未暫存', () => full.discardFiles(dir, { paths: some(changed), trash })),
      () => act('套用', () => full.cherryPick(dir, { sha: pick(shas), identity })), () => act('抵銷', () => full.revert(dir, { sha: pick(shas), identity })),
      () => act('退回', () => full.reset(dir, { sha: pick(shas), mode: pick(['soft', 'mixed', 'hard']) })),
      () => s.head && act('整理', tidy)];
    await pick(loose ? [...both, ...more, ...more] : both)();
  }
  await p.done();
}

if (process.env.RANDOM_FROM) { // 其中一組
  for (const k of ['GIT_AUTHOR_DATE', 'GIT_COMMITTER_DATE']) process.env[k] = '2026-01-01T00:00:00Z';
  const [rounds, steps] = process.argv.slice(2).map(Number); const stats = {}; const bugs = [];
  (async () => {
    for (let k = 0; k < rounds && bugs.length < 12; k++) await round(Number(process.env.RANDOM_FROM) + k, steps, stats, bugs);
  })().catch((e) => bugs.push(`測試程式自己出錯：${e.stack}`)).finally(() => console.log(JSON.stringify({ stats, bugs })));
} else {
  const [groups = Math.max(1, os.availableParallelism() - 1), rounds = 3, steps = 60, from = Math.floor(Math.random() * 1e6)] = process.argv.slice(2).map(Number);
  const group = (i) => new Promise((done) => {
    const c = spawn(process.execPath, [__filename, rounds, steps], { env: { ...process.env, RANDOM_FROM: from + i * rounds } }); let out = ''; let err = '';
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    c.on('close', () => { try { done(JSON.parse(out)); } catch { done({ stats: {}, bugs: [`沒有結果：${err.slice(0, 500)}`] }); } });
  });
  Promise.all(Array.from({ length: groups }, (_, i) => group(i))).then((all) => {
    const stats = {}; for (const { stats: s } of all) for (const [k, v] of Object.entries(s)) stats[k] = (stats[k] ?? 0) + v;
    const bugs = all.flatMap((a) => a.bugs);
    if (process.env.VERBOSE) console.log(Object.entries(stats).sort().map(([k, v]) => `${k}×${v}`).join('  '));
    console.log(`${bugs.length ? '✘' : '✔'} 種子 ${from} 起，${Object.values(stats).reduce((a, b) => a + b, 0)} 個動作，${bugs.length} 個問題\n\n${bugs.slice(0, 8).join('\n\n')}`);
    process.exit(bugs.length ? 1 : 0);
  });
}
