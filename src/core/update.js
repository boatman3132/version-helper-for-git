'use strict';
/**
 * 更新到新版本：查 GitHub 上最新的版本 → 下載 → 核對 → 換上新版。
 * 只讀取版本資訊和下載檔案，不會送出使用者的任何資料。Mac 和 Windows 不同的安裝方式在 platform.js。
 *
 * dir（設定資料夾裡的 update）會放：下載的檔案（還沒下載完的結尾是 .part，下次可以接著下載）、
 * new（Mac 解開後的新版）、old（Mac 換下來的舊版，等新版成功打開後才刪除）。
 */
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const Lang = require('./lang');
const { FriendlyError } = require('./git');
const platform = require('./platform');

const { T } = Lang;

const REPO = 'boatman3132/version-helper-for-git';
const SOURCE = `https://api.github.com/repos/${REPO}/releases/latest`;
const FILES = `https://github.com/${REPO}/releases/download/`;
const PAGE = encodeURI(`https://github.com/${REPO}#下載`);
const NAME = { 'User-Agent': 'VersionHelper' }; // App 的名稱有中文，直接用的話，有些公司的網路會擋下來
const HOUR = 3600e3;
const LATER = 7 * 24 * HOUR; // 選「先不要」之後，隔多久才會再主動問一次
const STALL = 60e3; // 這麼久都沒有收到資料，就當作斷線
const ROOM = 5; // 下載、解開、換上新版時，總共需要檔案大小的幾倍空間

/** 版本 a 是不是比 b 新 */
function isNewer(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  const i = [0, 1, 2].find((k) => x[k] !== y[k]);
  return i !== undefined && x[i] > y[i];
}

/** 發布說明的標題。先找使用者的語言；沒有的話，看得懂中文的人看中文，其他人看英文 */
const NEWS = ['這個版本改了什麼', 'What’s new in this version'];
/** 發布說明裡「這個版本改了什麼」的那一段，轉成純文字。t：# 小標題、- 項目、空白是一般文字 */
function readNotes(body) {
  const lines = String(body ?? '').split(/\r?\n/);
  const same = (s) => s.replaceAll('’', "'").trim().toLowerCase();
  const titles = [T`這個版本改了什麼`, ...(Lang.code.startsWith('zh') ? NEWS : [...NEWS].reverse())].map(same);
  const from = titles.map((title) => lines.findIndex((l) => /^##[^#]/.test(l) && same(l.slice(2)) === title) + 1).find(Boolean);
  if (!from) return [];
  const to = lines.findIndex((l, i) => i >= from && /^##?\s/.test(l));
  const plain = (s) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').trim();
  return lines.slice(from, to < 0 ? undefined : to).map((l) => l.trim()).filter(Boolean).slice(0, 40)
    .map((l) => (/^[-*]\s/.test(l) ? { t: '-', text: plain(l.slice(2)) } : { t: /^\*\*.+\*\*$/.test(l) ? '#' : ' ', text: plain(l) }));
}

/** 從 GitHub 的回答找出新版本。已經是最新的，或還沒有這個平台的檔案時，是 null */
function readRelease(release, current, { on = process.platform, files = FILES } = {}) {
  const version = /^v(\d+\.\d+\.\d+)$/.exec(release?.tag_name)?.[1];
  if (!version || release.draft || release.prerelease || !isNewer(version, current)) return null;
  const a = release.assets?.find((x) => x.name === platform.updateFile(version, on) && x.state === 'uploaded');
  const sha256 = /^sha256:([0-9a-f]{64})$/.exec(a?.digest)?.[1];
  if (!sha256 || !(a.size > 0) || !String(a.browser_download_url).startsWith(files)) return null;
  return { version, file: a.name, size: a.size, sha256, url: a.browser_download_url, body: release.body };
}

/** 檔案和 GitHub 上的完全一樣 */
async function isIntact(file, { size, sha256 }) {
  if ((await fsp.stat(file).catch(() => null))?.size !== size) return false;
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(file, { highWaterMark: 1 << 20 })) hash.update(chunk);
  return hash.digest('hex') === sha256;
}

const offline = () => new FriendlyError(T`下載到一半就斷線了。請檢查網路，再試一次，會從剛才的地方接著下載。`, 'OFFLINE');

/** 下載並核對。中斷後再試一次，會接著下載 */
async function download(info, dir, { fetch, signal, onProgress = () => {}, stall = STALL }) {
  const file = path.join(dir, info.file);
  const part = `${file}.part`;
  await fsp.mkdir(dir, { recursive: true });
  if (await isIntact(file, info)) return file;
  let have = (await fsp.stat(part).catch(() => null))?.size ?? 0;
  if (have > info.size) have = 0;
  const { bavail, bsize } = await fsp.statfs(dir);
  if (bavail * bsize < info.size * ROOM - have) throw new FriendlyError(T`電腦的空間不夠。請先清出大約 ${Math.ceil((info.size * ROOM) / 1e9)} GB，再試一次。`, 'DISK');
  if (have < info.size) {
    const quiet = new AbortController();
    const either = AbortSignal.any([signal, quiet.signal].filter(Boolean));
    let timer;
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => quiet.abort(), stall); };
    const stopped = new Promise((_, reject) => { either.addEventListener('abort', () => reject(offline()), { once: true }); });
    stopped.catch(() => {});
    let [out, reader] = [];
    alive();
    try {
      const res = await Promise.race([fetch(info.url, { signal: either, headers: { ...NAME, ...(have && { Range: `bytes=${have}-` }) }, credentials: 'omit' }), stopped]);
      if (!res.ok) throw offline();
      if (res.status !== 206) have = 0; // 對方不支援接著下載，就從頭開始
      out = await fsp.open(part, have ? 'a' : 'w');
      reader = res.body.getReader();
      for (;;) {
        const { done, value } = await Promise.race([reader.read(), stopped]);
        if (done) break;
        alive();
        await out.write(value);
        have += value.length;
        if (have > info.size) break;
        onProgress(have);
      }
    } catch (e) {
      throw ['open', 'write'].includes(e.syscall) ? e : offline(); // 檔案寫不進去和斷線要分開說明
    } finally { clearTimeout(timer); reader?.cancel().catch(() => {}); await out?.close(); }
    if (have < info.size) throw offline();
  }
  if (!(await isIntact(part, info))) {
    await fsp.rm(part, { force: true });
    throw new FriendlyError(T`下載的檔案和 GitHub 上的不一樣，為了安全沒有安裝。請再試一次。`, 'BAD_FILE');
  }
  await fsp.rename(part, file);
  return file;
}

/**
 * 更新的整個流程。狀態改變時用 notify 通知畫面：
 *   status：none 沒有新版本（或還沒查）、found 有新版本、downloading 下載中、ready 準備好了、failed 沒有完成
 *   ask：打開 App 時要主動詢問；blocked：不能自動更新的原因（moved、permission、failed），只能請使用者自己下載
 *
 * current 目前的版本；app 目前 App 的位置；dir 放更新檔的地方；fetch、source 從哪裡查；settings、save 使用者的設定；args 重新打開時的參數
 * real：從程式碼執行時是 false，流程一樣，但不會真的換掉 App
 */
function createUpdater({ current, app, dir, fetch, source = () => SOURCE, settings, save, notify = () => {}, real = true, args = [] }) {
  let state = { status: 'none' };
  let info = null; // 找到的新版本
  let stop = null;
  let job = null; // 正在進行的下載
  let checking = null;
  let checked = 0;
  const prefer = () => (['auto', 'off'].includes(settings().updates) ? settings().updates : 'ask');
  /** 更新用的紀錄：ready 準備好的版本、tried 試過的版本、later 先不要、back 重新打開後要回到哪裡 */
  const record = () => settings().update ?? {};
  const note = (patch) => save({ update: { ...record(), ...patch } });
  const view = () => ({ ...state, ...(info && state.version && { notes: readNotes(info.body) }), current, prefer: prefer() });
  const set = (next) => { state = next; notify(view()); };
  const found = (more) => ({ version: info.version, size: info.size, ...more });
  const offer = (ask = false) => set(info ? found({ status: 'found', ask, blocked: record().tried === info.version ? 'failed' : real ? platform.cannotUpdate(app, path.dirname(dir)) : null }) : { status: 'none' });

  async function look() {
    let res;
    const from = source();
    try { res = await fetch(from, { signal: AbortSignal.timeout(15e3), headers: { ...NAME, Accept: 'application/vnd.github+json' }, credentials: 'omit', cache: 'no-store' }); }
    catch { throw new FriendlyError(T`連不上 GitHub，沒辦法檢查有沒有新版本。請檢查網路，再試一次。`, 'OFFLINE'); }
    const release = res.ok ? await res.json().catch(() => null) : null;
    if (!release?.tag_name && res.status !== 404) throw new FriendlyError(T`GitHub 現在沒有回應，請過一陣子再試一次。`, 'BUSY');
    checked = Date.now();
    if (['downloading', 'ready'].includes(state.status)) return;
    info = readRelease(release, current, { files: from === SOURCE ? FILES : new URL('/', from).href });
    offer(state.ask && state.version === info?.version);
  }
  const check = async () => { await (checking ??= look().finally(() => { checking = null; })); return view(); };

  /** 下載並準備好。quiet：自動更新，不用打擾使用者 */
  async function get(quiet) {
    const mine = info;
    stop = new AbortController();
    const { signal } = stop;
    let percent = 0;
    const show = () => set(found({ status: 'downloading', percent }));
    show();
    try {
      const file = await download(mine, dir, { fetch, signal, onProgress: (n) => { const p = Math.floor((n / mine.size) * 100); if (p !== percent) { percent = p; show(); } } });
      if (real) await platform.prepareUpdate(file, dir, mine.version);
      if (signal.aborted) return offer();
      note({ ready: { version: mine.version, file: mine.file, size: mine.size, sha256: mine.sha256 } });
      set(found({ status: 'ready', ask: !quiet }));
    } catch (e) {
      if (signal.aborted || quiet) return offer(); // 自動更新沒有下載完的話，下次檢查時再繼續
      const message = e instanceof FriendlyError ? e.message : e.code === 'OLD_SYSTEM' ? T`新版本需要 ${e.message} 以上，這台電腦的系統比較舊，沒辦法更新。現在的版本可以繼續使用。` : T`新版本沒有準備好（${e.code ?? e.message}）。請再試一次。`;
      set(found({ status: 'failed', message }));
    }
  }
  function begin(quiet) {
    if (info && !['downloading', 'ready'].includes(state.status)) job = get(quiet);
  }

  /** 換上準備好的新版。成功之後要接著關閉 App，新版會自己打開 */
  async function install(back) {
    const { ready } = record();
    note({ ready: undefined, tried: real ? ready?.version : undefined, back }); // 先記下已經試過這個版本：萬一沒有換成功，下次打開才不會一直重試
    try {
      if (!ready || !(await isIntact(path.join(dir, ready.file), ready))) throw new FriendlyError(T`準備好的新版本不見了，請再下載一次。`, 'BAD_FILE');
      if (real) await platform.installUpdate(path.join(dir, ready.file), dir, { app, args });
    } catch (e) {
      note({ back: undefined, ...(e.code === 'BAD_FILE' && { tried: undefined }) });
      offer();
      throw e instanceof FriendlyError ? e : new FriendlyError(T`這台電腦沒有讓 App 自動更新。請到下載頁下載新版，安裝一次就好。`, 'BLOCKED', String(e.message));
    }
  }

  return {
    state: view, check, install,
    /** 使用者按了「更新」，開始下載。always：以後都自動更新 */
    accept(always) { if (always) save({ updates: 'auto' }); begin(false); },
    cancel() { stop?.abort(); },
    /** 先不要：過一陣子才會再主動問 */
    later() { note({ later: { version: state.version, until: Date.now() + LATER } }); set({ ...state, ask: false }); },
    /** 已經問過了，重新整理畫面時不用再問 */
    asked() { state.ask = false; },
    async setPrefer(value) {
      if (!['ask', 'auto', 'off'].includes(value)) throw new FriendlyError(T`請選擇有新版本時要怎麼做。`, 'BAD_CHOICE');
      save({ updates: value });
      if (value === 'off') {
        info = null;
        stop?.abort();
        await job;
        note({ ready: undefined });
        await platform.remove(dir).catch(() => {});
        set({ status: 'none' });
      } else if (value === 'auto' && state.status === 'found' && !state.blocked) begin(true);
    },
    /** opening：剛打開視窗；不是的話，就是開著的時候每天查一次，不會主動詢問。沒有網路時不用打擾使用者 */
    async watch(opening) {
      if (prefer() === 'off' || Date.now() - checked < (opening ? 1 : 24) * HOUR) return;
      await check().catch(() => {});
      if (state.status !== 'found') return;
      if (prefer() === 'auto' && !state.blocked) return begin(true);
      const { later } = record();
      if (opening && !(later?.version === state.version && Date.now() < later.until)) set({ ...state, ask: true });
    },
    /** 上次已經準備好新版的話，打開 App 時就先換上。true 代表換好了，要關閉 App */
    async apply(back) {
      const { ready } = record();
      if (!ready || !isNewer(ready.version, current)) return false;
      try { await install(back); return true; } catch { return false; } // 沒有換成功就照常打開，之後會請使用者自己下載
    },
    /** App 啟動時整理：updated 是剛更新到的版本，back 是更新前的位置 */
    async settle() {
      const { version: last, update } = settings();
      if (last !== current) save({ version: current });
      if (update) save({ update: { later: update.later, tried: update.tried && isNewer(update.tried, current) ? update.tried : undefined } });
      // 刪掉換下來的舊版和用不到的檔案；還沒下載完的新版留著，之後可以接著下載
      for (const name of await fsp.readdir(dir).catch(() => [])) {
        const v = /^VersionHelper-(\d+\.\d+\.\d+)-/.exec(name)?.[1];
        if (!v || !isNewer(v, current)) platform.remove(path.join(dir, name), { maxRetries: 5, retryDelay: 500 }).catch(() => {});
      }
      return { updated: last && isNewer(current, last) ? current : null, back: update?.back };
    },
  };
}

module.exports = { createUpdater, isNewer, readRelease, readNotes, download, isIntact, SOURCE, PAGE };
