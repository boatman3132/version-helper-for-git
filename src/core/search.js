'use strict';
/**
 * 在歷史紀錄裡搜尋：標籤、說明、檔名、誰儲存的、哪一天，以及每個版本改過的內容。
 *
 * 只讀取，不會改動任何東西。要讀的內容可能很多，所以整個在另一條執行緒進行，邊找邊把結果傳回畫面。
 * 每個版本改了哪些內容，算過一次就先留著，換個字再找時很快就有結果。
 */
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const Lang = require('./lang');
const git = require('./git');
const { readText, createReader } = require('./office');
const { fold, parse, onDate, marks } = require('./words');
const { run } = git;
const { text, headSha, previewLimit } = git.internals;

const MAX_COMMITS = 50000;
const [MAX_NAMED, MAX_INSIDE, MAX_WHY] = [300, 200, 3]; // 最多列出幾個版本，每個版本最多列出幾個檔案
const TEXT_LIMIT = 3e6; // 和畫面上看得到內容的大小相同（見 getDiff）
const [KEEP_PIECES, KEEP_CHANGES] = [8e6, 40e6]; // 留在記憶體裡的字數
const SNIPPET = 90;
const REST = 300e3; // 這麼久沒有搜尋，就把記憶體還給電腦
const [OFFICE, PDF] = [/^\.(do[ct]|xl[st])[xm]?$/i, /\.pdf$/i];
/** 這些檔案看不到文字內容，只用檔名找 */
const NO_TEXT = /\.(png|jpe?g|gif|webp|bmp|svg|ico|heic|tiff?|psd|ai|pp[ts][xm]?|zip|rar|7z|t?gz|tar|dmg|iso|exe|dll|so|dylib|bin|mp[34]|m4[av]|mov|avi|mkv|wav|flac|[ot]tf|woff2?|key|pages|numbers|sqlite|db)$/i;
const QUIET = { env: { GIT_NO_LAZY_FETCH: '1' } }; // 只看這台電腦上有的，不連線

/** 記住最近用過的東西，總字數超過 max 時，從最舊的開始忘記 */
function createCache(max) {
  const all = new Map();
  let size = 0;
  return {
    has: (k) => all.has(k),
    get(k) { const v = all.get(k); if (v) { all.delete(k); all.set(k, v); } return v?.value; },
    set(k, value, n) {
      size += n - (all.get(k)?.n ?? 0);
      all.delete(k);
      all.set(k, { value, n });
      for (const [old, v] of all) { if (size <= max || old === k) break; all.delete(old); size -= v.n; }
    },
  };
}

/* ───────────── 版本之間改了哪些內容 ───────────── */

const shown = (u) => (typeof u === 'string' ? u : u.text ?? u.cells.filter(Boolean).join(' ｜ '));
const idOf = (u) => (typeof u === 'string' ? u : u.id ?? `${u.key}\u0002${u.cells.join('\u0001')}`);

/** 檔案內容切成一段一段：一行文字、Word 的一段、Excel 的一列。看不到內容的檔案是空的 */
function piecesOf(file, data) {
  const office = OFFICE.test(path.extname(file)) && readText(file, data);
  if (office) return office;
  if (data.length > TEXT_LIMIT || data.subarray(0, 8000).includes(0)) return [];
  for (const enc of ['utf-8', 'big5']) try { return new TextDecoder(enc, { fatal: true }).decode(data).split('\n').map((l) => l.trim()).filter(Boolean); } catch { /* 換下一種編碼 */ }
  return [];
}

/**
 * 前後不一樣的地方：t 是 + 新的或 - 舊的，hay 是搜尋用的文字。只是換了位置的不算。
 * olds：上一個版本的內容；合併的版本有好幾個，要和每一個都不一樣，才是合併時改的。
 */
function changesOf(olds, now) {
  const sides = olds.map((old) => {
    const left = new Map();
    for (const u of old) left.set(idOf(u), (left.get(idOf(u)) ?? 0) + 1);
    const used = (u) => { const n = left.get(idOf(u)); if (n) left.set(idOf(u), n - 1); return !!n; };
    return { same: now.map(used), gone: old.filter(used) };
  });
  const lost = sides.slice(1).map((s) => new Set(s.gone.map(idOf)));
  const minus = sides[0].gone.filter((u) => lost.every((ids) => ids.has(idOf(u))));
  const plus = now.filter((_, i) => sides.every((s) => !s.same[i]));
  // 表格的一列只有公式算出來的結果變了：只看變了的那幾格
  const [rows, only] = [new Map(), new Map()];
  for (const u of minus) if (u.key) rows.set(u.key, [...(rows.get(u.key) ?? []), u]);
  for (const u of plus) {
    const was = u.key && rows.get(u.key)?.shift();
    if (was) { only.set(was, was.cells.filter((c) => !u.cells.includes(c))); only.set(u, u.cells.filter((c) => !was.cells.includes(c))); }
  }
  const own = (s) => Buffer.from(s).toString(); // 切出來的文字會牽著整份檔案留在記憶體裡，所以另外抄一份
  const out = (t) => (u) => { const s = own(shown(u)); return { t, text: s, hay: own(fold(only.has(u) ? only.get(u).join('\n') : s)) }; };
  return [...minus.map(out('-')), ...plus.map(out('+'))];
}

/* ───────────── 搜尋 ───────────── */

function createSearch(dir) {
  let known = null; // 分支和標籤的狀態，沒有變就不用重讀
  let commits = []; // 最新的在前面
  const files = new Map(); // 版本 → 改過的檔案
  const sizes = new Map(); // 內容的代碼 → 大小，沒有就是讀不到
  const names = new Map(); // 檔名 → 搜尋用的文字
  const [pieces, changes] = [createCache(KEEP_PIECES), createCache(KEEP_CHANGES)];
  const [pdf, reading, heavy] = [createReader(), new Map(), new Set()]; // 讀 PDF 的執行緒；正在讀的；讀太久的檔案，其他版本也不用讀了
  const nameOf = (file) => names.get(file) ?? names.set(file, fold(file)).get(file);

  /** 有哪些版本和標籤 */
  async function refresh(signal) {
    const opts = { ...QUIET, signal };
    const [refs, head] = await Promise.all([text(dir, ['for-each-ref', '--format=%(objectname) %(refname)', 'refs/heads', 'refs/tags', 'refs/remotes'], opts), headSha(dir)]);
    if (known === `${head}\n${refs}`) return;
    const out = !head && !refs ? '' : await text(dir, ['log', '-z', '--date-order', `--max-count=${MAX_COMMITS}`, '--no-patch', '--format=%H%x1f%an%x1f%ct%x1f%s%x1f%b', '--branches', '--tags', '--remotes', ...(head ? ['HEAD'] : []), '--'], opts);
    const tags = new Map();
    for (const line of (await text(dir, ['for-each-ref', '--sort=-creatordate', '--format=%(refname:strip=2)%00%(objectname)%00%(*objectname)%00%(contents:subject)', 'refs/tags'], opts)).split('\n').filter(Boolean)) {
      const [name, id, peeled, note] = line.split('\0');
      const sha = peeled || id;
      tags.set(sha, [...(tags.get(sha) ?? []), { name, hay: fold(`${name}\n${name.replaceAll('-', '')}\n${peeled ? note : ''}`) }]);
    }
    commits = out.split('\0').filter(Boolean).map((r) => {
      const [sha, author, time, subject, ...body] = r.split('\x1f');
      return { sha, author, time: Number(time), subject, body: body.join('\x1f').trim(), who: fold(author), title: fold(subject), more: fold(body.join('\x1f')), tags: tags.get(sha) ?? [] };
    });
    known = `${head}\n${refs}`;
  }

  /** 這些版本各改了哪些檔案。合併的版本只算合併時另外改過的 */
  async function listFiles(shas, signal) {
    const parts = (await text(dir, ['diff-tree', '--stdin', '-r', '-c', '-z', '--raw', '--no-renames', '--root', '--no-abbrev', '--always'], { ...QUIET, signal, input: `${shas.join('\n')}\n` })).split('\0');
    let list = [];
    for (let i = 0; i < parts.length; i++) {
      if (parts[i][0] !== ':') { if (parts[i]) files.set(parts[i], (list = [])); continue; }
      const p = parts[i].replace(/^:+/, '').split(' ');
      const n = (p.length - 1) / 2; // 前面一半是檔案類型，後面一半是內容的代碼，最後一個是這個版本
      const ids = p.slice(n, 2 * n).map((id, k) => (p[k].startsWith('100') && /[1-9a-f]/.test(id) ? id : null));
      list.push({ path: parts[++i], kind: /^A+$/.test(p.at(-1)) ? 'new' : /^D+$/.test(p.at(-1)) ? 'deleted' : 'modified', was: ids.slice(0, -1), now: ids.at(-1) });
    }
    // 只改了檔名、內容沒有動的，不用再看內容
    for (const sha of shas) {
      const l = files.get(sha) ?? [];
      const added = new Set(l.filter((f) => f.kind === 'new').map((f) => f.now));
      const gone = new Set(l.filter((f) => f.kind === 'deleted').map((f) => f.was[0]));
      for (const f of l) f.same = f.kind === 'new' ? gone.has(f.now) : f.kind === 'deleted' && added.has(f.was[0]);
    }
  }

  const typeOf = (f) => (OFFICE.test(path.extname(f.path)) || PDF.test(f.path) ? path.extname(f.path).toLowerCase() : '');
  const keyOf = (f) => `${typeOf(f)}:${f.was.join()}>${f.now}`;
  const readable = (f) => !f.same && !NO_TEXT.test(f.path) && (f.now || f.was.some(Boolean));

  /** 讀出這些檔案，切成一段一段。list：代碼 → 檔名。PDF 要前後兩份一起看，所以先不切。回傳原本的內容 */
  async function load(list, signal) {
    const data = new Map();
    if (!list.size) return data;
    const { stdout: buf } = await run(dir, ['cat-file', '--batch'], { ...QUIET, signal, binary: true, input: `${[...new Set([...list.values()].map((x) => x.oid))].join('\n')}\n` });
    for (let at = 0; at < buf.length;) {
      const end = buf.indexOf(10, at);
      if (end < 0) break;
      const [oid, type, size] = buf.toString('latin1', at, end).split(' ');
      at = end + 1;
      if (size) { if (type === 'blob') data.set(oid, buf.subarray(at, at + Number(size))); at += Number(size) + 1; }
    }
    for (const [key, { oid, file }] of list) {
      if (PDF.test(file)) continue;
      const p = data.has(oid) ? piecesOf(file, data.get(oid)) : [];
      pieces.set(key, p, p.reduce((n, u) => n + shown(u).length + 20, 0));
      if (OFFICE.test(path.extname(file))) { await new Promise(setImmediate); signal?.throwIfAborted(); } // 讀 Word、Excel 比較久，中間要能停下來
    }
    return data;
  }

  /** PDF 改了哪些段落。data：代碼 → 檔案的內容 */
  async function readPdf(f, data) {
    const own = (id) => data.has(id) && new Uint8Array(data.get(id)); // 只傳這一份，不然整批都會抄過去
    const pairs = [];
    for (const id of f.was) {
      const pair = !heavy.has(f.path) && await pdf.ask('pdfTexts', own(id), own(f.now));
      if (Array.isArray(pair)) pairs.push(pair); else if (pair) heavy.add(f.path);
    }
    return pairs.length ? changesOf(pairs.map(([old]) => old), pairs[0][1]) : [];
  }

  /** 依序看完每個檔案改過的內容，看完一個就呼叫 each */
  async function readChanges(jobs, each, signal) {
    let batch = 12; // 剛開始一次讀少一點，才能快點看到結果
    for (let i = 0; i < jobs.length;) {
      const unknown = new Set();
      for (const { f } of jobs.slice(i, i + 2000)) if (!changes.has(keyOf(f))) for (const id of [...f.was, f.now]) if (id && !sizes.has(id)) unknown.add(id);
      if (unknown.size) for (const l of (await text(dir, ['cat-file', '--batch-check=%(objectname) %(objectsize)'], { ...QUIET, signal, input: `${[...unknown].join('\n')}\n` })).split('\n')) { const [id, n] = l.split(' '); sizes.set(id, Number(n)); }
      const stop = Math.min(jobs.length, i + 2000);
      while (i < stop) {
        const [group, list] = [[], new Map()];
        for (let bytes = 0; i < stop && list.size < batch && bytes < 12e6; i++) {
          const { f } = jobs[i];
          group.push(jobs[i]);
          if (!changes.has(keyOf(f)) && !reading.has(keyOf(f)) && !heavy.has(f.path)) for (const id of [...f.was, f.now]) {
            const key = `${typeOf(f)}:${id}`;
            if (!id || pieces.has(key) || list.has(key) || !(sizes.get(id) <= (typeOf(f) ? previewLimit(f.path) : TEXT_LIMIT))) continue;
            list.set(key, { oid: id, file: f.path });
            bytes += sizes.get(id);
          }
        }
        const mine = new Map(); // 這一批要用的先拿好，才不會讀到一半又被忘記
        for (const { f } of group) for (const id of [...f.was, f.now]) { const key = `${typeOf(f)}:${id}`; if (id && pieces.has(key)) mine.set(key, pieces.get(key)); }
        const data = await load(list, signal);
        for (const key of list.keys()) mine.set(key, pieces.get(key) ?? []);
        for (const job of group) {
          const { f } = job;
          const of = (id) => (id && mine.get(`${typeOf(f)}:${id}`)) || [];
          const key = keyOf(f);
          let list = changes.get(key);
          if (!list) {
            if (PDF.test(f.path)) { // 前一次搜尋可能正在讀同一份，等它讀完就好
              if (!reading.has(key)) reading.set(key, readPdf(f, data).finally(() => reading.delete(key)));
              list = await reading.get(key);
            } else list = changesOf(f.was.map(of), of(f.now));
            changes.set(key, list, list.reduce((n, u) => n + u.text.length * 2 + 60, 0));
            signal?.throwIfAborted();
          }
          if (each(job, list) === false) return;
        }
        batch = Math.min(400, batch * 2);
        await new Promise(setImmediate);
        signal?.throwIfAborted();
      }
    }
  }

  /**
   * tell 會呼叫很多次：named 是標籤、說明、檔名這些地方符合的版本，inside 是改過的內容符合的版本，
   * percent 是內容看了多少，more 代表符合的太多，只列出最近的。最後一次會有 done。
   */
  async function find(input, { signal, tell, now }) {
    const words = parse(input, now);
    if (!words.length) return tell({ done: true });
    await refresh(signal);

    /** 要顯示的內容。why：在哪些檔案裡找到的 */
    const hit = (c, why, extra) => ({
      sha: c.sha, time: c.time, subject: marks(c.subject, words), author: marks(c.author, words), dated: words.some((w) => onDate(w, c.time)), code: words.some((w) => w.sha && c.sha.startsWith(w.sha)),
      tags: c.tags.map((t) => ({ name: t.name, on: words.some((w) => w.re.test(t.hay)) })), why, extra,
    });
    const open = []; // 還要看內容才知道的版本
    let [count, more] = [0, false];
    for (let i = 0; i < commits.length && !more; i += 1000) {
      const part = commits.slice(i, i + 1000);
      const missing = part.filter((c) => !files.has(c.sha)).map((c) => c.sha);
      if (missing.length) await listFiles(missing, signal);
      const named = [];
      for (const c of part) {
        const list = files.get(c.sha) ?? [];
        const left = words.filter((w) => !(w.re.test(c.title) || w.re.test(c.more) || w.re.test(c.who) || onDate(w, c.time) || (w.sha && c.sha.startsWith(w.sha)) || c.tags.some((t) => w.re.test(t.hay)) || list.some((f) => w.re.test(nameOf(f.path)))));
        if (left.length) { open.push({ c, left }); continue; }
        if ((more = count++ >= MAX_NAMED)) break;
        const found = list.filter((f) => words.some((w) => w.re.test(nameOf(f.path))));
        const label = (file) => { const base = path.basename(file); return marks(words.some((w) => w.re.test(nameOf(base))) ? base : file, words); }; // 是資料夾的名稱符合時，才列出完整的位置
        const body = words.some((w) => w.re.test(c.more) && !w.re.test(c.title)) ? [{ text: marks(c.body.replace(/\s+/g, ' '), words, SNIPPET) }] : [];
        named.push(hit(c, [...body, ...found.slice(0, MAX_WHY).map((f) => ({ path: f.path, kind: f.kind, name: label(f.path) }))], Math.max(0, found.length - MAX_WHY)));
      }
      tell({ named });
      signal?.throwIfAborted();
    }

    const jobs = more ? [] : open.flatMap((o) => {
      const list = (files.get(o.c.sha) ?? []).filter(readable);
      Object.assign(o, { todo: list.length, missing: new Set(o.left), why: [], extra: 0 });
      return list.map((f) => ({ o, f }));
    });
    let [inside, total, read, last] = [[], 0, 0, Date.now()];
    const report = () => { tell({ inside, percent: Math.floor((100 * read) / jobs.length) }); inside = []; last = Date.now(); };
    await readChanges(jobs, ({ o, f }, list) => {
      read++;
      const found = list.filter((u) => o.left.some((w) => w.re.test(u.hay)));
      if (found.length) {
        const score = (u) => o.left.filter((w) => w.re.test(u.hay)).length * 2 + (u.t === '+');
        const best = found.reduce((a, b) => (score(b) > score(a) ? b : a));
        for (const w of o.missing) if (found.some((u) => w.re.test(u.hay))) o.missing.delete(w);
        if (o.why.length < MAX_WHY) o.why.push({ path: f.path, name: marks(path.basename(f.path), words), t: new Set(found.map((u) => u.t)).size > 1 ? '~' : best.t, text: marks(best.text, o.left, SNIPPET) }); else o.extra++;
      }
      if (!--o.todo && !o.missing.size) { more = ++total > MAX_INSIDE; if (!more) inside.push(hit(o.c, o.why, o.extra)); }
      if (Date.now() - last > 150) report();
      return !more;
    }, signal);
    if (!reading.size) pdf.stop();
    tell({ inside, percent: 100, done: true, more });
  }
  return { find };
}

/* ───────────── 對外 ───────────── */

/** 搜尋的結果會分成很多次交給 notify，id 和 find 收到的相同 */
function createFinder(notify) {
  let [worker, folder, id, timer] = [null, null, 0, null];
  const stop = () => { clearTimeout(timer); worker?.terminate(); worker = null; };
  const rest = () => { clearTimeout(timer); timer = setTimeout(stop, REST); timer.unref?.(); };
  function start() {
    const mine = new Worker(__filename, { workerData: { search: folder, lang: [Lang.code, Lang.words] }, resourceLimits: { maxOldGenerationSizeMb: 2048 } });
    mine.on('message', (m) => { rest(); if (mine === worker && m.id === id) notify(m); });
    mine.on('error', () => { if (mine === worker) { worker = null; notify({ id, done: true, failed: true }); } }); // 內容太多，記憶體不夠
    return mine;
  }
  return {
    stop,
    find(dir, q) {
      if (dir !== folder) stop();
      [folder, id] = [dir, q.id];
      worker ??= start();
      worker.postMessage(q);
      rest();
    },
  };
}
if (!isMainThread && workerData?.search) {
  Lang.use(...workerData.lang);
  const search = createSearch(workerData.search);
  let job = null;
  parentPort.on('message', ({ id, text: input }) => {
    job?.abort(); // 又輸入了新的字，前一次就不用找了
    const { signal } = (job = new AbortController());
    const tell = (part) => { if (!signal.aborted) parentPort.postMessage({ id, ...part }); };
    if (input) search.find(input, { signal, tell }).catch(() => tell({ done: true, failed: true }));
  });
}

module.exports = { createFinder, internals: { createSearch, changesOf, piecesOf } };
