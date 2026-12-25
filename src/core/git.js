'use strict';
/**
 * Git 核心操作（不依賴 Electron，Mac 與 Windows 共用）。
 *
 * 原則：
 *  - 任何會動到使用者檔案的操作，都先確認沒有未儲存的修改。
 *  - 不會無聲地覆蓋被忽略的檔案。
 *  - 錯誤一律轉成一般人看得懂的中文。
 */
const { spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { setupEnvironment, resolveGitExecPath } = require('dugite');
const Lang = require('./lang');
const { compare: compareOffice } = require('./office');
const { isWin, trashName, isSystemFolder, isReservedName } = require('./platform');

const { T, say } = Lang;

class FriendlyError extends Error {
  constructor(message, code = 'ERROR', data = undefined) {
    super(message);
    this.code = code;
    this.data = data;
  }
}

/* ───────────── 執行 git ───────────── */

/** 打包後，整包 Git 放在 App 的 Resources/git（見 package.json 的 extraResources） */
const packedGit = process.resourcesPath && path.join(process.resourcesPath, 'git');
const GIT_HOME = packedGit && fs.existsSync(packedGit) ? packedGit : undefined;

function baseEnv(extra = {}) {
  const clean = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (!/^GIT_/i.test(k) && k !== 'LOCAL_GIT_DIRECTORY') clean[k] = v;
  }
  const setup = setupEnvironment(
    {
      ...(GIT_HOME ? { LOCAL_GIT_DIRECTORY: GIT_HOME } : {}),
      GIT_TERMINAL_PROMPT: '0',
      GIT_EDITOR: ':', // Git 看到冒號就不會開啟文字編輯器，兩個平台都一樣
      GIT_MERGE_AUTOEDIT: 'no',
      GIT_LITERAL_PATHSPECS: '1',
      GIT_ALLOW_PROTOCOL: 'https:http:ssh:git:file',
      GCM_GITHUB_AUTHMODES: 'browser',
      LC_ALL: 'en_US.UTF-8',
      ...extra,
    },
    clean
  );
  if (isWin) {
    // 整理提交時 Git 需要內建的 sh 與 cat。放在最後面，不會影響其他程式。
    const key = Object.keys(setup.env).find((k) => k.toLowerCase() === 'path') ?? 'PATH';
    setup.env[key] = `${setup.env[key] ?? ''};${path.join(resolveGitExecPath(GIT_HOME, ''), '../../../usr/bin')}`;
  }
  return setup;
}

/** 附加（而非取代）內建的登入元件，使用者原本的設定優先。Windows 版 Git 已經預設啟用，不用再加。 */
function credentialArgs() {
  if (isWin) return [];
  const full = path.join(resolveGitExecPath(GIT_HOME, ''), 'git-credential-manager');
  if (!fs.existsSync(full)) return [];
  return ['-c', `credential.helper=!'${full.replace(/'/g, `'\\''`)}'`];
}

function run(dir, args, opts = {}) {
  const { input, ok = [0], binary = false, env = {}, signal, onProgress, network = false } = opts;
  const setup = baseEnv(env);
  const full = ['-c', 'core.quotepath=false', '-c', 'color.ui=false', ...(network ? credentialArgs() : []), ...args];
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new FriendlyError(T`已取消。`, 'CANCELLED'));
    const group = network && !isWin;
    const child = spawn(setup.gitLocation, full, { cwd: dir, env: setup.env, detached: group, windowsHide: true });
    const out = [];
    const err = [];
    const abort = () => {
      try {
        if (group) process.kill(-child.pid, 'SIGTERM');
        else if (isWin) spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }).on('error', () => child.kill());
        else child.kill();
      } catch { /* 程序已結束 */ }
    };
    signal?.addEventListener('abort', abort, { once: true });
    child.stdout.on('data', (d) => out.push(d));
    child.stderr.on('data', (d) => {
      err.push(d);
      const m = onProgress && /(\d+)%/.exec(d.toString());
      if (m) onProgress(Number(m[1]));
    });
    child.on('error', (e) => reject(new FriendlyError(T`無法啟動內建的 Git，請重新安裝這個 App。`, 'NO_GIT', e.message)));
    child.on('close', (code) => {
      signal?.removeEventListener('abort', abort);
      if (signal?.aborted) return reject(new FriendlyError(T`已取消。`, 'CANCELLED'));
      const stdout = Buffer.concat(out);
      const stderr = Buffer.concat(err).toString('utf8');
      const result = { code, stdout: binary ? stdout : stdout.toString('utf8'), stderr };
      if (ok.includes(code)) return resolve(result);
      reject(explain(stderr + '\n' + (binary ? '' : result.stdout)));
    });
    child.stdin.on('error', () => {});
    child.stdin.end(input ?? '');
  });
}

const text = async (dir, args, opts) => (await run(dir, args, opts)).stdout.replace(/\r?\n$/, '');
const test = async (dir, args) => (await run(dir, args, { ok: [0, 1, 128] })).code === 0;
const splitZ = (s) => s.split('\0').filter(Boolean);

function explain(raw) {
  const s = raw.trim();
  const has = (re) => re.test(s);
  let msg = T`這個動作沒有成功，你的檔案沒有被改動。`;
  let code = 'GIT';
  if (has(/index\.lock|unable to create .*\.lock/i)) {
    msg = T`有另一個程式正在使用這個資料夾的 Git。請稍等幾秒再試一次。`; code = 'LOCKED';
  } else if (has(/could not resolve host|failed to connect|network is unreachable|timed out|couldn't connect/i)) {
    msg = T`連不上網路或雲端伺服器，請檢查網路後再試一次。`; code = 'NETWORK';
  } else if (has(/authentication failed|could not read username|invalid credentials|permission denied \(publickey|terminal prompts disabled/i)) {
    msg = T`雲端登入沒有成功，請再試一次，並在瀏覽器中完成登入。`; code = 'AUTH';
  } else if (has(/GH001|exceeds .*file size limit|larger than 100/i)) {
    msg = T`有檔案超過 GitHub 的 100 MB 上限，所以無法上傳。`; code = 'TOO_BIG';
  } else if (has(/returned error: 403|permission to .* denied|write access/i)) {
    msg = T`你的帳號沒有上傳到這個雲端專案的權限。`; code = 'FORBIDDEN';
  } else if (has(/repository not found|does not appear to be a git repository|returned error: 404|repository '.*' does not exist/i)) {
    msg = T`找不到這個雲端專案。請確認網址是否正確，以及你的帳號是否有權限。`; code = 'NOT_FOUND';
  } else if (has(/stale info/i)) {
    msg = T`遠端剛剛又有別人推送了新的提交，為了安全沒有覆蓋。請先抓取（Fetch），看過內容後再決定。`; code = 'STALE_REMOTE';
  } else if (has(/untracked working tree files would be/i)) {
    msg = T`資料夾裡有還沒存進版本的同名檔案，會被蓋掉。請先把它移到別的地方或改名，再試一次。`; code = 'CLOBBER';
  } else if (has(/non-fast-forward|fetch first|\[rejected\]/i)) {
    msg = T`雲端剛剛又有新的更新，請再按一次「同步」。`; code = 'REJECTED';
  } else if (has(/deletion of the current branch prohibited|refusing to delete the current branch/i)) {
    msg = T`這是遠端的預設分支，不能刪除。請先到遠端網站上換一個預設分支。`; code = 'DEFAULT_BRANCH';
  } else if (has(/protected branch/i)) {
    msg = T`雲端上的這個分支受到保護，無法直接上傳。請建立新分支後再同步。`; code = 'PROTECTED';
  } else if (has(/dubious ownership/i)) {
    msg = T`這個資料夾屬於電腦上的另一位使用者，為了安全無法開啟。`; code = 'OWNER';
  } else if (has(/unable to unlink|unable to create file|used by another process|device or resource busy/i)) {
    msg = T`有檔案正被其他程式使用。請先關閉打開中的檔案（例如 Word、Excel），再試一次。`; code = 'IN_USE';
  } else if (has(/permission denied|operation not permitted/i)) {
    msg = T`沒有讀寫這個資料夾的權限。請檢查資料夾的權限設定。`; code = 'PERMISSION';
  } else if (has(/no space left/i)) {
    msg = T`磁碟空間不足，請先清出一些空間。`; code = 'DISK';
  } else if (has(/would make\s+it empty/i)) {
    msg = T`這樣修改之後，上一個提交就沒有任何內容了。想拿掉它的話，請到歷史紀錄選那個提交，再按「取消這次提交」。`; code = 'EMPTY';
  } else if (has(/hook/i)) {
    msg = T`這個專案設定了自動檢查，而這次的內容沒有通過檢查。`; code = 'HOOK';
  }
  return new FriendlyError(msg, code, s.slice(0, 4000));
}

/* ───────────── 小工具 ───────────── */

const SHA = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
function needSha(sha) {
  if (!SHA.test(String(sha))) throw new FriendlyError(T`找不到這個版本。`, 'BAD_VERSION');
  return sha;
}

/** 確保路徑沒有跑出專案資料夾 */
function inside(dir, rel) {
  const full = path.resolve(dir, rel);
  const back = path.relative(dir, full);
  if (!back || back.startsWith('..') || path.isAbsolute(back)) throw new FriendlyError(T`檔案位置不正確。`, 'BAD_PATH');
  return full;
}

/** 把使用者輸入的任何名稱變成 Git 可接受的名稱 */
function cleanName(input) {
  return String(input ?? '')
    .normalize('NFC')
    .trim()
    .replace(/[\s\u3000]+/g, '-')
    .replace(/[\x00-\x1f\x7f~^:?*[\]\\@{}"'<>|]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/\/{2,}/g, '/')
    .replace(/-{2,}/g, '-')
    .split('/').map((p) => p.replace(/^[.-]+/, '').replace(/(\.lock)+$/i, '').replace(/\.+$/, '')).filter(Boolean).join('/')
    .slice(0, 80);
}

const gitDirs = new Map();
async function gitDir(dir) {
  const known = gitDirs.get(dir);
  if (known && fs.existsSync(known)) return known;
  const found = path.normalize(await text(dir, ['rev-parse', '--absolute-git-dir']));
  gitDirs.set(dir, found);
  return found;
}

async function readMemo(dir) {
  try {
    return JSON.parse(await fsp.readFile(path.join(await gitDir(dir), 'gitsimple.json'), 'utf8'));
  } catch { return {}; }
}
async function writeMemo(dir, patch) {
  const memo = { ...(await readMemo(dir)), ...patch };
  for (const k of Object.keys(memo)) if (memo[k] == null) delete memo[k];
  await fsp.writeFile(path.join(await gitDir(dir), 'gitsimple.json'), JSON.stringify(memo));
}

async function headSha(dir) {
  const r = await run(dir, ['rev-parse', '--verify', '-q', 'HEAD^{commit}'], { ok: [0, 1, 128] });
  return r.code === 0 ? r.stdout.trim() : null;
}
async function currentBranch(dir) {
  const r = await run(dir, ['symbolic-ref', '-q', '--short', 'HEAD'], { ok: [0, 1] });
  return r.code === 0 ? r.stdout.trim() : null;
}

function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}`;
}

/* ───────────── 開啟與建立 ───────────── */

async function inspectFolder(dir) {
  const st = await fsp.stat(dir).catch(() => null);
  if (!st?.isDirectory()) throw new FriendlyError(T`找不到這個資料夾，它可能已被移動或刪除。`, 'NO_FOLDER');
  const real = await fsp.realpath(dir);
  const r = await run(real, ['rev-parse', '--is-inside-work-tree', '--show-toplevel', '--show-prefix'], { ok: [0, 128] });
  if (r.code !== 0) {
    if (/dubious ownership/i.test(r.stderr)) throw explain(r.stderr);
    if (/must be run in a work tree/i.test(r.stderr)) throw new FriendlyError(T`這是 Git 的內部資料夾，請改選你平常放檔案的資料夾。`, 'BARE');
    return { dir: real, isRepo: false };
  }
  const [, top, prefix] = r.stdout.split('\n');
  if (prefix) return { dir: real, isRepo: false, parent: path.normalize(top) };
  return { dir: real, isRepo: true };
}

async function initRepo(dir, { force = false } = {}) {
  const info = await inspectFolder(dir);
  if (info.isRepo) return info;
  const home = await fsp.realpath(os.homedir());
  if (isSystemFolder(info.dir, home)) {
    throw new FriendlyError(T`這個資料夾包含整台電腦的檔案，不適合拿來管理版本。請選擇裡面某一個專案資料夾。`, 'SYSTEM_FOLDER');
  }
  if (!force && path.relative(home, path.dirname(info.dir)) === '') {
    throw new FriendlyError(T`這個資料夾通常放了很多不相關的檔案。建議改選裡面的某一個專案資料夾。`, 'BIG_FOLDER');
  }
  await run(info.dir, ['init', '-q', '-b', 'main']);
  // 系統雜檔只在這台電腦上忽略，不會在使用者的資料夾裡多出檔案
  const exclude = path.join(await gitDir(info.dir), 'info', 'exclude');
  await fsp.mkdir(path.dirname(exclude), { recursive: true });
  await fsp.appendFile(exclude, '\n.DS_Store\n._*\nThumbs.db\ndesktop.ini\n~$*\n.~lock.*#\n');
  return { dir: info.dir, isRepo: true };
}

/* ───────────── 狀態 ───────────── */

const LETTER = { A: 'new', D: 'deleted', M: 'modified', T: 'modified' };

/**
 * 每個有變動的檔案：kind 是和上一個版本相比的結果（簡單模式只看這個），
 * staged、unstaged 分別是「已暫存」和「未暫存」的變動（完整 Git 模式使用）。
 */
async function readStatus(dir) {
  const out = await text(dir, ['--no-optional-locks', 'status', '--porcelain=v2', '-z', '--untracked-files=all', '--no-renames']);
  const map = new Map();
  for (const rec of out.split('\0')) {
    if (rec[0] === '1') {
      const f = rec.split(' ');
      const p = f.slice(8).join(' ');
      const inHead = f[3] !== '000000';
      const onDisk = f[5] !== '000000';
      // 加入暫存區後又從資料夾刪掉的新檔案，和上一個版本相比等於沒有變動
      const kind = !inHead ? (onDisk ? 'new' : null) : !onDisk ? 'deleted' : 'modified';
      map.set(p, { path: p, kind, staged: LETTER[f[1][0]] ?? null, unstaged: LETTER[f[1][1]] ?? null, mode: f[4], oid: f[7], ...(f[2][0] === 'S' ? { sub: true } : {}) });
    } else if (rec[0] === 'u') {
      const p = rec.split(' ').slice(10).join(' ');
      map.set(p, { path: p, kind: 'conflict' });
    } else if (rec[0] === '?') {
      const p = rec.slice(2);
      const had = map.get(p);
      if (p.endsWith('/')) map.set(p, { path: p, kind: 'nested', unstaged: 'nested' });
      else map.set(p, had ? { ...had, kind: 'modified', unstaged: 'new' } : { path: p, kind: 'new', staged: null, unstaged: 'new', untracked: true });
    }
  }
  const list = [...map.values()].sort((a, b) => a.path.localeCompare(b.path, Lang.code));
  await Promise.all(list.slice(0, 2000).map(async (c) => {
    if (c.kind === 'deleted' || c.kind === 'nested') return;
    const st = await fsp.lstat(path.join(dir, c.path)).catch(() => null);
    c.size = st?.size ?? 0;
    c.mtime = st?.mtimeMs ?? 0;
  }));
  return settleEndings(dir, list);
}
/**
 * 內容沒變、只有換行格式不同的文字檔（Windows 的 Git 會自動轉換換行，所以常見），Git 會一直當成改過，
 * 但是看不到差異，也沒有東西可以儲存。這裡先比對小檔案，有疑似的再請 Git 確認並重新記住，之後就不會列入修改。
 */
async function settleEndings(dir, list) {
  const maybe = [];
  await Promise.all(list.filter((c) => c.unstaged === 'modified' && !c.sub && c.size < 1e6).slice(0, 300).map(async (c) => {
    const now = await fsp.readFile(path.join(dir, c.path), 'latin1').catch(() => null);
    const plain = now?.replaceAll('\r\n', '\n');
    if (now !== null && createHash(c.oid.length === 40 ? 'sha1' : 'sha256').update(`blob ${plain.length}\0${plain}`, 'latin1').digest('hex') === c.oid) maybe.push(c);
  }));
  if (!maybe.length) return list;
  try {
    const some = maybe.slice(0, 100); // Windows 的指令長度有上限，其餘的下次再處理
    const real = new Set(splitZ(await text(dir, ['-c', 'diff.autoRefreshIndex=true', 'diff', '--no-ext-diff', '--no-renames', '--name-only', '-z', '--', ...some.map((c) => c.path)])));
    const same = new Set(some.filter((c) => !real.has(c.path)));
    if (!same.size) return list;
    await run(dir, ['update-index', '-z', '--index-info'], { input: [...same].map((c) => `${c.mode} ${c.oid}\t${c.path}\0`).join('') });
    await run(dir, ['update-index', '-q', '--refresh'], { ok: [0, 1] });
    for (const c of same) c.unstaged = null;
    return list.filter((c) => !same.has(c) || c.staged);
  } catch { return list; } // 例如其他程式正在使用 Git，下次再處理
}
const getChanges = async (dir) => (await readStatus(dir)).filter((c) => c.kind);

const savable = (changes) => changes.filter((c) => c.kind !== 'nested');

async function getBranches(dir) {
  const fmt = '%(refname)%00%(objectname)%00%(committerdate:unix)%00%(contents:subject)%00%(symref)';
  const out = await text(dir, ['for-each-ref', `--format=${fmt}`, 'refs/heads', 'refs/remotes']);
  const local = [];
  const remote = [];
  for (const line of out.split('\n').filter(Boolean)) {
    const [ref, sha, time, subject, symref] = line.split('\0');
    if (symref) continue;
    if (ref.startsWith('refs/heads/')) local.push({ name: ref.slice(11), sha, time: Number(time), subject });
    else {
      const rest = ref.slice(13);
      const i = rest.indexOf('/');
      remote.push({ remote: rest.slice(0, i), name: rest.slice(i + 1), sha, time: Number(time), subject });
    }
  }
  const main = ['main', 'master'].find((n) => local.some((b) => b.name === n)) ?? null;
  local.sort((a, b) => (b.name === main) - (a.name === main) || a.name.localeCompare(b.name, Lang.code));
  return { local, remote, main };
}

/** sha 是標籤標示的版本，id 是標籤本身的代碼。noted：附有說明的標籤（這個 App 加的都是），同步時才會一起上傳 */
async function readTags(dir) {
  const out = await text(dir, ['for-each-ref', '--sort=-creatordate', '--format=%(refname:strip=2)%00%(objectname)%00%(*objectname)', 'refs/tags']);
  return out.split('\n').filter(Boolean).map((l) => {
    const [name, id, peeled] = l.split('\0');
    return { name, id, sha: peeled || id, noted: !!peeled };
  });
}
const tagIds = async (dir) => new Map((await readTags(dir)).map((t) => [t.name, t.id]));

/** 遠端的網址，不含裡面可能附帶的帳號密碼 */
const urlOf = async (dir, name) => (await text(dir, ['remote', 'get-url', name], { ok: [0, 2, 128] })).replace(/\/\/[^/@]*@/, '//');

/** 主要的遠端，簡單模式只用這一個。還沒有連接時是 undefined */
async function mainRemote(dir) {
  const names = (await text(dir, ['remote'])).split('\n').filter(Boolean);
  return names.includes('origin') ? 'origin' : names[0];
}

async function getRemote(dir, branch, branches, head) {
  const name = await mainRemote(dir);
  if (!name) return null;
  const url = await urlOf(dir, name);
  const count = async (args) => Number(await text(dir, ['rev-list', '--count', ...args]));
  const ahead = head && branches.local.length ? await count(['--branches', '--not', `--remotes=${name}`]) : 0;
  const tracked = branch && branches.remote.find((r) => r.remote === name && r.name === branch);
  const behind = head && tracked ? await count([`HEAD..${tracked.sha}`]) : 0;
  const localNames = new Set(branches.local.map((b) => b.name));
  const onlyCloud = branches.remote.filter((r) => r.remote === name && !localNames.has(r.name)).map(({ name: n, time, subject }) => ({ name: n, time, subject }));
  return { name, url, ahead, behind, onlyCloud, uploaded: branches.remote.some((r) => r.remote === name) };
}

/** 每個分支對應的遠端分支，以及領先、落後幾個提交 */
async function getTracking(dir) {
  const out = await text(dir, ['for-each-ref', '--format=%(refname:strip=2)%00%(upstream:remotename)%00%(upstream:remoteref)%00%(upstream:track,nobracket)', 'refs/heads']);
  const map = {};
  for (const line of out.split('\n').filter(Boolean)) {
    const [name, remote, ref, track] = line.split('\0');
    if (!remote || !ref) continue;
    const n = (k) => Number(new RegExp(`${k} (\\d+)`).exec(track)?.[1] ?? 0);
    map[name] = { remote, name: ref.replace(/^refs\/heads\//, ''), ahead: n('ahead'), behind: n('behind'), gone: track === 'gone' };
  }
  return map;
}

async function listRemotes(dir) {
  const names = (await text(dir, ['remote'])).split('\n').filter(Boolean);
  return Promise.all(names.map(async (name) => ({ name, url: await urlOf(dir, name) })));
}

/** 暫時收起的修改，最新的在最前面 */
async function listStashes(dir) {
  const out = await text(dir, ['stash', 'list', '-z', '--format=%H%x1f%ct%x1f%gs']);
  return splitZ(out).map((l) => {
    const [sha, time, raw] = l.split('\x1f');
    const m = /^(WIP on|On) ([^:]+): ([\s\S]*)$/.exec(raw);
    return { sha, time: Number(time), raw, branch: m && m[2] !== '(no branch)' ? m[2] : null, message: m?.[1] === 'On' ? m[3] : '' };
  });
}

/** full：完整 Git 模式，多讀取暫存區、暫時收起的修改與遠端分支的資訊 */
async function getState(dir, { full = false } = {}) {
  const info = await inspectFolder(dir);
  if (!info.isRepo) return { ...info, name: path.basename(info.dir) };
  dir = info.dir;
  const [branch, head, files, branches, tags, memo, gd, more] = await Promise.all([
    currentBranch(dir), headSha(dir), readStatus(dir), getBranches(dir), readTags(dir), readMemo(dir), gitDir(dir),
    full ? Promise.all([getTracking(dir), listRemotes(dir), listStashes(dir)]) : null,
  ]);
  const changes = files.filter((c) => c.kind);
  const remote = await getRemote(dir, branch, branches, head);
  if (remote && !full) remote.tags = await waitingTags(dir, tags, memo, remote.url);
  const pending = new Set(changes.filter((c) => c.kind === 'conflict').map((c) => c.path));
  const op = await findOp(dir, { gd, memo, head, branch, unmerged: pending.size > 0, dirty: files.some((c) => !c.untracked && c.kind !== 'nested') });
  if (op) {
    const { conflicts = [], marks } = memo.opKey === op.key ? memo : pending.size ? await noteConflicts(dir, op) : {};
    const paths = [...new Set([...conflicts.map(conflictPath), ...pending])].sort();
    // edited：使用者用其他程式改過，而且那些內容還沒有算進這次的結果
    const loose = new Set([...pending, ...files.filter((c) => c.unstaged).map((c) => c.path)]);
    op.files = await Promise.all(paths.map(async (p) => ({ path: p, done: !pending.has(p), ...(loose.has(p) && await handEdited(dir, marks, p) ? { edited: true } : {}) })));
  }

  let headInfo = null;
  if (head) {
    const [time, subject, parents] = (await text(dir, ['show', '-s', '--format=%ct%x00%s%x00%P', head])).split('\0');
    headInfo = { sha: head, time: Number(time), subject, isMerge: parents.includes(' ') };
  }
  return {
    dir, name: path.basename(dir), isRepo: true, branch, head: headInfo,
    traveling: !branch && !!head && !op,
    returnBranch: branches.local.some((b) => b.name === memo.returnBranch) ? memo.returnBranch : branches.main ?? branches.local[0]?.name ?? null,
    changes, branches: branches.local, main: branches.main, tags: tags.map(({ name, sha }) => ({ name, sha })), remote,
    op: op?.type === 'other' ? null : op,
    merge: op?.type === 'merge' ? { label: op.theirs, files: op.files } : null,
    otherOp: op?.type === 'other',
    ...(more ? { files, tracking: more[0], remotes: more[1], stashes: more[2], remoteBranches: branches.remote } : {}),
  };
}

/* ───────────── 做到一半的動作（合併、重排、挑選、抵銷…） ───────────── */

/**
 * 找出目前做到一半的動作，不論是這個 App 還是其他 Git 工具開始的。
 * ours、theirs 是衝突時兩邊內容的名稱；key 用來分辨是不是同一次停下來。
 */
async function findOp(dir, known) {
  const gd = known?.gd ?? (await gitDir(dir));
  const memo = known?.memo ?? (await readMemo(dir));
  const head = known ? known.head : await headSha(dir);
  const has = (f) => fs.existsSync(path.join(gd, f));
  const read = (f) => fsp.readFile(path.join(gd, f), 'utf8').then((s) => s.trim(), () => '');
  const title = async (rev) => (rev ? (await run(dir, ['show', '-s', '--format=%s', rev], { ok: [0, 128] })).stdout.trim() : '');
  const mine = async () => (known ? known.branch : await currentBranch(dir)) ?? T`目前的內容`;

  const rb = ['rebase-merge', 'rebase-apply'].find(has);
  if (rb) {
    if (has('rebase-apply/applying')) return { type: 'other', key: 'other' };
    const [name, onto, step, total, orig, stopped] = await Promise.all([`${rb}/head-name`, `${rb}/onto`, `${rb}/${rb === 'rebase-merge' ? 'msgnum' : 'next'}`, `${rb}/${rb === 'rebase-merge' ? 'end' : 'last'}`, `${rb}/orig-head`, 'REBASE_HEAD'].map(read));
    const branch = name.startsWith('refs/heads/') ? name.slice(11) : null;
    const ontoName = async () => (await getBranches(dir)).local.find((b) => b.sha === onto)?.name ?? onto.slice(0, 7);
    return {
      type: 'rebase', key: `rebase:${orig}:${step}:${head}`, orig, branch, step: Number(step) || 0, total: Number(total) || 0,
      ours: memo.start?.before === orig ? memo.start.label : await ontoName(), theirs: await title(stopped),
    };
  }
  if (has('MERGE_HEAD')) {
    const other = await read('MERGE_HEAD');
    const label = memo.mergeHead === other ? memo.mergeLabel : /^Merge (?:remote-tracking )?branch '([^']+)'/.exec(await read('MERGE_MSG'))?.[1];
    return { type: 'merge', key: `merge:${other}:${head}`, ours: await mine(), theirs: label ?? T`另一個分支` };
  }
  for (const [file, type] of [['CHERRY_PICK_HEAD', 'cherry-pick'], ['REVERT_HEAD', 'revert']]) {
    if (!has(file)) continue;
    const sha = await read(file);
    return { type, key: `${type}:${sha}:${head}`, sha, ours: await mine(), theirs: await title(sha) };
  }
  if (has('sequencer/todo')) {
    const type = /^revert/m.test(await read('sequencer/todo')) ? 'revert' : 'cherry-pick';
    return { type, key: `${type}:next:${head}`, ours: await mine(), theirs: T`下一個提交` };
  }
  const unmerged = known ? known.unmerged : !!(await text(dir, ['ls-files', '-u']));
  // Git 沒有替「放回收起的修改」和「壓成一個提交」留下記號，由 App 自己記住
  if (memo.pending?.head === head && (unmerged || (known ? known.dirty : (await readStatus(dir)).some((c) => !c.untracked && c.kind !== 'nested')))) {
    return { type: memo.pending.type, key: `${memo.pending.type}:${memo.pending.id}`, sha: memo.pending.sha, ours: await mine(), theirs: memo.pending.label };
  }
  return unmerged ? { type: 'apply', key: `apply:${head}`, ours: await mine(), theirs: T`另一份修改` } : null;
}

/** 記下有衝突的檔案，選好之後仍然可以重新選擇 */
async function noteConflicts(dir, op) {
  const list = splitZ(await text(dir, ['ls-files', '-u', '-z']));
  const marks = {};
  for (const p of new Set(list.map(conflictPath))) marks[p] = await fingerprint(dir, p);
  await writeMemo(dir, { opKey: (op ?? (await findOp(dir)))?.key, conflicts: list, marks });
  return { conflicts: list, marks };
}
const conflictPath = (l) => l.split('\t').slice(1).join('\t');
/** 檔案目前的內容代碼，沒有這個檔案時是 null。大小和時間都和 known 一樣時就不用重新讀取 */
async function fingerprint(dir, file, known) {
  const full = path.join(dir, file);
  const st = await fsp.lstat(full).catch(() => null);
  if (!st?.isFile()) return null;
  const stat = `${st.size}:${st.mtimeMs}`;
  if (known?.stat === stat) return known;
  const hash = createHash('sha1');
  try { for await (const part of fs.createReadStream(full)) hash.update(part); } catch { return known ?? null; } // 正被其他程式鎖住
  return { stat, sha: hash.digest('hex') };
}
/** 有衝突的檔案，是不是被使用者用其他程式改過（和 Git 或這個 App 最後放進去的內容不同） */
async function handEdited(dir, marks, file) {
  if (!marks || !Object.hasOwn(marks, file)) return false;
  const now = await fingerprint(dir, file, marks[file]);
  return !!now && now.sha !== marks[file]?.sha;
}

/** 動作結束後，清掉 App 記住的資訊 */
const FORGET = { mergeLabel: null, mergeMessage: null, mergeHead: null, mergeOrigin: null, conflicts: null, marks: null, opKey: null, pending: null, start: null };

async function ensureNoOp(dir) {
  const op = await findOp(dir);
  if (op) throw new FriendlyError(op.type === 'merge' ? T`目前正在合併，請先完成或取消合併。` : T`有一個動作做到一半，請先完成或取消它。`, 'MERGING');
}

/* ───────────── 安全檢查 ───────────── */

/**
 * 確認沒有還沒儲存的修改。loose（完整 Git 模式）時，不理會還沒加入版本的新檔案：
 * Git 本來就不會動到它們，真的會蓋掉同名檔案時由 ensureNoClobber 擋下。
 */
async function ensureClean(dir, { loose = false } = {}) {
  await ensureNoOp(dir);
  const changes = (await readStatus(dir)).filter((c) => c.kind !== 'nested' && (loose ? !c.untracked : c.kind));
  if (changes.length) throw new FriendlyError(T`有 ${changes.length} 個檔案的修改還沒儲存。`, 'DIRTY', { count: changes.length });
  // 重新存檔但內容沒變的檔案（Word 常會這樣），Git 會因為時間不同而拒絕更新，所以先讓它重新核對
  await run(dir, ['update-index', '-q', '--refresh'], { ok: [0, 1] });
}

/** 要放 file 的位置上，已經有哪個檔案擋著：同名的檔案、同名資料夾裡的檔案，或上層資料夾其實是一個檔案。沒有就是 null */
function blockerOf(dir, file, counts = () => true) {
  const within = (at) => {
    for (const e of fs.readdirSync(path.join(dir, at), { withFileTypes: true })) {
      const p = `${at}/${e.name}`;
      const hit = e.isDirectory() ? within(p) : counts(p) && p;
      if (hit) return hit;
    }
    return null;
  };
  for (let i = file.indexOf('/'); ; i = file.indexOf('/', i + 1)) {
    const at = i < 0 ? file : file.slice(0, i);
    const st = fs.lstatSync(path.join(dir, at), { throwIfNoEntry: false });
    if (!st) return null;
    if (!st.isDirectory()) return counts(at) ? at : null;
    if (i < 0) return within(file);
  }
}

/**
 * 確認 paths 要寫入的位置，沒有被還沒存進版本的東西占住：同名的檔案、同名的資料夾，或上層資料夾其實是一個檔案。
 * leaving：要把刪掉或改過的檔案變回來時使用，列出這次會先移走、所以不算占住位置的檔案。
 * staged：已經暫存的檔案算不算有存好。動作會連暫存區一起還原時要用 false，否則只有暫存過的新檔案會被清掉。
 */
async function ensureNotCovering(dir, paths, { leaving, staged = true } = {}) {
  const key = (p) => p.normalize('NFC').toLowerCase();
  const known = new Set([...(staged ? splitZ(await text(dir, ['ls-files', '-z'])) : []), ...(leaving ?? [])].map(key));
  const own = (p) => !known.has(key(p));
  const clash = (leaving ? paths : paths.filter(own)).map((p) => [p, blockerOf(dir, p, own)]).filter(([, mine]) => mine);
  if (!clash.length) return;
  const [file, mine] = clash[0];
  const why = file === mine ? T`那個版本裡也有「${file}」，會蓋掉你資料夾裡沒有存進版本的同名檔案。` : T`那個版本裡的「${file}」，和你資料夾裡沒有存進版本的「${mine}」在同一個位置，沒辦法同時存在。`;
  throw new FriendlyError(say(why, T`請先把它移到別的地方或改名，再試一次。`), 'CLOBBER', { files: clash.map(([, m]) => m) });
}

/** 切換到 target 會不會蓋掉「從沒存進版本」的檔案 */
async function ensureNoClobber(dir, target) {
  await ensureNotCovering(dir, splitZ(await text(dir, ['ls-tree', '-r', '-z', '--name-only', target])));
  await ensureNotInUse(dir, target);
}

/**
 * Windows 會鎖住正在 Word 等程式中打開的檔案，切換到一半才失敗會很難收拾，所以先檢查。
 * Mac 沒有這種鎖定，不需要檢查。
 */
async function ensureNotInUse(dir, target, { always = isWin } = {}) {
  if (!always || !(await headSha(dir))) return;
  await ensureUnlocked(dir, splitZ(await text(dir, ['diff', '--no-renames', '--name-only', '-z', 'HEAD', target])), { always });
}
async function ensureUnlocked(dir, paths, { always = isWin } = {}) {
  if (!always) return;
  for (const p of paths) {
    try { await (await fsp.open(path.join(dir, p), 'r+')).close(); } catch (e) {
      if (!['EBUSY', 'EPERM', 'EACCES'].includes(e.code)) continue; // 檔案不存在等情況交給 Git
      throw new FriendlyError(T`「${p}」正被其他程式使用，或設成了唯讀。請先關閉它，再試一次。`, 'IN_USE', { file: p });
    }
  }
}

/** 離開舊版本瀏覽前，確認沒有只存在於這裡的版本 */
async function ensureNotOrphaning(dir) {
  if (await currentBranch(dir) || !(await headSha(dir))) return;
  // 從操作紀錄轉移過去看的提交，本來就不屬於任何分支，離開時不用攔下
  const { visiting } = await readMemo(dir);
  const seen = visiting && (await test(dir, ['cat-file', '-e', `${visiting}^{commit}`])) ? [visiting] : [];
  const n = Number(await text(dir, ['rev-list', '--count', 'HEAD', '--not', '--branches', '--tags', '--remotes', ...seen]));
  if (n > 0) throw new FriendlyError(T`這裡有 ${n} 個版本還不屬於任何分支，離開後會找不到。請先在這裡建立新分支。`, 'ORPHAN');
}

async function assertBranch(dir, name) {
  if (!name || !(await test(dir, ['show-ref', '--verify', '-q', `refs/heads/${name}`]))) {
    throw new FriendlyError(T`找不到分支「${name}」。`, 'NO_BRANCH');
  }
}

/* ───────────── 身分 ───────────── */

/**
 * 名字和電子郵件的來源。先用 project（這個專案自己指定的），沒有才用 usual（平常用的）。
 * usual 是使用者在 App 裡填的（mine）；沒填過時，用這台電腦的 Git 設定，這時 shared 是 true。
 * Git 的設定只讀不改，才不會影響其他 Git 工具。
 */
async function getIdentity(dir, mine) {
  const [project, computer] = [{}, {}];
  if (dir && !fs.existsSync(dir)) dir = null; // 資料夾剛被移走時，設定還是要打得開
  const list = splitZ((await run(dir ?? os.homedir(), ['config', '-z', '--show-scope', '--get-regexp', '^user\\.(name|email)$'], { ok: [0, 1] })).stdout);
  for (let i = 0; i < list.length; i += 2) {
    const [key, value = ''] = list[i + 1].split('\n');
    (['local', 'worktree'].includes(list[i]) ? project : computer)[key.slice(5)] = value;
  }
  const usual = mine?.name ? { name: mine.name, email: mine.email ?? computer.email } : computer;
  return { usual, shared: !mine?.name && !!computer.name, project: dir ? project : {} };
}

async function identityEnv(dir, mine) {
  const { usual, project } = await getIdentity(dir, mine);
  const name = project.name || usual.name;
  if (!name) throw new FriendlyError(T`請先告訴我你的名字。`, 'IDENTITY');
  const email = project.email || usual.email || 'user@version-helper.invalid';
  return { GIT_AUTHOR_NAME: name, GIT_COMMITTER_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_COMMITTER_EMAIL: email };
}

/* ───────────── 儲存版本 ───────────── */

function autoMessage(changes) {
  const names = changes.slice(0, 2).map((c) => path.basename(c.path)).join(T`、`);
  const [n, kinds] = [changes.length, [...new Set(changes.map((c) => c.kind))]];
  const words = {
    new: [T`新增 ${names}`, T`新增 ${names} 等 ${n} 個檔案`],
    modified: [T`修改 ${names}`, T`修改 ${names} 等 ${n} 個檔案`],
    deleted: [T`刪除 ${names}`, T`刪除 ${names} 等 ${n} 個檔案`],
  };
  return ((kinds.length === 1 && words[kinds[0]]) || [T`更新 ${names}`, T`更新 ${names} 等 ${n} 個檔案`])[n > 2 ? 1 : 0];
}

async function commit(dir, { message, paths, identity }) {
  await ensureNoOp(dir);
  if (!(await currentBranch(dir))) throw new FriendlyError(T`你正在看舊版本。請先從這裡建立新分支，再儲存。`, 'TRAVELING');
  const env = await identityEnv(dir, identity);
  const all = savable(await getChanges(dir));
  const pick = paths ? new Set(paths) : null;
  const chosen = pick ? all.filter((c) => pick.has(c.path)) : all;
  if (!chosen.length) throw new FriendlyError(T`沒有可以儲存的檔案。`, 'NOTHING');
  await run(dir, ['reset', '-q']);
  await run(dir, ['add', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'], { input: chosen.map((c) => c.path).join('\0') });
  if (await test(dir, ['diff', '--cached', '--quiet', '--ignore-submodules=none'])) throw new FriendlyError(T`這些檔案的內容和上一個版本一樣，沒有需要儲存的東西。`, 'NOTHING');
  await run(dir, ['commit', '-q', '--cleanup=whitespace', '-F', '-'], { input: message?.trim() || autoMessage(chosen), env });
  return { sha: await headSha(dir), count: chosen.length };
}

/** 接在資料夾名稱後面，才不會重複 */
const unique = () => `${stamp()}-${Date.now() % 100000}`;

/** 把檔案整包交給 trash()（丟進垃圾桶或資源回收筒）。有一個移不動就全部放回原位。 */
async function moveToTrash(dir, files, trash) {
  const bag = path.join(await gitDir(dir), 'gitsimple-discard', T`放棄的修改 ${unique()}`);
  const moved = [];
  try {
    for (const file of files) {
      const from = inside(dir, file);
      const to = path.join(bag, file);
      await fsp.mkdir(path.dirname(to), { recursive: true });
      await fsp.rename(from, to);
      moved.push([from, to]);
    }
    if (moved.length) await trash(bag);
  } catch (e) {
    for (const [from, to] of moved) await fsp.rename(to, from).catch(() => {});
    throw new FriendlyError(T`沒辦法把檔案移到${trashName()}，所以沒有放棄任何修改。如果檔案正在其他程式中打開，請先關閉再試一次。`, 'TRASH', e.message);
  }
}

/** 清掉因為移走檔案而變空的資料夾 */
async function removeEmptyDirs(dir, files) {
  for (const p of files) {
    let d = path.dirname(path.join(dir, p));
    while (d.startsWith(dir + path.sep)) {
      try { await fsp.rmdir(d); } catch { break; }
      d = path.dirname(d);
    }
  }
}

/** 暫存區裡每個檔案的內容代碼；還在衝突中的檔案不算 */
async function indexEntries(dir) {
  const map = new Map();
  for (const l of splitZ(await text(dir, ['ls-files', '-s', '-z']))) {
    const at = l.indexOf('\t');
    if (l.slice(0, at).endsWith(' 0')) map.set(l.slice(at + 1), l.slice(0, at));
  }
  return map;
}
/** 這次動作已經改掉的檔案（和目前的版本相比） */
const indexChanges = async (dir) => splitZ(await text(dir, ['diff', '--cached', '--no-renames', '--name-only', '-z']));

/**
 * 處理衝突到一半時，使用者可能又改了別的檔案；而取消、略過、繼續，都會讓檔案變回 Git 記得的樣子。
 * 所以先把這些修改收到旁邊，做完 action 再原封不動放回去。
 * 如果同一個檔案也被 action 換掉了，兩份內容無法並存，就把使用者改的那一份移到垃圾桶。
 * touches：action 會寫入的檔案。dropping：action 會丟掉衝突的處理結果（取消、略過），所以使用者自己改過的衝突檔案也要保護。
 * 回傳 { result, lost, beside }：lost 是無法並存的數量；beside 代表沒有垃圾桶可用，改存在原本的檔案旁邊。
 */
async function keepEdits(dir, { trash, touches = [], dropping = false }, action) {
  const edits = (await readStatus(dir)).filter((c) => !c.sub && !c.untracked && c.unstaged && c.unstaged !== 'nested');
  const files = edits.filter((c) => c.unstaged !== 'deleted').map((c) => c.path);
  const { marks } = await readMemo(dir);
  if (dropping) for (const p of Object.keys(marks ?? {})) if (!files.includes(p) && await handEdited(dir, marks, p)) files.push(p);
  const gone = edits.filter((c) => c.unstaged === 'deleted').map((c) => c.path);
  await ensureNotCovering(dir, [...gone, ...touches], { leaving: files });
  await ensureUnlocked(dir, [...new Set([...files, ...touches])]);
  await run(dir, ['update-index', '-q', '--refresh'], { ok: [0, 1] });
  if (!files.length && !gone.length) return { result: await action(), lost: 0 };

  const bag = await newBag(dir);
  const back = (p) => move(path.join(bag, p), inside(dir, p));
  const before = await indexEntries(dir);
  const moved = [];
  try {
    for (const p of files) { await move(inside(dir, p), path.join(bag, p)); moved.push(p); }
    await run(dir, ['checkout-index', '-f', '-u', '-q', '-z', '--stdin'], { input: [...files, ...gone].filter((p) => before.has(p)).join('\0') });
  } catch (e) {
    for (const p of moved) await back(p).catch(() => {});
    throw new FriendlyError(T`有檔案正被其他程式使用，所以先停下來，沒有改動任何檔案。請先關閉打開中的檔案，再試一次。`, 'IN_USE', e.message);
  }

  const [result, failure] = await action().then((r) => [r, null], (e) => [null, e]);
  const after = await indexEntries(dir);
  const same = (p) => before.get(p) === after.get(p);
  const lost = [];
  for (const p of files) if (!same(p) || !(await back(p).then(() => true, () => false))) lost.push(p);
  for (const p of gone) if (same(p)) await fsp.rm(inside(dir, p), { force: true }).catch(() => {});
  const beside = lost.length > 0 && await throwAway(dir, bag, lost, trash);
  await removeEmptyDirs(path.dirname(bag), files.map((p) => path.join(path.basename(bag), p)));
  if (failure) {
    if (lost.length) failure.message = say(failure.message, beside ? T`你另外改過的 ${lost.length} 個檔案，已另存在原本的檔案旁邊。` : T`你另外改過的 ${lost.length} 個檔案，已移到${trashName()}。`);
    throw failure;
  }
  return { result, lost: lost.length, beside };
}

const newBag = async (dir) => path.join(await gitDir(dir), 'gitsimple-aside', T`你另外改過的檔案 ${unique()}`);
async function move(from, to) {
  await fsp.mkdir(path.dirname(to), { recursive: true });
  await fsp.rename(from, to);
}
/** 把收在 bag 裡的檔案移到垃圾桶。有些磁碟沒有垃圾桶，就改存在原本的檔案旁邊，並回傳 true */
async function throwAway(dir, bag, files, trash) {
  try { await trash(bag); return false; } catch {
    for (const p of files) await move(path.join(bag, p), await freeName(dir, p, T`你另外改過的`));
    return true;
  }
}

/** 上次做到一半就被關掉或當機時，把還收在旁邊的檔案放回專案裡。回傳新資料夾的名稱 */
async function recover(dir) {
  const gd = await gitDir(dir);
  const found = [];
  for (const box of ['gitsimple-aside', 'gitsimple-discard']) {
    for (const bag of await fsp.readdir(path.join(gd, box)).catch(() => [])) {
      const from = path.join(gd, box, bag);
      const some = (await fsp.readdir(from, { recursive: true, withFileTypes: true }).catch(() => [])).some((e) => !e.isDirectory());
      if (!some) { await fsp.rm(from, { recursive: true, force: true }); continue; }
      const name = T`${bag}（找回）`;
      await fsp.rename(from, path.join(dir, name)).then(() => found.push(name), () => {});
    }
  }
  return found;
}

/** 在同一個資料夾裡找一個沒有用過的檔名，例如「文案（草稿）.txt」 */
async function freeName(dir, file, tag) {
  const ext = path.posix.extname(file);
  const stem = file.slice(0, file.length - ext.length);
  for (let i = 1; ; i++) {
    const to = T`${stem}（${i > 1 ? `${tag} ${i}` : tag}）${ext}`;
    if (!fs.existsSync(path.join(dir, to))) return path.join(dir, to);
  }
}

/** 放棄修改，回到上一個版本的樣子。目前的檔案會先移到垃圾桶，所以還救得回來。 */
async function discard(dir, { paths, trash }) {
  await ensureNoOp(dir);
  const pick = paths ? new Set(paths) : null;
  const chosen = (await readStatus(dir)).filter((c) => c.kind !== 'nested' && !c.sub && (!pick || pick.has(c.path)));
  if (!chosen.length) return { count: 0 };
  const away = chosen.filter((c) => c.kind && c.kind !== 'deleted').map((c) => c.path);
  const back = chosen.filter((c) => c.kind && c.kind !== 'new').map((c) => c.path);
  await ensureNotCovering(dir, back, { leaving: away, staged: false });
  await moveToTrash(dir, away, trash);
  await run(dir, ['reset', '-q']);
  if (back.length) await run(dir, ['checkout', '-q', 'HEAD', '--pathspec-from-file=-', '--pathspec-file-nul'], { input: back.join('\0') });
  await removeEmptyDirs(dir, chosen.map((c) => c.path));
  return { count: chosen.length };
}

async function undoCommit(dir, { loose } = {}) {
  const head = await headSha(dir);
  if (!head) throw new FriendlyError(T`還沒有任何版本可以取消。`, 'NOTHING');
  await ensureNoOp(dir);
  if (!(await currentBranch(dir))) throw new FriendlyError(T`請先回到最新版本。`, 'TRAVELING');
  if (await text(dir, ['for-each-ref', '--contains', head, '--format=%(refname)', 'refs/remotes'])) {
    throw new FriendlyError(T`這個版本已經上傳到雲端，不能取消。你可以改用「恢復成這個版本」回到先前的內容。`, 'PUSHED');
  }
  const message = await text(dir, ['show', '-s', '--format=%B', head]);
  const parents = (await text(dir, ['show', '-s', '--format=%P', head])).split(' ').filter(Boolean);
  if (!parents.length) await run(dir, ['update-ref', '-d', 'HEAD']);
  else if (parents.length === 1) await run(dir, ['reset', '-q', '--soft', parents[0]]);
  else {
    await ensureClean(dir, { loose });
    await ensureNoClobber(dir, parents[0]);
    await run(dir, ['reset', '-q', '--keep', parents[0]]);
    return { merge: true };
  }
  return { merge: false, message: message.trim() };
}

/* ───────────── 切換、時光旅行、恢復 ───────────── */

async function switchBranch(dir, { name, loose }) {
  await assertBranch(dir, name);
  if ((await currentBranch(dir)) === name) return { branch: name };
  if (!(await headSha(dir))) throw new FriendlyError(T`請先儲存第一個版本，再切換分支。`, 'UNBORN');
  await ensureClean(dir, { loose });
  await ensureNotOrphaning(dir);
  await ensureNoClobber(dir, `refs/heads/${name}`);
  await run(dir, ['switch', '-q', '--no-guess', '--no-overwrite-ignore', name]);
  await writeMemo(dir, { returnBranch: null, visiting: null });
  return { branch: name };
}

/** 移動到任何分支上的任何一個版本 */
async function travel(dir, { sha, loose }) {
  needSha(sha);
  const branch = await currentBranch(dir);
  if (branch && (await headSha(dir)) === sha) return { branch };
  const memo = await readMemo(dir);
  const { local, main } = await getBranches(dir);
  const tips = local.filter((b) => b.sha === sha).map((b) => b.name);
  if (tips.length) return switchBranch(dir, { name: [memo.returnBranch, main].find((n) => tips.includes(n)) ?? tips[0], loose });
  await ensureClean(dir, { loose });
  await ensureNotOrphaning(dir);
  await ensureNoClobber(dir, sha);
  await run(dir, ['checkout', '-q', '--detach', '--no-overwrite-ignore', sha]);
  await writeMemo(dir, { visiting: sha, ...(branch ? { returnBranch: branch } : {}) });
  return { branch: null };
}

async function returnToLatest(dir, { loose } = {}) {
  const s = await getState(dir);
  if (!s.returnBranch) throw new FriendlyError(T`找不到可以回去的分支。`, 'NO_BRANCH');
  return switchBranch(dir, { name: s.returnBranch, loose });
}

/** 把內容恢復成舊版本，並記成一個新版本（歷史不會消失） */
async function restoreVersion(dir, { sha, identity, loose }) {
  needSha(sha);
  if (!(await currentBranch(dir))) throw new FriendlyError(T`請先回到最新版本，再恢復舊內容。`, 'TRAVELING');
  const head = await headSha(dir);
  if (!head) throw new FriendlyError(T`這個分支還沒有版本。請先儲存第一個版本，再恢復成其他版本。`, 'UNBORN');
  await ensureClean(dir, { loose });
  const env = await identityEnv(dir, identity);
  if (await test(dir, ['diff', '--quiet', head, sha])) throw new FriendlyError(T`現在的內容和那個版本完全一樣，不需要恢復。`, 'SAME');
  await ensureNoClobber(dir, sha);
  const [time, subject] = (await text(dir, ['show', '-s', '--format=%ct%x00%s', sha])).split('\0');
  await run(dir, ['read-tree', '-m', '-u', head, sha]);
  try {
    await run(dir, ['commit', '-q', '-F', '-'], { input: T`恢復成 ${stamp(new Date(time * 1000)).replace('.', ':')} 的版本：${subject}`, env });
  } catch (e) {
    await run(dir, ['read-tree', '-m', '-u', sha, head]);
    throw e;
  }
  return { sha: await headSha(dir) };
}

/* ───────────── 分支 ───────────── */

async function newRefName(dir, input, kind, except) {
  const name = cleanName(input);
  const tag = kind === 'tags';
  if (!name) throw new FriendlyError(tag ? T`請輸入標籤名稱。` : T`請輸入分支名稱。`, 'BAD_NAME');
  if (name.toUpperCase() === 'HEAD' || isReservedName(name) || !(await test(dir, ['check-ref-format', `refs/${kind}/${name}`]))) {
    throw new FriendlyError(T`這個名稱不能使用，請換一個。`, 'BAD_NAME');
  }
  const names = (await text(dir, ['for-each-ref', '--format=%(refname)', `refs/${kind}`])).split('\n').map((r) => r.slice(`refs/${kind}/`.length));
  const low = name.toLowerCase();
  const clash = names.find((n) => n && n !== except && (n.toLowerCase() === low || n.toLowerCase().startsWith(low + '/') || low.startsWith(n.toLowerCase() + '/')));
  if (clash) throw new FriendlyError(tag ? T`已經有名稱相近的標籤「${clash}」，請換一個名稱。` : T`已經有名稱相近的分支「${clash}」，請換一個名稱。`, 'EXISTS');
  return name;
}

/** 建立並切換到新分支。沒指定版本時，未儲存的修改會一起帶過去。 */
async function createBranch(dir, { name, sha, loose }) {
  const head = await headSha(dir);
  if (!head) throw new FriendlyError(T`請先儲存第一個版本，才能建立分支。`, 'UNBORN');
  await ensureNoOp(dir);
  const clean = await newRefName(dir, name, 'heads');
  if (sha && needSha(sha) !== head) {
    await ensureClean(dir, { loose });
    await ensureNotOrphaning(dir);
    await ensureNoClobber(dir, sha);
    await run(dir, ['switch', '-q', '--no-overwrite-ignore', '--no-track', '-c', clean, sha]);
  } else {
    await run(dir, ['switch', '-q', '-c', clean]);
  }
  await writeMemo(dir, { returnBranch: null, visiting: null });
  return { name: clean };
}

async function renameBranch(dir, { from, to }) {
  await assertBranch(dir, from);
  const name = await newRefName(dir, to, 'heads', from);
  if (name !== from) await run(dir, ['branch', '-M', from, name]);
  const memo = await readMemo(dir);
  if (memo.returnBranch === from) await writeMemo(dir, { returnBranch: name });
  return { name };
}

async function deleteBranch(dir, { name, force = false }) {
  await assertBranch(dir, name);
  if ((await currentBranch(dir)) === name) throw new FriendlyError(T`不能刪除你正在使用的分支，請先切換到別的分支。`, 'CURRENT');
  const { local } = await getBranches(dir);
  const others = local.filter((b) => b.name !== name).map((b) => b.sha);
  const n = Number(await text(dir, ['rev-list', '--count', `refs/heads/${name}`, '--not', ...others, '--remotes', '--tags']));
  if (n > 0 && !force) throw new FriendlyError(T`「${name}」裡有 ${n} 個版本還沒合併到其他分支。刪除後，這些內容也會跟著消失。`, 'UNMERGED', { count: n });
  const { sha } = local.find((b) => b.name === name);
  await run(dir, ['branch', '-q', '-D', '--', name]);
  return { name, sha };
}

async function undeleteBranch(dir, { name, sha }) {
  await run(dir, ['branch', '--no-track', await newRefName(dir, name, 'heads'), needSha(sha)]);
  return { name };
}

/* ───────────── 合併 ───────────── */

async function previewMerge(dir, { from, into }) {
  await assertBranch(dir, from);
  await assertBranch(dir, into);
  const [a, b] = [`refs/heads/${from}`, `refs/heads/${into}`];
  const commits = Number(await text(dir, ['rev-list', '--count', `${b}..${a}`]));
  if (!commits) return { commits: 0, files: [], conflicts: [] };
  const r = await run(dir, ['merge-tree', '--write-tree', '--name-only', '--no-messages', '--allow-unrelated-histories', '-z', b, a], { ok: [0, 1] });
  const [tree, ...conflicts] = splitZ(r.stdout);
  const files = splitZ(await text(dir, ['diff', '--no-renames', '--name-only', '-z', b, tree]));
  const clash = r.code === 1 ? conflicts : [];
  return { commits, files: [...new Set([...files, ...clash])], conflicts: clash };
}

/** style：no-ff 一律建立合併紀錄；ff 能直接前進就不另外建立 */
async function startMerge(dir, { ref, label, message, env, extra = [], style = 'no-ff' }) {
  const head = await headSha(dir);
  await ensureNoClobber(dir, ref);
  const r = await run(dir, ['merge', '-q', style === 'ff' ? '--ff' : '--no-ff', '--no-edit', ...extra, '-m', message, ref], { env, ok: [0, 1, 2, 128] });
  if (r.code === 0) return { conflict: false, changed: (await headSha(dir)) !== head };
  const unmerged = splitZ(await text(dir, ['ls-files', '-u', '-z']));
  if (!unmerged.length) {
    if (fs.existsSync(path.join(await gitDir(dir), 'MERGE_HEAD'))) await run(dir, ['merge', '--abort']);
    throw explain(r.stderr + r.stdout);
  }
  await writeMemo(dir, { mergeLabel: label, mergeMessage: message, mergeHead: await text(dir, ['rev-parse', '--verify', '-q', 'MERGE_HEAD']) });
  await noteConflicts(dir);
  return { conflict: true };
}

async function merge(dir, { from, into, identity, style, loose }) {
  if (from === into) throw new FriendlyError(T`請選擇兩個不同的分支。`, 'SAME');
  await assertBranch(dir, from);
  await assertBranch(dir, into);
  await ensureClean(dir, { loose });
  const env = await identityEnv(dir, identity);
  const original = await currentBranch(dir);
  await switchBranch(dir, { name: into, loose });
  try {
    // 取消第一個版本再重新儲存後，兩個分支會沒有共同的起點，這時一樣可以合併
    const r = await startMerge(dir, { ref: `refs/heads/${from}`, label: from, message: T`合併「${from}」到「${into}」`, env, style, extra: ['--allow-unrelated-histories'] });
    if (r.conflict) await writeMemo(dir, { mergeOrigin: original });
    return r;
  } catch (e) {
    if (original && original !== into) await switchBranch(dir, { name: original, loose }).catch(() => {});
    throw e;
  }
}

async function abortMerge(dir, { loose, trash } = {}) {
  const memo = await readMemo(dir);
  const { lost, beside } = await keepEdits(dir, { trash, touches: await indexChanges(dir), dropping: true }, () => backOut(dir, ['merge', '--abort']));
  await writeMemo(dir, FORGET);
  return { lost, beside, ...(await returnTo(dir, memo.mergeOrigin, { loose })) };
}
/**
 * 取消做到一半的動作。一邊是檔案、另一邊是同名資料夾時，Git 自己的取消會失敗，這時直接回到目前的版本。
 * 只能在 keepEdits 裡使用，因為使用者另外改過的內容都要先收好。
 */
async function backOut(dir, args) {
  const r = await run(dir, args, { ok: [0, 1, 128] });
  if (r.code !== 0) await run(dir, ['reset', '-q', '--hard']);
}
/** 動作開始前如果是從別的分支切換過來的，取消後回到那裡。另外改過檔案時無法切換，就留在目前的分支（stayed） */
async function returnTo(dir, name, { loose } = {}) {
  if (!name) return {};
  return switchBranch(dir, { name, loose }).then(() => ({}), async () => ({ stayed: await currentBranch(dir) }));
}

async function finishMerge(dir, { identity }) {
  if (await text(dir, ['ls-files', '-u'])) throw new FriendlyError(T`還有檔案沒有選擇要保留哪一份。`, 'UNRESOLVED');
  const memo = await readMemo(dir);
  const env = await identityEnv(dir, identity);
  await run(dir, ['commit', '-q', '--cleanup=whitespace', '-F', '-'], { input: memo.mergeMessage ?? T`合併分支`, env });
  await writeMemo(dir, FORGET);
  return {};
}

const MARK = 60;
const utf8 = (buf) => {
  if (buf.subarray(0, 8000).includes(0)) return null;
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buf); } catch { return null; }
};

async function conflictStages(dir, file) {
  const memo = await readMemo(dir);
  let lines = splitZ(await text(dir, ['ls-files', '-u', '-z', '--', file]));
  if (!lines.length) lines = (memo.conflicts ?? []).filter((l) => conflictPath(l) === file);
  if (!lines.length) throw new FriendlyError(T`這個檔案沒有需要選擇的內容。`, 'NO_CONFLICT');
  const s = {};
  for (const l of lines) {
    const [mode, oid, stage] = l.split('\t')[0].split(' ');
    s[stage] = { mode, oid };
  }
  return s;
}

const blob = async (dir, oid) => (await run(dir, ['cat-file', 'blob', oid], { binary: true })).stdout;

/** 切成「相同」與「不同」的段落 */
async function conflictSections(dir, s) {
  if (!s[2] || !s[3] || /^(12|16)/.test(s[2].mode + '') || /^(12|16)/.test(s[3].mode + '')) return null;
  const [a, b] = await Promise.all([blob(dir, s[2].oid), blob(dir, s[3].oid)]);
  if (a.length > 2e6 || b.length > 2e6 || utf8(a) == null || utf8(b) == null) return null;
  const base = s[1]?.oid ?? (await text(dir, ['hash-object', '-w', '--stdin'], { input: '' }));
  const r = await run(dir, ['merge-file', '-p', '--object-id', `--marker-size=${MARK}`, s[2].oid, base, s[3].oid], { ok: [...Array(128).keys()] });
  const sections = [];
  let mode = 'same';
  let cur = { type: 'same', text: '' };
  const push = () => { if (cur.type === 'conflict' || cur.text) sections.push(cur); };
  for (const line of r.stdout.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
    if (line.startsWith('<'.repeat(MARK))) { push(); cur = { type: 'conflict', ours: '', theirs: '' }; mode = 'ours'; }
    else if (mode === 'ours' && line.startsWith('='.repeat(MARK))) mode = 'theirs';
    else if (mode === 'theirs' && line.startsWith('>'.repeat(MARK))) { push(); cur = { type: 'same', text: '' }; mode = 'same'; }
    else if (mode === 'same') cur.text += line;
    else cur[mode] += line;
  }
  push();
  return sections.flatMap((x) => (x.type === 'conflict' ? refine(x) : [x]));
}

/**
 * Git 會把相隔很近、或中間沒有英數字的衝突黏成一大段（中文文章幾乎都會中）。
 * 這裡把兩邊完全相同的行再切出來，讓使用者能逐段選擇。
 */
function refine(x) {
  const cut = (t) => t.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  const a = cut(x.ours);
  const b = cut(x.theirs);
  if (!a.length || !b.length || a.length * b.length > 4e6) return [x];
  const w = b.length + 1;
  const lcs = new Uint32Array((a.length + 1) * w);
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) {
    lcs[i * w + j] = a[i] === b[j] ? lcs[(i + 1) * w + j + 1] + 1 : Math.max(lcs[(i + 1) * w + j], lcs[i * w + j + 1]);
  }
  const out = [];
  const add = (type, key, line) => {
    let last = out.at(-1);
    if (last?.type !== type) out.push(last = type === 'same' ? { type, text: '' } : { type, ours: '', theirs: '' });
    last[key] += line;
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { add('same', 'text', a[i]); i++; j++; }
    else if (j >= b.length || (i < a.length && lcs[(i + 1) * w + j] >= lcs[i * w + j + 1])) add('conflict', 'ours', a[i++]);
    else add('conflict', 'theirs', b[j++]);
  }
  // 只隔著空白行的衝突併在一起，避免切得太碎
  return out.reduce((acc, s) => {
    const [gap, prev] = [acc.at(-1), acc.at(-2)];
    if (s.type === 'conflict' && gap?.type === 'same' && !gap.text.trim() && prev?.type === 'conflict') {
      acc.pop();
      prev.ours += gap.text + s.ours;
      prev.theirs += gap.text + s.theirs;
    } else acc.push(s);
    return acc;
  }, []);
}

async function getConflict(dir, { path: file }) {
  const s = await conflictStages(dir, file);
  const sections = await conflictSections(dir, s);
  const side = async (e) => {
    if (!e) return null;
    const data = await blob(dir, e.oid);
    return { size: data.length, image: imageUrl(file, data) };
  };
  const [ours, theirs] = await Promise.all([side(s[2]), side(s[3])]);
  return { path: file, ours, theirs, sections: sections?.some((x) => x.type === 'conflict') ? sections : null };
}

async function putResolved(dir, file, entry) {
  if (!entry) {
    await run(dir, ['update-index', '--force-remove', '--', file]);
    if (!fs.lstatSync(inside(dir, file), { throwIfNoEntry: false })?.isDirectory()) await fsp.rm(inside(dir, file), { force: true });
    return;
  }
  await run(dir, ['update-index', '--add', '--cacheinfo', `${entry.mode},${entry.oid},${file}`]);
  await run(dir, ['checkout-index', '-f', '--', file]);
}

/** choice: ours | theirs | both（另存一份）| picks（逐段選擇）| manual（已經用其他程式改好） */
async function resolveConflict(dir, { path: file, choice, picks, trash }) {
  inside(dir, file);
  if (choice === 'manual') {
    const now = await fsp.readFile(path.join(dir, file)).catch(() => null);
    if (now && /^(<{7}|>{7})( |\r?$)/m.test(now.toString('latin1'))) throw new FriendlyError(T`檔案裡還有「<<<<<<<」這類衝突記號。請先在編輯程式裡刪掉它們並存檔。`, 'MARKERS');
    await run(dir, ['add', '-A', '--', file]);
    return {};
  }
  await ensureNotCovering(dir, [file], { leaving: [] });
  await ensureUnlocked(dir, [file]);
  const s = await conflictStages(dir, file);
  const { marks } = await readMemo(dir);
  const told = {};
  const put = async (entry) => {
    if (await handEdited(dir, marks, file)) { // 使用者自己改過這個檔案，先把那一份移到垃圾桶
      const bag = await newBag(dir);
      await move(inside(dir, file), path.join(bag, file));
      Object.assign(told, { lost: 1, beside: await throwAway(dir, bag, [file], trash) });
      await removeEmptyDirs(path.dirname(bag), [path.join(path.basename(bag), file)]);
    }
    await putResolved(dir, file, entry);
    if (marks) await writeMemo(dir, { marks: { ...marks, [file]: await fingerprint(dir, file) } });
  };
  if (choice === 'ours') await put(s[2]);
  else if (choice === 'theirs') await put(s[3]);
  else if (choice === 'both') {
    if (!s[2] || !s[3]) throw new FriendlyError(T`只有一邊有這個檔案，無法兩份都留。`, 'ONE_SIDE');
    const tag = ((await findOp(dir))?.theirs || T`另一份`).replace(/[/\\:*?"<>|\x00-\x1f]/g, '-').slice(0, 40);
    const copy = path.relative(dir, await freeName(dir, file, tag)).split(path.sep).join('/');
    await put(s[2]);
    await putResolved(dir, copy, s[3]);
    return { copy, ...told };
  } else if (choice === 'picks') {
    const sections = await conflictSections(dir, s);
    if (!sections) throw new FriendlyError(T`這個檔案只能整份選擇。`, 'NO_SECTIONS');
    let i = 0;
    const out = sections.map((x) => {
      if (x.type === 'same') return x.text;
      const p = picks?.[i++];
      if (p === 'ours') return x.ours;
      if (p === 'theirs') return x.theirs;
      if (p === 'both') return x.ours + (x.ours && !x.ours.endsWith('\n') ? '\n' : '') + x.theirs;
      throw new FriendlyError(T`還有段落沒有選擇。`, 'UNRESOLVED');
    }).join('');
    const oid = await text(dir, ['hash-object', '-w', '--stdin'], { input: out });
    await put({ mode: s[2].mode, oid });
  } else throw new FriendlyError(T`請選擇要保留哪一份。`, 'BAD_CHOICE');
  return told;
}

/* ───────────── 歷史與內容 ───────────── */

const TAGGED = ':tags'; // 分支名稱不能有冒號，所以不會弄混

/** ref 是分支名稱、ALL（全部）或 TAGGED（有標籤的版本）。file：只看改過這個檔案的版本（會跟著檔案改名往前追） */
async function getLog(dir, { ref = 'ALL', limit = 200, file } = {}) {
  if (!(await headSha(dir)) && !(await getBranches(dir)).local.length) return { commits: [], more: false };
  let range = ['--branches', '--tags', '--remotes', ...((await headSha(dir)) ? ['HEAD'] : [])];
  if (file) { inside(dir, file); range = ['--follow', 'HEAD']; }
  else if (ref === TAGGED) range = ['--no-walk=sorted', '--tags'];
  else if (ref !== 'ALL') { await assertBranch(dir, ref); range = [`refs/heads/${ref}`]; }
  const n = Math.min(Number(limit) || 200, 5000);
  const out = await text(dir, ['log', '-z', '--date-order', `--max-count=${n + 1}`, '--no-patch', '--format=%H%x1f%P%x1f%an%x1f%ct%x1f%s', ...range, '--', ...(file ? [file] : [])]);
  const commits = splitZ(out).map((r) => {
    const [sha, parents, author, time, subject] = r.split('\x1f');
    return { sha, parents: parents.split(' ').filter(Boolean), author, time: Number(time), subject };
  });
  return { commits: commits.slice(0, n), more: commits.length > n };
}

async function parentOf(dir, sha) {
  const p = (await text(dir, ['show', '-s', '--format=%P', sha])).split(' ')[0];
  return p || text(dir, ['hash-object', '-w', '-t', 'tree', '--stdin'], { input: '' });
}

/** full：多查出信箱、上一個提交，以及是否已在目前分支、是否已推送 */
async function getCommit(dir, { sha, full }) {
  needSha(sha);
  const [author, time, body, parents, email] = (await text(dir, ['show', '-s', '--format=%an%x00%ct%x00%B%x00%P%x00%ae', sha])).split('\0');
  const parts = splitZ(await text(dir, ['diff-tree', '-r', '-z', '--no-renames', '--name-status', await parentOf(dir, sha), sha]));
  const files = [];
  for (let i = 0; i + 1 < parts.length; i += 2) files.push({ path: parts[i + 1], kind: { A: 'new', D: 'deleted' }[parts[i]] ?? 'modified' });
  const more = full && { email, parents: parents.trim().split(' ').filter(Boolean), inHead: await test(dir, ['merge-base', '--is-ancestor', sha, 'HEAD']), pushed: await isPushed(dir, sha) };
  return { sha, author, time: Number(time), message: body.trim(), isMerge: parents.trim().includes(' '), files, ...more };
}

const isPushed = async (dir, sha) => !!(await text(dir, ['for-each-ref', '--count=1', '--contains', sha, '--format=x', 'refs/remotes']));

const IMAGE = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml' };
function imageUrl(file, data) {
  const type = IMAGE[path.extname(file).slice(1).toLowerCase()];
  return type && data && data.length < 15e6 ? `data:${type};base64,${data.toString('base64')}` : null;
}

/** 超過這個大小的檔案不讀進來比較。放了照片的 PDF 常常很大，但文字不多，所以放寬 */
const previewLimit = (file) => (/\.pdf$/i.test(file) ? 60e6 : 15e6);

async function blobAt(dir, tree, file) {
  const r = await run(dir, ['rev-parse', '--verify', '-q', `${tree}:${file}`], { ok: [0, 1, 128] });
  if (r.code !== 0) return null;
  const oid = r.stdout.trim();
  if ((await text(dir, ['cat-file', '-t', oid], { ok: [0, 128] })) !== 'blob') return null;
  const size = Number(await text(dir, ['cat-file', '-s', oid]));
  return { size, data: size < previewLimit(file) ? await blob(dir, oid) : null };
}

/** 不受使用者個人設定影響的比對格式 */
const PATCH = ['--no-color', '--no-ext-diff', '--no-textconv', '--no-renames', '--src-prefix=a/', '--dst-prefix=b/', '-U3'];

/** 把比對結果切成一段一段（以原始位元組處理，任何編碼都不會變）。id 用來確認內容沒有再變動。 */
function splitPatch(buf) {
  const lines = buf.toString('latin1').match(/[^\n]*\n|[^\n]+$/g) ?? [];
  const head = [];
  const hunks = [];
  for (const line of lines) {
    const m = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (m) hunks.push({ a: +m[1], an: +(m[2] ?? 1), b: +m[3], bn: +(m[4] ?? 1), body: '', title: line });
    else if (hunks.length) hunks.at(-1).body += line;
    else head.push(line);
  }
  for (const h of hunks) h.id = createHash('sha1').update(h.title + h.body, 'latin1').digest('hex').slice(0, 16);
  return { head, hunks };
}

/**
 * sha 為空時，比較目前檔案與最後儲存的版本。
 * side：staged 看已暫存的修改、unstaged 看未暫存的修改，每一段會附上可以單獨暫存的 hunk 代碼。
 */
async function getDiff(dir, { sha, path: file, side }) {
  const disk = inside(dir, file);
  let before;
  let after;
  let args;
  if (sha) {
    const parent = await parentOf(dir, needSha(sha));
    [before, after] = await Promise.all([blobAt(dir, parent, file), blobAt(dir, sha, file)]);
    args = [parent, sha, '--', file];
  } else if (side === 'staged') {
    [before, after] = await Promise.all([(await headSha(dir)) ? blobAt(dir, 'HEAD', file) : null, blobAt(dir, ':0', file)]);
    args = ['--cached', '--', file];
  } else {
    before = side ? await blobAt(dir, ':0', file) : (await headSha(dir)) ? await blobAt(dir, 'HEAD', file) : null;
    const st = await fsp.lstat(disk).catch(() => null);
    after = st?.isFile() ? { size: st.size, data: st.size < previewLimit(file) ? await fsp.readFile(disk) : null } : null;
    args = before ? [...(side ? [] : ['HEAD']), '--', file] : ['--no-index', '--', '/dev/null', file];
  }
  const sizes = { before: before?.size ?? null, after: after?.size ?? null };
  if (!before && !after) return { kind: 'binary', ...sizes };
  const images = [before, after].map((v) => v && imageUrl(file, v.data));
  if (images.some(Boolean)) return { kind: 'image', ...sizes, beforeImage: images[0], afterImage: images[1] };
  const office = await compareOffice(file, [before, after]);
  if (office) return { ...office, ...sizes };

  const decode = (enc) => (buf) => { try { return new TextDecoder(enc, { fatal: true }).decode(buf); } catch { return null; } };
  const bufs = [before, after].filter(Boolean).map((v) => v.data);
  if (bufs.some((b) => !b || b.length > 3e6 || b.subarray(0, 8000).includes(0))) return { kind: 'binary', ...sizes };
  const enc = ['utf-8', 'big5'].find((e) => bufs.every((b) => decode(e)(b) != null));
  if (!enc) return { kind: 'binary', ...sizes };

  const r = await run(dir, ['diff', '--text', ...PATCH, ...args], { ok: [0, 1], binary: true });
  const ids = side && before && after ? splitPatch(r.stdout).hunks.map((x) => x.id) : [];
  const lines = [];
  let a = 0;
  let b = 0;
  let started = false;
  let truncated = false;
  for (const raw of new TextDecoder(enc).decode(r.stdout).split('\n')) {
    const m = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(raw);
    if (m) { a = +m[1]; b = +m[2]; started = true; lines.push({ t: '@', line: b || a, hunk: ids.shift() }); continue; }
    if (!started || !raw || raw[0] === '\\') continue;
    if (lines.length >= 3000) { truncated = true; break; }
    const line = raw.slice(1).replace(/\r$/, '');
    if (raw[0] === '+') lines.push({ t: '+', n: b++, text: line });
    else if (raw[0] === '-') lines.push({ t: '-', n: a++, text: line });
    else { lines.push({ t: ' ', n: b++, text: line }); a++; }
  }
  return { kind: 'text', lines, truncated, ...sizes };
}

async function readOldFile(dir, { sha, path: file }) {
  needSha(sha);
  inside(dir, file);
  return (await run(dir, ['cat-file', '--filters', `${sha}:${file}`], { binary: true })).stdout;
}

/* ───────────── 標籤 ───────────── */

async function addTag(dir, { name, sha, identity }) {
  const clean = await newRefName(dir, name, 'tags');
  const env = await identityEnv(dir, identity);
  await run(dir, ['tag', '-a', '-F', '-', clean, needSha(sha)], { input: String(name).trim(), env });
  return { name: clean };
}

/** 不在任何分支上、只靠這個標籤才找得到的版本有幾個（例如分支已經刪除） */
const heldBy = async (dir, name) => Number(await text(dir, ['rev-list', '--count', `refs/tags/${name}`, '--not', `--exclude=${name}`, '--tags', '--branches', '--remotes']));

/** 要刪除的標籤的代碼。有版本只靠它留著的話，要先提醒（force：已經提醒過了） */
async function tagToDrop(dir, { name, force }) {
  const id = (await tagIds(dir)).get(name);
  if (!id) throw new FriendlyError(T`找不到這個標籤。`, 'NO_TAG');
  const n = force ? 0 : await heldBy(dir, name);
  if (n) throw new FriendlyError(T`有 ${n} 個版本不在任何分支上，只靠標籤「${name}」留著。刪除標籤後，這些版本也會跟著消失。`, 'ONLY_TAG', { count: n });
  return id;
}

/** 只拿掉標籤，不會動到版本和檔案。list：[[名稱, 代碼], …] */
const dropTags = async (dir, list) => { if (list.length) await run(dir, ['update-ref', '--stdin', '-z'], { input: list.map(([name, id]) => `delete refs/tags/${name}\0${id}\0`).join('') }); };

/** 記下來：這個標籤是在這裡刪掉的 */
async function noteGone(dir, { name, id }) {
  const gone = goneTags(await readMemo(dir));
  await writeMemo(dir, { goneTags: Object.fromEntries(gone.set(name, [...new Set([...(gone.get(name) ?? []), id])])) });
}

/** 刪除標籤。下次同步時，雲端上的也會一起刪除 */
async function deleteTag(dir, { name, force }) {
  const id = await tagToDrop(dir, { name, force });
  await noteGone(dir, { name, id });
  await dropTags(dir, [[name, id]]);
  return { name, id };
}

/** 做出內容相同、代碼不同的標籤（時間晚一秒）。沒有附說明的、有簽章的不能改，就用原來的 */
async function renewTag(dir, id) {
  const { stdout } = await run(dir, ['cat-file', 'tag', needSha(id)], { binary: true, ok: [0, 128] });
  const old = stdout.toString('latin1'); // 說明不一定是 UTF-8，原封不動地留著
  const next = old.replace(/^(tagger .*> )(\d+)/m, (_, who, at) => who + (Number(at) + 1));
  return next === old || old.includes('-----BEGIN ') ? id : (await run(dir, ['mktag', '--no-strict'], { input: Buffer.from(next, 'latin1') })).stdout.trim();
}

/** 救回刪掉的標籤。雲端上也已經刪除的話要換一個代碼，不然刪除它的那台電腦會以為是舊的又跑回來，再刪除一次 */
async function undeleteTag(dir, { name, id }) {
  if ((await tagIds(dir)).has(name)) throw new FriendlyError(T`已經有另一個標籤「${name}」了。`, 'EXISTS');
  const memo = await readMemo(dir);
  const known = memo.cloudTags?.tags;
  await run(dir, ['update-ref', `refs/tags/${name}`, known && known[name] !== id ? await renewTag(dir, id) : needSha(id), '0'.repeat(id.length)]);
  const gone = goneTags(memo);
  gone.set(name, (gone.get(name) ?? []).filter((x) => x !== id));
  await writeMemo(dir, { goneTags: Object.fromEntries([...gone].filter(([, ids]) => ids.length)) });
  return { name };
}

/*
 * 標籤和雲端保持一致。Git 只會上傳、下載多出來的標籤；刪除，或同一個名稱改放到別的版本，都不會跟著更新，
 * 還會把一邊刪掉的，從另一邊再帶回來。所以由 App 自己記住兩件事，才分得出來是哪一邊改的：
 *  - goneTags：使用者在這裡刪掉、雲端上可能還有的標籤，名稱 → 代碼（同一個名稱可能刪過好幾次）
 *  - cloudTags：上次看到時，雲端（url）有哪些標籤（tags，名稱 → 代碼），以及已經從那裡刪掉的（dead，代碼）。
 *    刪掉之後還要記著，因為別的電腦（例如還在用 0.4.0 以前的版本）會把它再傳上去
 */

const goneTags = (memo) => new Map(Object.entries(memo.goneTags ?? {}));
/** 還不知道雲端有哪些標籤時是 null */
const cloudTags = (memo, url) => (memo.cloudTags?.url === url ? new Map(Object.entries(memo.cloudTags.tags)) : null);
/** 只對同一個網址有效：在自己的那一份刪掉的，換成連接別人的專案時不能跟著刪除 */
const deadTags = (memo, url) => new Set(memo.cloudTags?.url === url ? memo.cloudTags.dead : []);

/** 還沒同步到雲端的標籤有幾個，包含加上的和刪除的 */
async function waitingTags(dir, tags, memo, url) {
  const [gone, known] = [goneTags(memo), cloudTags(memo, url)];
  const old = [...gone].filter(([name, ids]) => !known || ids.includes(known.get(name))); // 刪除的，或改放到別的版本的
  const fresh = known ? tags.filter((t) => t.noted && !known.has(t.name)).slice(0, 20) : [];
  // 不在任何分支上的版本不會上傳，標籤也就不會
  const ready = await Promise.all(fresh.map((t) => run(dir, ['rev-list', '--count', '--max-count=1', t.sha, '--not', '--branches'], { ok: [0, 128] })));
  return old.length + ready.filter((r) => r.stdout.trim() === '0').length;
}

/** 下載雲端的最新狀態。Git 會順便帶回這裡沒有的標籤，連使用者刪掉的也會，所以要再拿掉一次 */
async function fetchFrom(dir, args, net) {
  const memo = await readMemo(dir);
  const [gone, dead] = [goneTags(memo), deadTags(memo, await urlOf(dir, await mainRemote(dir)))];
  const before = await tagIds(dir);
  const came = async () => (await readTags(dir)).filter((t) => !before.has(t.name));
  try { await run(dir, ['fetch', '--progress', ...args], { network: true, ...net }); } finally {
    if (gone.size) await dropTags(dir, (await came()).filter((t) => gone.get(t.name)?.includes(t.id)).map((t) => [t.name, t.id]));
    // 沒有附說明的標籤，代碼就是版本本身，分不出來是不是別人重新加上的，所以留著
    if (dead.size) for (const { name, id, noted } of await came()) if (noted && dead.has(id) && !(await heldBy(dir, name))) await dropTags(dir, [[name, id]]);
  }
}

/** 推送的結果裡，每個標籤怎麼樣了：* 新增、+ 換掉、- 刪除、= 沒有變、! 沒有成功 */
const pushedTags = (out) => [...out.matchAll(/^([*+=!-])\t[^\t\n]*:refs\/tags\/([^\t\n]+)\t(.*)$/gm)].map(([, mark, name, why]) => ({ mark, name, why }));

/**
 * 推送之前呼叫：別的電腦刪掉、或改放到別的版本的標籤，這裡也跟著更新。
 * 推送之後再用推送的結果呼叫 finish：把在這裡刪掉、或改放過的標籤更新到雲端。
 */
async function matchTags(dir, remote, net) {
  const memo = await readMemo(dir);
  const gone = goneTags(memo);
  const url = await urlOf(dir, remote);
  const [known, dead] = [cloudTags(memo, url), deadTags(memo, url)];
  const here = await tagIds(dir);
  const [cloud, heads] = [new Map(), []];
  const [removed, moved, again] = [[], [], []];
  /** 可以自動再刪除一次：附有說明（不是別人重新加上的），而且版本在雲端的分支上，不是只靠這個標籤留著 */
  const spare = async (id) => (await text(dir, ['cat-file', '-t', id], { ok: [0, 128] })) === 'tag'
    && (await text(dir, ['rev-list', '--count', '--max-count=1', '--stdin'], { input: [id, ...heads.map((h) => `^${h}`)].join('\n'), ok: [0, 128] })) === '0';
  if (here.size || gone.size || dead.size) {
    for (const line of (await text(dir, ['ls-remote', '--refs', '--heads', '--tags', remote], { network: true, ...net })).split('\n').filter(Boolean)) {
      const [id, ref] = line.split('\t');
      if (ref.startsWith('refs/tags/')) cloud.set(ref.slice(10), id); else heads.push(id);
    }
    // 雲端連分支都沒有，代表是重新建立的，不是有人把標籤刪掉
    for (const [name, id] of heads.length ? here : []) {
      if (known?.get(name) !== id || cloud.get(name) === id || moved.length > 99 || (await heldBy(dir, name))) continue;
      if (cloud.has(name)) moved.push(name);
      else { await dropTags(dir, [[name, id]]); removed.push({ name, id }); }
    }
    if (moved.length) await run(dir, ['fetch', '--no-tags', remote, ...moved.map((n) => `+refs/tags/${n}:refs/tags/${n}`)], { network: true, ...net });
    for (const [name, id] of cloud) if (dead.has(id) && here.get(name) !== id && (await spare(id))) again.push({ name, id });
  }
  return async (out) => {
    const mine = await tagIds(dir);
    const now = new Map(cloud);
    const note = (list) => { for (const { mark, name } of list) if (mark === '-') now.delete(name); else if (mark !== '!') now.set(name, mine.get(name)); };
    const first = pushedTags(out);
    note(first);
    const differs = (at) => [...gone].filter(([name, ids]) => ids.includes(at.get(name)) && mine.get(name) !== at.get(name));
    const todo = [...new Set([...differs(cloud).map(([name]) => name), ...again.map((t) => t.name)])].slice(0, 100); // 重複的話 Git 會整批拒絕
    const second = !todo.length ? [] : pushedTags((await run(dir, ['push', '--porcelain', ...todo.map((n) => `--force-with-lease=refs/tags/${n}:${cloud.get(n)}`), remote, ...todo.map((n) => `${mine.has(n) ? `refs/tags/${n}` : ''}:refs/tags/${n}`)], { network: true, ...net, ok: [0, 1] })).stdout);
    note(second);
    const refused = second.filter((t) => t.why.startsWith('[remote rejected]')).map((t) => t.name);
    // 這次沒有處理完的，下次再繼續；雲端不允許的就不用再試了
    const left = differs(now).filter(([name]) => !refused.includes(name));
    // 雲端上有同名的標籤，但標示的是別的版本（兩邊各自加上的）：都不動，第一次看到時說一聲
    const clash = [...mine].filter(([name, id]) => now.has(name) && now.get(name) !== id && known?.get(name) !== now.get(name) && !refused.includes(name) && !left.some(([n]) => n === name)).map(([name]) => name);
    for (const id of [...gone.values()].flat()) dead.add(id);
    for (const name of refused) dead.delete(cloud.get(name));
    await writeMemo(dir, { goneTags: left.length ? Object.fromEntries(left) : null, cloudTags: { url, tags: Object.fromEntries(now), dead: [...dead] } });
    return { changed: removed.length + moved.length > 0 || [...first, ...second].some((t) => '*+-'.includes(t.mark)), removed, again: again.filter((t) => !now.has(t.name)), clash, refused };
  };
}

/* ───────────── 忽略 ───────────── */

const escapeIgnore = (p) => p.replace(/([\\*?[\]!#])/g, '\\$1').replace(/ $/, '\\ ');

async function getIgnored(dir) {
  const t = await fsp.readFile(path.join(dir, '.gitignore'), 'utf8').catch(() => '');
  return t.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
}

async function ignore(dir, { path: file, scope }) {
  inside(dir, file);
  let rule;
  if (scope === 'ext') {
    const ext = path.posix.extname(file);
    if (!ext) throw new FriendlyError(T`這個檔案沒有副檔名。`, 'NO_EXT');
    rule = `*${escapeIgnore(ext)}`;
  } else if (scope === 'folder') {
    const d = path.posix.dirname(file);
    if (d === '.') throw new FriendlyError(T`這個檔案不在子資料夾裡。`, 'NO_DIR');
    rule = `/${escapeIgnore(d)}/`;
  } else rule = `/${escapeIgnore(file)}`;
  const target = path.join(dir, '.gitignore');
  const old = await fsp.readFile(target, 'utf8').catch(() => '');
  if (!old.split(/\r?\n/).includes(rule)) await fsp.writeFile(target, old + (old && !old.endsWith('\n') ? '\n' : '') + rule + '\n');
  return { rule };
}

async function unignore(dir, { rule }) {
  const target = path.join(dir, '.gitignore');
  const old = await fsp.readFile(target, 'utf8').catch(() => '');
  await fsp.writeFile(target, old.split('\n').filter((l) => l.replace(/\r$/, '') !== rule).join('\n'));
  return {};
}

/* ───────────── 雲端 ───────────── */

function checkUrl(url) {
  const u = String(url ?? '').trim();
  if (!/^(https?:\/\/[^\s/]+\/\S+|git@[^\s:]+:\S+|ssh:\/\/\S+|file:\/\/\S+)$/.test(u)) {
    throw new FriendlyError(T`這看起來不是雲端專案的網址。網址通常像這樣：https://github.com/帳號/專案`, 'BAD_URL');
  }
  return u;
}

async function connectRemote(dir, { url }, net = {}) {
  const u = checkUrl(url);
  await run(dir, ['ls-remote', '--heads', '--', u], { network: true, ...net });
  const names = (await text(dir, ['remote'])).split('\n');
  await run(dir, names.includes('origin') ? ['remote', 'set-url', 'origin', u] : ['remote', 'add', 'origin', u]);
  return {};
}

async function disconnectRemote(dir) {
  const r = await getRemote(dir, null, { local: [], remote: [] }, null);
  if (r) await run(dir, ['remote', 'remove', r.name]);
  return {};
}

async function clone({ url, parent }, net = {}) {
  const u = checkUrl(url);
  let last = u.replace(/\/+$/, '').split(/[/:]/).pop();
  try { last = decodeURIComponent(last); } catch { /* 保留原樣 */ }
  const base = last.replace(/\.git$/, '').replace(/[\\/:*?"<>|\x00-\x1f]/g, '-').replace(/^\.+/, '') || T`雲端專案`;
  let dest = path.join(parent, base);
  for (let i = 2; fs.existsSync(dest); i++) dest = path.join(parent, `${base}-${i}`);
  try {
    await run(parent, ['clone', '--progress', '--', u, dest], { network: true, ...net });
  } catch (e) {
    // dest 是這次才新建的資料夾，失敗時清掉半成品
    await fsp.rm(dest, { recursive: true, force: true });
    throw e;
  }
  await writeMemo(dest, { cloudTags: { url: await urlOf(dest, 'origin'), tags: Object.fromEntries(await tagIds(dest)) } }).catch(() => {});
  return { dir: dest };
}

async function sync(dir, { identity, allowUnrelated = false, loose }, net = {}) {
  const branch = await currentBranch(dir);
  if (!branch) throw new FriendlyError(T`你正在看舊版本，請先回到最新版本再同步。`, 'TRAVELING');
  if (!(await headSha(dir))) throw new FriendlyError(T`請先儲存第一個版本，再同步到雲端。`, 'UNBORN');
  await ensureNoOp(dir);
  const remote = await mainRemote(dir);
  if (!remote) throw new FriendlyError(T`還沒有連接雲端。`, 'NO_REMOTE');
  const before = await tagIds(dir);
  await fetchFrom(dir, [remote], net);

  const ref = `refs/remotes/${remote}/${branch}`;
  let downloaded = 0;
  if (await test(dir, ['show-ref', '--verify', '-q', ref])) {
    downloaded = Number(await text(dir, ['rev-list', '--count', `HEAD..${ref}`]));
    if (downloaded) {
      await ensureClean(dir, { loose });
      const ahead = Number(await text(dir, ['rev-list', '--count', `${ref}..HEAD`]));
      if (!ahead) {
        await ensureNoClobber(dir, ref);
        await run(dir, ['merge', '-q', '--ff-only', ref]);
      } else {
        const related = await test(dir, ['merge-base', 'HEAD', ref]);
        if (!related && !allowUnrelated) throw new FriendlyError(T`雲端上已經有其他內容，和這個資料夾沒有關係。要把兩邊的內容放在一起嗎？`, 'UNRELATED');
        const env = await identityEnv(dir, identity);
        const r = await startMerge(dir, { ref, label: T`雲端`, message: T`合併雲端上的更新`, env, extra: related ? [] : ['--allow-unrelated-histories'] });
        if (r.conflict) return { conflict: true, downloaded };
      }
    }
  }
  const { local, remote: tracked } = await getBranches(dir);
  const specs = [];
  let uploaded = 0;
  for (const b of local) {
    const t = tracked.find((x) => x.remote === remote && x.name === b.name);
    if (t && t.sha === b.sha) continue;
    if (t && b.name !== branch && !(await test(dir, ['merge-base', '--is-ancestor', t.sha, b.sha]))) continue;
    specs.push(`refs/heads/${b.name}:refs/heads/${b.name}`);
  }
  if (specs.length) uploaded = Number(await text(dir, ['rev-list', '--count', '--branches', '--not', `--remotes=${remote}`]));
  if (!specs.length) specs.push(`refs/heads/${branch}:refs/heads/${branch}`);
  const fresh = [...(await tagIds(dir)).keys()].some((name) => !before.has(name));
  const finish = await matchTags(dir, remote, net);
  const tags = await finish((await run(dir, ['push', '--porcelain', '--progress', '--follow-tags', '-u', remote, ...specs], { network: true, ...net })).stdout);
  return { conflict: false, downloaded, uploaded, tags: { ...tags, changed: tags.changed || fresh } };
}

async function getCloudBranch(dir, { name, from, loose }) {
  const { remote, local } = await getBranches(dir);
  const r = remote.find((b) => b.name === name && (!from || b.remote === from));
  if (!r) throw new FriendlyError(T`雲端上找不到這個分支。`, 'NO_BRANCH');
  if (local.some((b) => b.name === name)) return switchBranch(dir, { name, loose });
  await ensureClean(dir, { loose });
  await ensureNotOrphaning(dir);
  await ensureNoClobber(dir, r.sha);
  await run(dir, ['switch', '-q', '--no-overwrite-ignore', '-c', name, '--track', `${r.remote}/${name}`]);
  await writeMemo(dir, { returnBranch: null, visiting: null });
  return { name };
}

function cloudName(input) {
  return String(input ?? '').normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/-{2,}/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 80);
}

/** 登入 GitHub、建立新的雲端專案並連接 */
async function createOnGitHub(dir, { name, isPrivate = true, apiBase = 'https://api.github.com' }, net = {}) {
  const repo = cloudName(name);
  if (!repo) throw new FriendlyError(T`雲端名稱請使用英文或數字，例如 my-project。`, 'BAD_NAME');
  const cred = await text(dir, ['credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', network: true, ...net });
  const field = (k) => new RegExp(`^${k}=(.*)$`, 'm').exec(cred)?.[1];
  const token = field('password');
  if (!token) throw new FriendlyError(T`GitHub 登入沒有完成。`, 'AUTH');
  let res;
  try {
    res = await fetch(`${apiBase}/user/repos`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'version-helper-for-git' },
      body: JSON.stringify({ name: repo, private: !!isPrivate }),
      signal: net.signal,
    });
  } catch (e) {
    if (net.signal?.aborted) throw new FriendlyError(T`已取消。`, 'CANCELLED');
    throw new FriendlyError(T`連不上 GitHub，請檢查網路後再試一次。`, 'NETWORK', e.message);
  }
  const body = await res.json().catch(() => ({}));
  if (res.status === 422) throw new FriendlyError(T`你的 GitHub 上可能已經有「${repo}」了，請換一個名稱。`, 'EXISTS', body.message);
  if (res.status === 401) {
    await run(dir, ['credential', 'reject'], { input: `protocol=https\nhost=github.com\nusername=${field('username') ?? ''}\npassword=${token}\n\n`, network: true });
    throw new FriendlyError(T`GitHub 登入已過期，請再試一次重新登入。`, 'AUTH');
  }
  if (!res.ok || !body.clone_url) throw new FriendlyError(T`GitHub 沒有成功建立專案，請稍後再試，或改用「貼上網址」。`, 'GITHUB', `${res.status} ${body.message ?? ''}`);
  const names = (await text(dir, ['remote'])).split('\n');
  await run(dir, [...(names.includes('origin') ? ['remote', 'set-url'] : ['remote', 'add']), 'origin', body.clone_url]);
  return { url: body.html_url };
}

module.exports = {
  FriendlyError, cleanName, cloudName, stamp, autoMessage, run,
  inspectFolder, initRepo, recover, getState, getChanges, getIdentity, commit, discard, undoCommit,
  switchBranch, travel, returnToLatest, restoreVersion,
  createBranch, renameBranch, deleteBranch, undeleteBranch,
  previewMerge, merge, abortMerge, finishMerge, getConflict, resolveConflict,
  getLog, getCommit, getDiff, readOldFile, addTag, deleteTag, undeleteTag, getIgnored, ignore, unignore,
  ensureNotInUse, connectRemote, disconnectRemote, clone, sync, getCloudBranch, createOnGitHub,
  // 只給 full.js（完整 Git 模式）和 search.js 使用
  internals: {
    SHA, PATCH, FORGET, text, test, splitZ, explain, needSha, inside, gitDir, readMemo, writeMemo, headSha, previewLimit, currentBranch, readStatus, getBranches, listStashes, getTracking,
    findOp, noteConflicts, conflictPath, ensureNoOp, ensureClean, ensureNoClobber, ensureNotCovering, blockerOf, ensureUnlocked, assertBranch, identityEnv, isPushed, checkUrl,
    moveToTrash, removeEmptyDirs, indexChanges, keepEdits, backOut, returnTo, splitPatch, startMerge, tagToDrop, noteGone, dropTags, tagIds, fetchFrom, matchTags, pushedTags,
  },
};
