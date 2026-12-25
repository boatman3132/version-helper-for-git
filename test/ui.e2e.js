'use strict';
/**
 * 以滑鼠操作真正的 App。每組情境各自獨立、同時執行。截圖放在 SHOTS 指定的資料夾。
 * 電腦比較慢時（例如 GitHub 的自動測試），用 JOBS 限制同時執行幾組，用 SLOW 把等待的時間放寬成幾倍。
 */
const { USERPROFILE } = process.env; // helpers 會換掉它；Windows 靠它找「下載」這些資料夾，所以啟動 App 時要用原本的
const { _electron } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { git, lf, home: HOME } = require('./helpers'); // 不讀取這台電腦的個人 Git 設定
const core = require('../src/core/full');
const { docx, table, xlsx } = require('./office-files');
const { pdf, layout } = require('./pdf-files');
const { serve } = require('./fake-release');
const Lang = require('../src/core/lang');
const { trashName } = require('../src/core/platform');
const SHOTS = process.env.SHOTS;
const APP = process.env.APP; // 指定時測試打包好的 App
const WIN = process.platform === 'win32';
const live = {};
const ended = new Set();
const ONLY = process.argv[2];
const me = { name: '小華', email: 'h@example.invalid' };

const SLOW = Number(process.env.SLOW) || 1;
const LIMIT = 60 * SLOW; // 每組情境最多幾秒
/** settings：App 啟動前就存好的設定，例如 { mode: 'full' }，null 代表剛裝好、什麼設定都沒有；update：假的下載頁；again：接著上一次，用同一份設定重新打開 */
async function start(name, settings, { update = 'http://127.0.0.1:9/latest', again } = {}) {
  const root = again ?? fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'gsui-'))); // native：Windows 的 RUNNER~1 這種短名稱要換成完整的
  const home = path.join(root, 'home'); fs.mkdirSync(home, { recursive: true }); if (process.env.LIKE_WINDOWS) fs.copyFileSync(path.join(HOME, '.gitconfig'), path.join(home, '.gitconfig'));
  if (!again && settings !== null) { fs.mkdirSync(path.join(root, 'data')); fs.writeFileSync(path.join(root, 'data/settings.json'), JSON.stringify({ lang: 'zh-TW', ...(settings && { identity: me, ...settings }) })); }
  const env = { ...process.env, HOME: home, GIT_SIMPLE_UPDATE: update }; delete env.ELECTRON_RUN_AS_NODE; // 不連到真正的下載頁
  if (WIN) Object.assign(env, { USERPROFILE, LOCALAPPDATA: path.join(root, 'local') }); // Windows 的更新檔放在這裡，每組情境要分開
  const args = [`--user-data-dir=${path.join(root, 'data')}`];
  const app = await _electron.launch(APP ? { executablePath: APP, args, env } : { args: ['.', ...args], cwd: path.join(__dirname, '..'), env });
  const w = await app.firstWindow(); w.setDefaultTimeout(4000 * SLOW); live[name] = w;
  const problems = [];
  w.on('pageerror', (e) => problems.push(String(e))); w.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  await app.evaluate(({ shell }, bin) => { shell.trashItem = async (p) => { const f = process.getBuiltinModule('node:fs'); f.mkdirSync(bin, { recursive: true }); f.renameSync(p, `${bin}/${Date.now()}`); }; shell.openPath = async () => ''; shell.showItemInFolder = () => {}; shell.openExternal = async (u) => { globalThis.opened = u; }; }, path.join(root, 'trash'));
  const t = {
    root, app, w, problems, dir: path.join(root, '旅遊 手冊'),
    folder: (p) => app.evaluate(({ dialog }, d) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [d] }); }, p),
    saveTo: (p) => app.evaluate(({ dialog }, d) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: d }); }, p),
    b: (label, scope = w) => scope.getByRole('button', { name: label }).first().click(),
    dlg: (label) => w.locator('dialog').getByRole('button', { name: label }).click(),
    see: (s) => w.getByText(s).first().waitFor(),
    write: (p, c) => { const f = path.join(t.dir, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, c); },
    read: (p) => lf(fs.readFileSync(path.join(t.dir, p))), has: (p) => fs.existsSync(path.join(t.dir, p)),
    page: (id) => w.locator(`#nav-${id}`).click(),
    reload: async (n) => { await w.evaluate(() => refresh()); if (n) await w.locator('.file').nth(n - 1).waitFor(); },
    shot: async (n) => { if (SHOTS) { await w.waitForTimeout(150); await w.screenshot({ path: path.join(SHOTS, `${name}-${n}.png`) }); } },
    save: async (msg) => { await t.page('save'); await t.reload(1); await w.fill('#message', msg); await w.click('#commit'); await w.getByText(/已儲存/).last().waitFor(); },
    open: async () => { await t.folder(t.dir); await w.locator('.drop').click(); },
    state: (o) => git.getState(t.dir, o),
    settings: () => JSON.parse(fs.readFileSync(path.join(root, 'data/settings.json'), 'utf8')),
    dlgSee: (s) => w.locator('dialog').getByText(s).first().waitFor(),
    menu: async (label, item) => { await w.getByRole('button', { name: label, exact: true }).first().click(); await w.getByRole('menuitem', { name: item }).click(); },
    undo: async (label = '復原') => { await w.locator('.toast').getByRole('button', { name: label }).click(); },
    titles: async (ref = 'HEAD') => (await git.run(t.dir, ['log', '--format=%s', ref])).stdout.trim().split('\n'),
    /** day：指定是哪一天儲存的，例如 2026-10-20 */
    commit: async (msg, files, day, who = me) => {
      for (const [k, v] of Object.entries(files)) t.write(k, v);
      if (!day) return (await git.commit(t.dir, { message: msg, identity: me })).sha;
      const at = `${day}T09:00:00`; await git.run(t.dir, ['add', '-A']); await git.run(t.dir, ['commit', '-q', '-m', msg], { env: { GIT_AUTHOR_NAME: who.name, GIT_AUTHOR_EMAIL: who.email, GIT_COMMITTER_NAME: who.name, GIT_COMMITTER_EMAIL: who.email, GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at } });
      return (await git.run(t.dir, ['rev-parse', 'HEAD'])).stdout.trim();
    },
    /** 在歷史紀錄裡搜尋，等到全部找完，回傳找到的版本 */
    find: async (q) => { await w.fill('#find', q); await w.waitForFunction((x) => ui.find === x && ui.findKey.includes(JSON.stringify(x)) && ui.found?.id === findId && ui.found.done, q); return w.locator('.found .commit-title').allTextContents(); },
    marked: () => w.evaluate(() => [...CSS.highlights.get('found') ?? []].map(String)),
    size: async (w2, h2) => { await app.evaluate(({ BrowserWindow }, s) => { const win = BrowserWindow.getAllWindows()[0]; win.setMinimumSize(900, 500); win.setContentSize(...s); }, [w2, h2]); await w.waitForFunction((x) => innerWidth === x, w2); },
    /** 縮到最小的視窗，確認沒有東西被擠出去（Windows 扣掉外框與選單後只剩 924×560） */
    small: async (n) => {
      await t.size(924, 560);
      const out = await w.evaluate(() => [...document.querySelectorAll('.shell *, dialog, dialog *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => `${e.tagName}.${e.className} ${e.textContent.slice(0, 30)}`));
      // 最下面一排按鈕和錯誤訊息要直接看得到，內容裡的按鈕捲動後看得到就好
      out.push(...await w.evaluate(() => [...document.querySelectorAll('dialog .btn, .field-error:not(:empty)')].filter((e) => { if (!e.closest('.dialog-foot')) e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return !e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).map((e) => `看不到「${e.textContent}」`)));
      const top = await w.evaluate(() => document.querySelector('.top')?.offsetHeight ?? 0);
      if (top > 66) out.push(`上方工具列換行了（${top}）`);
      if (SHOTS) await w.screenshot({ path: path.join(SHOTS, `${name}-小${n}.png`) });
      await t.size(1180, 780);
      assert.deepEqual(out, [], `${n}：超出視窗`);
    },
    log: (title) => w.locator('.commit', { hasText: title }).first(),
    end: async () => { ended.add(name); if (SHOTS) await w.screenshot({ path: path.join(SHOTS, `${name}-結束.png`) }); await app.close(); fs.rmSync(root, { recursive: true, force: true }); assert.deepEqual(problems, []); },
  };
  fs.mkdirSync(t.dir, { recursive: true });
  return t;
}

const plan = (fee, last) => docx(['班級旅遊企劃書', '一、地點：花蓮，三天兩夜。', '二、時間：10 月 3 日到 10 月 5 日。', `三、費用：每人 ${fee}。`, table([['組別', '負責人'], ['活動組', '小華'], ['攝影組', last]]), '四、注意事項：請自備雨具。']);
const cost = (price, more = []) => {
  const rows = [['住宿', price, 40], ['車票', 1600, 40], ['門票', 350, 40], ...more];
  const list = [['項目', '單價', '人數', '小計'], ...rows.map((r, i) => [...r, { f: `B${i + 2}*C${i + 2}`, v: r[1] * r[2], as: '#,##0' }])];
  return xlsx({ 費用: [...list, ['合計', null, null, { f: `SUM(D2:D${rows.length + 1})`, v: rows.reduce((n, r) => n + r[1] * r[2], 0), as: '#,##0' }]], 名單: [['座號', '姓名'], [1, '小華'], [2, more.length ? '小美' : '小明']] });
};
/** 在畫面裡執行：找出被切掉、擠到外面、還沒翻譯的字。測試用的檔名和說明都是英文，所以有中文就是漏了翻譯 */
function flaws(lang) {
  const out = new Set(); const say = (why, e, s = e.textContent) => out.add(`${why}：${e.tagName.toLowerCase()}.${e.className}「${s.trim().slice(0, 60)}」`);
  const cuts = (e) => { const s = getComputedStyle(e); return s.overflowX === 'hidden' || s.overflowX === 'clip'; };
  const scope = document.querySelector('dialog') ?? document.querySelector('#app');
  for (const e of scope.querySelectorAll('*')) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('svg, .code, .sheet-table, option')) continue;
    if (r.right > innerWidth + 1 || r.left < -1) say('超出視窗', e);
    if (e.placeholder) say('輸入框裡有提示文字', e, e.placeholder);
    if (cuts(e) && !e.closest('.commit-meta') && !e.textContent.startsWith('file:') && e.scrollWidth > e.clientWidth + 1) say('被切掉', e); // 時間軸上的作者名字和很長的網址，放不下時本來就會切掉
    if (e.matches('.btn') && e.scrollWidth > e.clientWidth + 1) say('字比按鈕寬', e);
    const box = e.parentElement.getBoundingClientRect(); if (e.matches('.btn, .chip, .kind, .link, .badge, .term, select, h1, h2, h3, p, label') && (r.right > box.right + 1 || r.left < box.left - 1)) say('擠到外面', e);
  }
  for (const e of scope.querySelectorAll('.dialog-foot .btn')) { const r = e.getBoundingClientRect(); if (!e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) say('看不到', e); }
  if (document.querySelector('.top')?.offsetHeight > 66) say('上方工具列換行了', document.querySelector('.top'));
  const texts = [document.title, ...[...document.querySelectorAll('[title], [aria-label]')].flatMap((e) => [e.title, e.ariaLabel])];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('script, [lang]:not(html)')) texts.push(walk.currentNode.data);
  for (const s of texts) if (s && ((!/^(zh|ja)/.test(lang) && /[\u3000-\u30ff\u4e00-\u9fff\uff01-\uff0a\uff0c\uff0e-\uff5e]/.test(s)) || /\{\d|undefined|NaN|\[object/.test(s))) out.add(`沒有翻譯：「${s.trim().slice(0, 60)}」`);
  // 沒有字型的字會畫成一樣的空心方塊，和一定沒有字型的字（U+10FFFE）比對就知道。Mac 的方塊每個字不同，所以只有 Windows 比得出來
  const pen = Object.assign(document.createElement('canvas'), { width: 40, height: 40 }).getContext('2d', { willReadFrequently: true }); pen.font = `24px ${getComputedStyle(document.body).fontFamily}`;
  const draw = (c) => { pen.clearRect(0, 0, 40, 40); pen.fillText(c, 4, 30); return pen.getImageData(0, 0, 40, 40).data.join(); };
  const box = draw('\u{10FFFE}'); const bad = [...new Set(texts.join(''))].filter((c) => /[^\p{M}\p{C}\p{Z}]/u.test(c) && draw(c) === box); if (bad.length) out.add(`沒有字型：「${bad.join('')}」`);
  return [...out];
}
/** 畫面上實際用到的字型 */
async function fonts(w) {
  const cdp = await w.context().newCDPSession(w); const used = {};
  await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); const { root } = await cdp.send('DOM.getDocument'); const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '#app *' });
  for (const nodeId of nodeIds) for (const f of (await cdp.send('CSS.getPlatformFontsForNode', { nodeId })).fonts) used[f.familyName] = (used[f.familyName] ?? 0) + f.glyphCount;
  await cdp.detach(); return Object.entries(used).sort((a, b) => b[1] - a[1]).map(([f, n]) => `${f}×${n}`).join('、');
}
/** 每種語言都把主要的畫面走一遍。分成兩組同時進行（part 是 1 或 2）。LANGS：只看其中幾種 */
async function languages(part, mode) {
  const id = `${mode === 'full' ? 'Q' : 'P'}${part}`; const codes = (process.env.LANGS?.split(',') ?? Object.keys(Lang.NAMES)).filter((_, i) => i % 2 === part - 1); if (!codes.length) return;
  const ann = { name: 'Ann', email: 'ann@example.invalid' }; const save = (msg, files, day) => t.commit(msg, files, day, ann); const list = (n) => xlsx({ Cost: [['Item', 'Price', 'Total'], ['Hotel', n, { f: 'B2*2', v: n * 2 }]] }); const trip = (n, header) => pdf([...layout(['Trip plan', `Hotel: ${n} per night`, 'Bring a hat', 'Bring a map'], { header, rows: 2 }), ...(header ? [[], []] : [])]);
  const t = await start(id, { mode, identity: ann, recent: [] }); const { w } = t; const full = mode === 'full'; const bad = [];
  await w.waitForFunction(() => typeof speak === 'function' && document.querySelector('.drop')); // 視窗剛出現時，程式可能還沒載入完
  /** 這個畫面用每種語言各看一次。open：打開對話框；again：重新讀取由主程式準備的文字 */
  const look = async (name, open, again) => {
    await w.evaluate(() => document.querySelector('.toast')?.remove());
    for (const lang of codes) {
      await w.evaluate(async (l) => { speak(await call('setLang', { lang: l })); render(); }, lang); if (again) await w.evaluate(again);
      if (open) { await w.evaluate(open); await w.locator('dialog').waitFor(); }
      for (const x of await w.evaluate(flaws, lang)) bad.push(`${lang} ${name} ${x}`);
      if (SHOTS) await w.screenshot({ path: path.join(SHOTS, `${id[0]}-${lang}-${name}.png`) });
      if (name === '修改' && !full) console.log(`  ${lang} 的字型：${await fonts(w)}`);
      if (open) { await w.keyboard.press('Escape'); await w.locator('dialog').waitFor({ state: 'detached' }); }
    }
    await w.evaluate(async () => { speak(await call('setLang', { lang: 'zh-TW' })); render(); });
  };
  const bare = path.join(t.root, 'cloud.git'); await git.run(t.root, ['init', '-q', '--bare', '-b', 'main', bare]); const url = pathToFileURL(bare).href;
  await t.size(924, 560); await look('開始'); await look('下載專案', () => { cloneRepo(); });
  t.dir = path.join(t.root, 'Trip'); fs.mkdirSync(t.dir); await git.initRepo(t.dir); await save('Draft', { 'plan.txt': 'a\nb\nc\nd\ne\n', 'cost.xlsx': list(1), 'old.doc': Buffer.from('d0cf11e0a1b11ae1000000', 'hex'), 'trip.pdf': trip(100), 'scan.pdf': trip(100) }, '2026-10-05');
  await save('Second draft', { 'plan.txt': 'a\nB\nc\nd\ne\n' }, '2026-10-20'); await git.createBranch(t.dir, { name: 'idea' }); await save('New idea', { 'plan.txt': 'a\nB\nc\nd\nidea\n', 'new.txt': '1\n' }, '2026-11-02'); await git.switchBranch(t.dir, { name: 'main' }); await save('Final', { 'plan.txt': 'a\nB\nc\nd\nfinal\n' }, '2026-11-03');
  await git.addTag(t.dir, { name: 'v1', sha: (await git.getLog(t.dir)).commits[1].sha, identity: ann });
  await t.open(); await w.locator('#nav-history').waitFor();
  if (!full) { await t.page('cloud'); await look('還沒備份'); }
  await git.connectRemote(t.dir, { url }); await git.run(t.dir, ['push', '-q', 'origin', 'main', 'idea:online']); await git.run(t.dir, ['fetch', '-q', 'origin']); await git.run(t.dir, ['branch', '-u', 'origin/main']);
  await t.page('save'); await t.reload(); await look('都儲存了');
  // 有修改：文字、Excel、只改格式的 Word、不能預覽的檔案
  t.write('plan.txt', 'a\nB\nc\nmore\nfinal\n'); t.write('cost.xlsx', list(2)); t.write('old.doc', Buffer.from('d0cf11e0a1b11ae1000001', 'hex')); t.write('note.txt', 'x\n'); t.write('trip.pdf', trip(120, 'New')); t.write('scan.pdf', pdf([[]])); await t.reload(6); const file = (n) => w.locator('.file', { hasText: n }).locator('.file-main').click();
  if (full) { await w.locator('.file', { hasText: 'note.txt' }).getByRole('button', { name: /^加入/ }).click(); await w.locator('.zone.staged .file').waitFor(); }
  await file('plan.txt'); await w.locator('.ln.add').first().waitFor(); await look('修改'); await file('cost.xlsx'); await w.locator('.sheet').first().waitFor(); await look('Excel'); await file('trip.pdf'); await w.locator('.ln mark').first().waitFor(); await look('PDF', null, async () => { ui.diff = null; await loadDiff(repo.changes.find((c) => c.path === 'trip.pdf'), mode === 'full' ? ui.side : undefined); if (!document.querySelector('.ln mark')) throw new Error('沒有重新讀取'); }); await file('scan.pdf'); await w.locator('.empty').waitFor(); await look('掃描'); await file('old.doc'); await w.locator('.empty').waitFor(); await look('舊格式');
  await look('設定', () => { openSettings(); }); await look('還沒儲存', () => { settleChanges(4); });
  if (full) await look('放棄', () => { dropChanges(['plan.txt']); });
  await git.run(t.dir, ['checkout', '-q', '-f']); await git.run(t.dir, ['reset', '-q', '--hard']); if (t.has('note.txt')) fs.unlinkSync(path.join(t.dir, 'note.txt'));
  // 歷史紀錄：選一個版本、搜尋、轉移過去
  await t.reload(); await t.page('history'); await t.log('Second draft').click(); await w.locator('.changed .file-main').first().waitFor(); await look('歷史'); await look('刪除標籤', () => { untagIt('v1'); }); await look('恢復', () => { restore(ui.log.commits.find((k) => k.sha === ui.sel)); });
  await t.find('draft'); await look('搜尋'); await t.find('nothing at all'); await look('找不到'); await t.b('清除搜尋'); await w.locator('#ref').waitFor();
  await t.log('Second draft').click(); await t.b(/轉移到這個版本/); await w.locator('.banner').waitFor(); await w.locator('.changed .file-main').first().waitFor(); await look('轉移之後'); await look('加標籤', () => { tagIt(ui.log.commits.find((k) => k.sha === ui.sel)); }); await look('建立分支', () => { newBranch(); }); await t.b(/回到最新版本/); await w.locator('.banner').waitFor({ state: 'detached' });
  await t.page('branches'); await w.locator('.merge-foot p').filter({ hasNotText: '正在比對' }).waitFor(); await look('分支'); await look('改名', () => { askText({ title: T`替「${'idea'}」改名`, label: T`新名稱`, value: 'idea', action: T`改名`, git: 'Rename', run: async () => {} }); });
  if (!full) { await t.page('cloud'); await look('雲端'); }
  if (full) {
    await w.locator('.tabs button, .tab').filter({ hasText: '重排' }).click(); await w.locator('.merge-foot p').filter({ hasNotText: '正在比對' }).waitFor(); await look('重排'); await look('接到後面', () => { rebaseOnto('main', 'idea', false); });
    t.write('plan.txt', 'later\n'); await t.reload(); await w.evaluate(() => { stashIt({ message: 'For later', untracked: false }); }); await t.page('stash'); await w.locator('.changed .file-main').first().waitFor(); await look('暫時收起'); await look('刪除收起的', () => { dropStash(repo.stashes[0]); });
    await t.page('reflog'); await w.locator('.commit').first().waitFor(); await look('操作紀錄', null, async () => { ui.reflogKey = ''; await loadReflog(); render(); }); await t.page('remote'); await w.locator('.connection, .row').first().waitFor(); await look('遠端'); await look('換網址', () => { editRemote({ name: 'origin', url: 'https://example.invalid/a.git' }); });
    await t.page('history'); await t.log('Second draft').click(); await w.locator('.tools .btn').first().waitFor(); const pick = 'ui.log.commits.find((k) => k.sha === ui.sel)'; await look('退回', `(() => { resetTo(${pick}, ui.commit); })()`); await look('抵銷', `(() => { revertIt(${pick}, ui.commit); })()`); await look('整理', `(() => { tidy(${pick}); })()`); await look('逐行', () => { showBlame('plan.txt'); });
  }
  // 合併時兩邊都改過
  await w.evaluate(() => { call('merge', { from: 'idea', into: 'main' }).catch(() => {}).then(() => refresh()); }); await w.locator('.options').first().waitFor(); await look('選擇'); await look('取消合併', () => { abortOp(); });
  assert.ok(!bad.length, `${bad.length} 個地方有問題：\n${bad.join('\n')}`); await t.end();
}
const leaflet = (fee, more = [], look) => pdf([...layout(['校外教學活動簡章', ...Array.from({ length: 14 }, (_, i) => `第 ${i + 1} 條　學生參加活動時應穿著整齊服裝並攜帶學生證，聽從帶隊老師的指示行動，不得擅自脫隊。`), `費用：每人 ${fee}。`, ...more, '備註：雨天改到體育館。'], { rows: 20, header: '一一五學年度', ...look }), ...(more.length ? [[]] : [])]);
async function pdfs(t, full) {
  const { w } = t;
  const pick = (name) => w.locator('.file', { hasText: name }).locator('.file-main').click(); const texts = (s) => w.locator(s).allTextContents();
  const photo = pdf([[], []]); const old = leaflet('5,000 元，含住宿和車票');
  await t.commit('加上 PDF', { '簡章.pdf': old, '掃描.pdf': photo, '壞掉.pdf': old.subarray(0, 400) });
  t.write('簡章.pdf', leaflet('5,800 元，含住宿、車票和保險', ['報名到九月十五日為止。'])); t.write('掃描.pdf', pdf([[]])); t.write('壞掉.pdf', old); t.write('新的.pdf', pdf(layout(['第一段', '第二段']))); await t.reload(4);
  const check = async () => {
    await w.locator('.ln.del').first().waitFor();
    assert.deepEqual(await texts('.ln.del span'), ['費用：每人 5,000 元，含住宿和車票。']); assert.deepEqual(await texts('.ln.add span'), ['費用：每人 5,800 元，含住宿、車票和保險。', '報名到九月十五日為止。']);
    assert.deepEqual(await texts('.ln mark'), ['5,000', '和', '5,800', '、', '和保險']); assert.deepEqual(await texts('.diff .gap'), ['第 2 頁']);
    assert.deepEqual(await texts('.diff > .hint'), ['原本有 2 頁，現在有 3 頁。', '第 3 頁讀不到文字，可能是圖片。這一頁如果有修改，這裡看不出來。']);
  };
  await pick('簡章.pdf'); await check(); await t.shot('7PDF'); await t.small('PDF');
  await pick('掃描.pdf'); await t.see('讀不到這個 PDF 裡的文字'); await t.see('它可能是掃描或拍照的圖片'); await t.shot('8掃描');
  await pick('壞掉.pdf'); await t.see('修改前的 PDF 打不開'); await t.see('它可能損壞了'); await t.shot('9損壞');
  await pick('新的.pdf'); await w.locator('.ln.add').nth(1).waitFor(); assert.deepEqual(await texts('.ln.add span'), ['第一段', '第二段', '［頁碼］']);
  // 儲存之後，在歷史紀錄也看得到；只有排版不同時說明清楚
  if (full) { await t.b('全部加入'); await w.locator('.zone.staged .file').nth(3).waitFor(); await w.locator('.zone.staged .file', { hasText: '簡章.pdf' }).locator('.file-main').click(); await t.see('已暫存的修改'); await check(); }
  await w.fill('#message', '調整簡章'); await w.click('#commit'); await w.locator('.file').first().waitFor({ state: 'detached' });
  await t.page('history'); await t.log('調整簡章').click(); await w.locator('.changed .file-main', { hasText: '簡章.pdf' }).click(); await check(); await t.shot('10歷史'); await t.small('PDF歷史');
  assert.deepEqual(await t.find('九月十五日'), ['調整簡章']); await t.log('調整簡章').click(); await check(); assert.deepEqual(await t.marked(), ['九月十五日']); await t.shot('11搜尋'); assert.deepEqual(await t.find('學生證'), ['調整簡章', '加上 PDF']); assert.deepEqual(await w.locator('.found .commit', { hasText: '調整簡章' }).locator('.why-file').allTextContents(), ['壞掉.pdf']); await t.b('清除搜尋');
  t.write('新的.pdf', pdf(layout(['第一段', '第二段'], { size: 16 }))); await t.page('save'); await t.reload(1); await pick('新的.pdf'); await t.see('文字沒有改變'); await t.see('可能只改了圖片、格式或排版'); await t.shot('12只有排版');
  // 目錄的頁碼跟著變：不逐段列出來，只說有幾個
  const toc = (add) => pdf(layout(['目錄', ...['活動目的', '費用說明', '注意事項'].map((name, i) => `${name}${'.'.repeat(50)} ${i + 1 + add}`), ...Array.from({ length: 40 }, (_, i) => `第 ${i + 1} 條　請遵守規定。`)], { rows: 12 }));
  await t.commit('加上目錄', { '目錄.pdf': toc(0) }); t.write('目錄.pdf', toc(1)); await t.reload(1); await pick('目錄.pdf'); await t.see('文字沒有改變'); await t.see('目錄有 3 個頁碼跟著改變。'); await t.shot('13目錄');
}
async function office(id, mode) {
  const t = await start(id, { mode }); const { w } = t; const full = mode === 'full';
  const pick = (name) => w.locator('.file', { hasText: name }).locator('.file-main').click(); const lines = (kind) => w.locator(`.ln.${kind} span`).allTextContents();
  await git.initRepo(t.dir); await t.commit('第一版', { '企劃書.docx': plan('5,000 元，含住宿和車票', '小明'), '預算.xlsx': cost(1800), '舊的.doc': Buffer.from('d0cf11e0a1b11ae1000000', 'hex'), '舊的.xlsx': cost(1) });
  t.write('企劃書.docx', plan('5,800 元，含住宿、車票和保險', '小美')); t.write('預算.xlsx', cost(2200, [['保險', 200, 40]])); t.write('舊的.doc', Buffer.from('d0cf11e0a1b11ae1000001', 'hex')); t.write('新的.docx', docx(['第一段', '第二段'])); if (full) t.write('舊的.xlsx', cost(2));
  await t.open(); await t.reload(4);
  // Word：標出改過的句子和字
  await pick('企劃書.docx'); await w.locator('.ln.del').nth(1).waitFor(); await t.shot('1Word');
  assert.deepEqual(await lines('del'), ['三、費用：每人 5,000 元，含住宿和車票。', '攝影組 ｜ 小明']); assert.deepEqual(await lines('add'), ['三、費用：每人 5,800 元，含住宿、車票和保險。', '攝影組 ｜ 小美']);
  assert.deepEqual(await w.locator('.ln mark').allTextContents(), ['5,000', '和', '5,800', '、', '和保險', '明', '美']); await t.small('Word');
  // Excel：標出改過的格子，公式的結果跟著變不算修改
  await pick('預算.xlsx'); await w.locator('.sheet').nth(1).waitFor(); await t.shot('2Excel');
  await t.see('工作表「費用」'); await t.small('Excel');
  assert.deepEqual(await w.locator('.sheet .edited').allTextContents(), ['18002200', '150,000174,000公式 =SUM(D2:D4) → =SUM(D2:D5)', '小明小美']); assert.deepEqual(await w.locator('.sheet tr.add td').allTextContents(), ['保險', '200', '40', '8,000']);
  assert.deepEqual(await w.locator('.sheet .result').allTextContents(), ['72,00088,000']); await t.see('公式的結果跟著變');
  await pick('舊的.doc'); await t.see('舊格式的檔案看不到改了哪裡'); await t.shot('3舊格式');
  await pick('新的.docx'); await w.locator('.ln.add').nth(1).waitFor(); assert.deepEqual(await lines('add'), ['第一段', '第二段']); await t.shot('4新檔案');
  // 儲存之後，在歷史紀錄也看得到；只改格式時說明清楚
  if (full) { await t.b('全部加入'); await w.locator('.zone.staged .file').nth(4).waitFor(); await w.locator('.zone.staged .file', { hasText: '預算.xlsx' }).locator('.file-main').click(); await t.see('已暫存的修改'); await w.locator('.sheet').nth(1).waitFor(); }
  await w.fill('#message', '調整費用'); await w.click('#commit'); await t.see(/已(儲存|提交) \d 個檔案/);
  await t.page('history'); await t.log('調整費用').click(); await w.locator('.changed .file-main', { hasText: '預算.xlsx' }).click(); await w.locator('.sheet').nth(1).waitFor(); assert.equal(await w.locator('.sheet .edited').count(), 3); await t.shot('5歷史'); await t.small('歷史');
  await w.locator('.changed .file-main', { hasText: '企劃書.docx' }).click(); await w.locator('.ln mark').first().waitFor();
  t.write('新的.docx', docx(['<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>第一段</w:t></w:r></w:p>', '第二段'])); await t.page('save'); await t.reload(1); await pick('新的.docx'); await t.see('文字沒有改變'); await t.shot('6只改格式');
  await pdfs(t, full);
  await t.end();
}

const flows = {
  async 儲存與歷史() {
    const t = await start('A'); const { w } = t;
    await w.locator('.drop').waitFor(); await t.shot('1開始');
    t.write('行程.txt', '第一天 台北\n第二天 花蓮\n'); t.write('預算.txt', '一萬\n'); t.write('影片.mp4', 'x');
    await t.open(); await t.see('開始管理「旅遊 手冊」的版本？'); await t.dlg('開始管理');
    await w.locator('.file').nth(2).waitFor();
    await w.getByRole('button', { name: '影片.mp4 的更多選項' }).click(); await w.getByRole('menuitem', { name: '忽略所有 .mp4 檔案' }).click(); await t.see('已忽略。');
    assert.equal(t.read('.gitignore'), '*.mp4\n');
    await w.getByRole('checkbox', { name: '儲存 預算.txt' }).uncheck();
    await w.fill('#message', '第一版行程'); await w.click('#commit');
    await t.see('你的名字是？'); await w.getByRole('textbox', { name: '名字', exact: true }).fill('王小明'); await t.dlg('確定');
    await t.see('已儲存 2 個檔案的版本'); assert.deepEqual((await t.state()).changes.map((c) => c.path), ['預算.txt']);
    await t.save('加上預算');
    t.write('行程.txt', '第一天 台北\n第二天 台東\n第三天 墾丁\n'); await t.reload(1); await t.see('第三天 墾丁'); await t.shot('2修改');
    await t.save('改去台東');
    await t.b('取消上一次提交'); await t.dlg('取消提交'); await w.waitForFunction(() => document.querySelector('#message')?.value === '改去台東'); await w.click('#commit'); await t.see('所有修改都已經儲存');
    // 放棄修改
    t.write('預算.txt', '改壞了'); await t.reload(1); await t.b('放棄修改'); await t.dlg('放棄修改'); await t.see('已放棄 1 個檔案'); assert.equal(t.read('預算.txt'), '一萬\n');
    // 檔案換成同名的資料夾，存了又取消：只放棄原本的檔案時會先提醒，新檔案還在；一起放棄時，新檔案移到垃圾桶
    fs.unlinkSync(path.join(t.dir, '預算.txt')); t.write('預算.txt/細項.txt', '剛寫好的'); await t.save('拆成細項'); await t.b('取消上一次提交'); await t.dlg('取消提交'); await w.locator('.file').nth(1).waitFor();
    await t.menu('預算.txt 的更多選項', '放棄這個檔案的修改…'); await t.dlg('放棄修改'); await t.dlgSee('在同一個位置'); await t.shot('2擋住'); await t.dlg('知道了'); assert.equal(t.read('預算.txt/細項.txt'), '剛寫好的');
    await t.b('放棄修改'); await t.dlg('放棄修改'); await t.see('已放棄 2 個檔案'); assert.equal(t.read('預算.txt'), '一萬\n'); const bin = path.join(t.root, 'trash'); assert.ok(fs.readdirSync(bin).some((d) => fs.existsSync(path.join(bin, d, '預算.txt/細項.txt'))));
    // 時光旅行：有未儲存的修改時會先詢問
    t.write('預算.txt', '兩萬\n'); await t.reload(1); await t.page('history'); await w.locator('.commit', { hasText: '第一版行程' }).click(); await t.see('這個版本改了 2 個檔案');
    // 選了舊版本時，右邊只有「轉移到這個版本」；轉移過去之後，才出現其他的
    const buttons = () => w.locator('.viewer .btn').allTextContents(); assert.deepEqual(await buttons(), ['轉移到這個版本Checkout']); await t.shot('3選擇版本');
    await t.b(/轉移到這個版本/); await t.see('有 1 個檔案的修改還沒儲存'); await t.shot('3未儲存'); await t.dlg('先儲存再繼續');
    await t.see('你正在看舊版本'); assert.equal(t.has('預算.txt'), false); assert.match(t.read('行程.txt'), /花蓮/); assert.deepEqual(await buttons(), ['恢復成這個版本Restore', '從這裡建立分支Branch', '加標籤Tag']); assert.deepEqual(await w.locator('.banner .btn').allTextContents(), ['回到最新版本']); await t.shot('4舊版本'); await t.small('舊版本');
    await t.b(/加標籤/); await w.getByRole('textbox', { name: '標籤名稱' }).fill('客戶 確認版'); await t.dlg(/加上標籤/); await t.see('客戶-確認版');
    // 看別的版本時，一樣只能先轉移過去；重新打開 App 之後，歷史紀錄直接停在目前的版本
    await t.log('改去台東').click(); await t.see('隨時可以回來'); assert.deepEqual(await buttons(), ['轉移到這個版本Checkout']); await w.reload(); await w.locator('.recent-row button').first().click(); await t.see('你正在看舊版本'); await t.page('history'); await t.see('資料夾現在就是這個版本'); await w.locator('.commit.on', { hasText: '第一版行程' }).waitFor(); assert.equal((await buttons()).length, 3);
    await t.b(/回到最新版本/); await t.see('你現在在分支'); assert.equal(t.read('預算.txt'), '兩萬\n');
    // 另存舊檔
    await w.locator('.commit', { hasText: '第一版行程' }).click(); await t.see('這個版本改了 2 個檔案'); assert.equal(await w.getByRole('button', { name: '另存這份檔案' }).count(), 0); await w.locator('.changed-row', { hasText: '行程.txt' }).locator('.file-main').click(); await t.see('第二天 花蓮');
    const out = path.join(t.root, '舊.txt'); await t.saveTo(out); await w.locator('.changed-row', { hasText: '行程.txt' }).getByRole('button', { name: '另存這份檔案' }).click(); await t.see('已另存舊版檔案'); assert.match(fs.readFileSync(out, 'utf8'), /花蓮/);
    // 恢復
    await t.b(/轉移到這個版本/); await t.b(/恢復成這個版本/); await t.dlg(/恢復/); await t.see('已恢復'); assert.match(t.read('行程.txt'), /花蓮/); assert.equal(t.has('預算.txt'), false); assert.equal((await t.state()).traveling, false); assert.deepEqual(await buttons(), ['轉移到這個版本Checkout', '另存這份檔案']); await w.waitForTimeout(300); await t.shot('5歷史');
    // 忽略清單
    await w.click('#project'); await w.getByRole('menuitem', { name: /已忽略的檔案/ }).click(); await w.locator('.rule').getByRole('button').click(); await t.see('目前沒有忽略任何檔案'); await t.dlg('完成'); await t.page('save'); await t.see('影片.mp4');
    await t.end();
  },
  async 分支與合併() {
    const t = await start('B'); const { w } = t;
    const base = (m, z = '尾') => `標題\n一\n二\n三\n四\n${m}\n五\n六\n七\n八\n${z}\n`;
    t.write('文案.txt', base('原文')); t.write('說明.txt', '說明'); t.write('封面.docx', Buffer.from([0, 1])); await git.initRepo(t.dir); await git.commit(t.dir, { message: '初稿', identity: me });
    await t.open(); await t.see('你現在在分支');
    await t.b(/建立新分支/); await w.getByRole('textbox', { name: '分支名稱' }).fill('???'); await t.dlg(/建立並切換過去/); await t.see('請輸入分支名稱。'); await w.getByRole('textbox', { name: '分支名稱' }).fill('新版 封面'); await t.shot('1建立分支'); await t.dlg(/建立並切換過去/); await t.see('已建立並切換到「新版-封面」');
    t.write('文案.txt', base('分支寫的', '分支尾')); t.write('封面.docx', Buffer.from([0, 2])); await w.evaluate(() => { refresh(); });
    await w.locator('.file').nth(1).waitFor(); await w.fill('#message', '換封面'); await w.click('#commit');
    await t.see('你的名字是？'); await w.getByRole('textbox', { name: '名字', exact: true }).fill('小華'); await t.dlg('確定'); await t.see('已儲存 2 個檔案');
    await w.click('#station'); await w.getByRole('menuitem', { name: 'main' }).click(); await t.see('已切換到「main」'); assert.match(t.read('文案.txt'), /原文/);
    t.write('文案.txt', base('主線寫的', '主線尾')); t.write('封面.docx', Buffer.from([0, 3])); await t.save('主線改文案');
    await t.page('branches'); await t.see('其中 2 個檔案兩邊都改過'); await t.see('更動 2 個檔案'); await t.shot('2分支頁');
    await w.click('#merge'); await t.see('選擇要保留哪一份'); await w.locator('.side-card').first().waitFor(); 
    await w.locator('.file-main', { hasText: '封面.docx' }).click(); await t.b('兩份都留下'); await t.see('兩份都留下了');
    await w.locator('.option.theirs').first().click(); await w.locator('.option.ours').nth(1).click(); await t.shot('3衝突'); await w.click('#apply');
    await t.see('都選好了'); await w.click('#finish'); await t.see('合併完成');
    assert.equal(t.read('文案.txt'), base('分支寫的', '主線尾')); assert.ok(t.has('封面（新版-封面）.docx'));
    await w.locator('.commit', { hasText: '合併「新版-封面」到「main」' }).click(); await t.see(/這個版本改了/); await t.shot('4路線圖');
    // 取消合併再重來、放棄合併
    await t.b(/取消這次提交/); await t.dlg('取消合併'); await t.see('已取消合併'); assert.equal(t.has('封面（新版-封面）.docx'), false);
    await t.page('branches'); await w.locator('#merge:not([disabled])').click(); await t.see('選擇要保留哪一份');
    // 處理到一半又改了檔案：無關的留著；同一個檔案也被換掉時，明確說明放在哪裡
    await w.locator('.file-main', { hasText: '封面.docx' }).click(); await w.locator('.side-card').first().waitFor(); await w.getByRole('button', { name: '整份用這個' }).nth(1).click(); await t.see('還剩 1 個檔案'); t.write('封面.docx', Buffer.from([0, 9])); t.write('說明.txt', '另外改過'); t.write('便條.txt', '新的');
    // 簡單模式平常沒有「我已經自己改好了」，真的用其他程式改過才會出現
    await w.locator('.option.ours').first().waitFor(); assert.equal(await w.getByRole('button', { name: /我已經自己改好了/ }).count(), 0); t.write('文案.txt', '我自己改好的'); await t.reload(); await t.see('按這個就會保留下來'); await t.shot('5自己改好'); await t.small('自己改好'); await t.b(/我已經自己改好了/); await t.see('都選好了');
    await t.b(/取消合併，回到原本的樣子/); await t.dlgSee('修改都會留著'); await t.dlg(/取消合併/); await t.dlgSee(`你另外改過的 2 個檔案，已移到${trashName()}`); await t.shot('6移到垃圾桶'); await t.dlg('知道了'); await w.locator('#nav-branches:not([disabled])').waitFor(); assert.equal((await t.state()).op, null);
    assert.equal(t.read('說明.txt'), '另外改過'); assert.equal(t.read('便條.txt'), '新的'); assert.deepEqual([...fs.readFileSync(path.join(t.dir, '封面.docx'))], [0, 3]); const bin = path.join(t.root, 'trash'); assert.deepEqual([...fs.readFileSync(path.join(bin, fs.readdirSync(bin)[0], '封面.docx'))], [0, 9]); assert.equal(fs.readFileSync(path.join(bin, fs.readdirSync(bin)[0], '文案.txt'), 'utf8'), '我自己改好的'); assert.equal(t.read('文案.txt'), base('主線寫的', '主線尾'));
    fs.unlinkSync(path.join(t.dir, '便條.txt')); t.write('說明.txt', '說明'); await t.reload();
    // 改名、刪除、復原
    await t.page('branches'); await w.getByRole('button', { name: '新版-封面 的更多選項' }).click(); await w.getByRole('menuitem', { name: /改名/ }).click(); await w.getByRole('textbox', { name: '新名稱' }).fill('定稿'); await t.dlg(/改名/); await t.see('已改名為「定稿」');
    await w.getByRole('button', { name: '定稿 的更多選項' }).click(); await w.getByRole('menuitem', { name: /刪除/ }).click(); await t.dlg(/刪除/); await t.see('還有內容沒有合併'); await t.dlg('還是要刪除'); await t.see('已刪除「定稿」'); await w.locator('.toast').getByRole('button', { name: '復原' }).click(); await t.see('已救回「定稿」');
    await t.end();
  },
  async 雲端() {
    const t = await start('C'); const { w } = t;
    const bare = path.join(t.root, '雲端.git'); await git.run(t.root, ['init', '-q', '--bare', '-b', 'main', bare]); const url = pathToFileURL(bare).href;
    t.write('a.txt', '甲\n'); await git.initRepo(t.dir); await git.commit(t.dir, { message: '一', identity: me }); await git.run(t.dir, ['config', 'user.name', '小華']);
    await t.open(); await t.page('cloud'); await t.shot('1未連接');
    await t.b(/貼上網址/); await w.getByRole('textbox', { name: '專案網址' }).fill('亂打'); await t.dlg('連接'); await t.see('這看起來不是雲端專案的網址'); await t.dlg('知道了');
    await t.b(/貼上網址/); await w.getByRole('textbox', { name: '專案網址' }).fill(url); await t.dlg('連接'); await t.see('同步完成'); await t.see('已經和雲端同步');
    const { dir: other } = await git.clone({ url, parent: t.root }); fs.writeFileSync(path.join(other, 'b.txt'), '乙'); await git.commit(other, { message: '他的', identity: me }); await git.sync(other, { identity: me });
    t.write('c.txt', '丙'); await t.save('我的'); await t.page('cloud'); await t.shot('2待同步'); assert.deepEqual(await w.locator('.counts strong').allTextContents(), ['1', '0']); assert.equal(await w.evaluate(() => document.querySelector('.shell').offsetHeight === innerHeight), true); await t.b(/立即同步/); await t.see('下載 1 個版本'); assert.ok(t.has('b.txt'));
    // 從開始畫面下載
    await w.click('#project'); await w.getByRole('menuitem', { name: '回到開始畫面' }).click(); await t.see('最近開啟');
    const dl = path.join(t.root, '下載處'); fs.mkdirSync(dl); await t.folder(dl); await t.b(/從雲端下載專案/); await w.getByRole('textbox', { name: '專案網址' }).fill(url); await t.dlg('選擇存放位置'); await t.see('你現在在分支'); assert.ok(fs.existsSync(path.join(dl, '雲端', 'b.txt')));
    // 還沒填過名字的電腦，第一件事就是加標籤
    await t.page('history'); await w.locator('.commit').first().click(); await t.b(/加標籤/); await w.getByRole('textbox', { name: '標籤名稱' }).fill('收到的版本'); await t.dlg(/加上標籤/); await t.see('你的名字是？'); await w.getByRole('textbox', { name: '名字', exact: true }).fill('小美'); await t.dlg('確定'); await t.see('已加上標籤「收到的版本」'); await w.getByRole('button', { name: /^同步/ }).waitFor();
    // 從 Finder / Dock 開啟資料夾
    await t.app.evaluate(({ app }, d) => app.emit('open-file', { preventDefault() {} }, d), t.dir); await w.locator('#project', { hasText: '旅遊 手冊' }).waitFor();
    await t.end();
  },
  async 設定與模式切換() {
    const t = await start('D'); const { w } = t;
    await git.initRepo(t.dir); await t.commit('初稿', { 'a.txt': '1\n' });
    // 開始畫面就能打開設定；預設是簡單模式，按取消不會改變
    await w.click('#settings'); await t.dlgSee('使用模式'); assert.equal(await w.locator('dialog input[value=simple]').isChecked(), true); await t.shot('1設定'); await t.small('設定');
    await w.locator('dialog').getByText('完整 Git 模式').click(); await t.dlg('取消'); await t.open(); await t.see('所有修改都已經儲存'); assert.equal(await w.locator('#nav-stash').count(), 0); await t.shot('2簡單模式');
    // 切換到完整模式：留在同一個專案，打到一半的說明還在
    t.write('a.txt', '2\n'); await t.reload(1); await w.fill('#message', '打到一半'); await w.click('#settings'); await w.locator('dialog').getByText('完整 Git 模式').click(); await t.dlg('套用');
    await t.see('已切換到完整 Git 模式'); await w.locator('#nav-stash').waitFor(); await w.locator('.zone.unstaged .file').waitFor(); assert.equal(await w.inputValue('#message'), '打到一半'); assert.equal(t.settings().mode, 'full'); assert.equal(await w.locator('#project').textContent(), '旅遊 手冊');
    // 重新開啟後仍然是完整模式
    await w.reload(); await w.locator('.recent-row button').first().click(); await w.locator('#nav-reflog').waitFor();
    // 正在修改上一個提交時切換：舊提交的說明不會留在輸入框裡
    await w.locator('#amend').check(); await w.waitForFunction(() => document.querySelector('#message').value === '初稿');
    // 從選單打開設定，換回簡單模式；正在看只有完整模式才有的頁面也沒問題
    await t.page('reflog'); await t.see('做過的每一步');
    await t.app.evaluate(({ Menu }) => { const find = (m) => { for (const i of m.items) { if (i.label === '設定…') return i; const x = i.submenu && find(i.submenu); if (x) return x; } }; find(Menu.getApplicationMenu()).click(); });
    await t.dlgSee('使用模式'); assert.equal(await w.locator('dialog input[value=full]').isChecked(), true); await w.locator('dialog').getByText('簡單模式', { exact: true }).click(); await t.dlg('套用');
    await t.see('已切換到簡單模式'); await w.locator('#nav-cloud').waitFor(); await t.see('1 個檔案有修改'); assert.equal(await w.locator('#nav-reflog, #nav-stash').count(), 0); assert.equal(t.settings().mode, 'simple'); assert.equal(await w.inputValue('#message'), '');
    // 簡單模式不會出現「暫時收起」
    await t.page('history'); await t.log('初稿').click(); await t.see('資料夾現在就是這個版本'); assert.equal(await w.getByText(/Cherry-pick|Revert|Reset|Rebase|Stash/).count(), 0);
    await t.end();
  },
  async 修改名字() {
    const t = await start('H'); const { w } = t; const dlg = w.locator('dialog'); const rc = path.join(t.root, 'home/.gitconfig'); const old = fs.existsSync(rc) ? fs.readFileSync(rc, 'utf8') : '';
    const [name, email] = ['你的名字', '電子郵件'].map((x) => dlg.getByRole('textbox', { name: x })); const settings = async () => { await w.click('#settings'); await t.dlgSee('使用模式'); };
    const authors = async () => (await git.run(t.dir, ['log', '--format=%an <%ae>'])).stdout.trim().split('\n'); const none = 'user@version-helper.invalid';
    await git.initRepo(t.dir); t.write('a.txt', '1\n'); await t.open(); await t.reload(1);
    // 第一次儲存時填錯了；填完按 Enter 就可以
    await w.fill('#message', '一'); await w.click('#commit'); await t.see('你的名字是？'); await t.shot('1第一次'); await dlg.getByRole('textbox', { name: '名字', exact: true }).fill('王小名'); await w.keyboard.press('Enter'); await t.see('已儲存 1 個檔案的版本');
    // 到設定修改：取消不會改變；不能清空，也不能只有標點符號
    await settings(); assert.equal(await name.inputValue(), '王小名'); assert.equal(await email.inputValue(), ''); await name.fill('不要存'); await t.dlg('取消'); await settings(); assert.equal(await name.inputValue(), '王小名');
    await name.fill(' '); await t.dlg('套用'); await t.dlgSee('請輸入你的名字。'); await name.fill('...'); await t.dlg('套用'); await t.dlgSee('名字不能只有標點符號。'); await t.small('設定'); await name.fill(' 王小明 '); await t.shot('2設定'); await w.keyboard.press('Enter'); await t.see('名字已改成「王小明」');
    // 從下一個版本開始使用，以前的不變
    t.write('a.txt', '2\n'); await t.save('二'); assert.deepEqual(await authors(), [`王小明 <${none}>`, `王小名 <${none}>`]);
    // 名字和模式一起改；完整模式裡一樣可以改
    await settings(); await name.fill('小明'); await dlg.getByText('完整 Git 模式').click(); await t.dlg('套用'); await t.see('已切換到完整 Git 模式，名字已改成「小明」');
    await settings(); await email.fill('ming@example.invalid'); await t.dlg('套用'); await t.see('電子郵件已更新'); const commit = async (m) => { t.write('a.txt', `${m}\n`); await t.reload(1); await w.getByRole('button', { name: '全部加入' }).click(); await w.locator('.zone.staged .file').waitFor(); await w.fill('#message', m); await w.click('#commit'); await t.see('已提交 1 個檔案'); };
    await commit('三'); assert.equal((await authors())[0], '小明 <ming@example.invalid>');
    // 專案自己指定的名字優先，設定裡會說明；只換模式時不會動到名字
    await git.run(t.dir, ['config', 'user.name', '工作用']); await settings(); await t.dlgSee('目前的專案另外指定了名字「工作用」'); assert.equal(await name.inputValue(), '小明'); await t.shot('3專案指定'); await dlg.getByText('簡單模式', { exact: true }).click(); await t.dlg('套用'); await t.see(/^已切換到簡單模式$/);
    t.write('a.txt', '4\n'); await t.save('四'); assert.equal((await authors())[0], '工作用 <ming@example.invalid>'); await git.run(t.dir, ['config', '--unset', 'user.name']);
    assert.deepEqual(t.settings().identity, { name: '小明', email: 'ming@example.invalid' }); assert.equal(fs.existsSync(rc) ? fs.readFileSync(rc, 'utf8') : '', old);
    await t.end();
  },
  async 電腦上已經有名字() {
    const t = await start('I'); const { w } = t; const dlg = w.locator('dialog'); const rc = path.join(t.root, 'home/.gitconfig'); fs.appendFileSync(rc, '[user]\n\tname = 電腦名字\n\temail = pc@example.invalid\n'); const global = fs.readFileSync(rc, 'utf8');
    const name = dlg.getByRole('textbox', { name: '你的名字' }); const last = async () => (await git.run(t.dir, ['log', '-1', '--format=%an <%ae>'])).stdout.trim();
    // 開始畫面就看得到；沒有修改的話，App 不會另外記一份
    await w.click('#settings'); await t.dlgSee('現在用的是這台電腦的 Git 設定'); assert.equal(await name.inputValue(), '電腦名字'); assert.equal(await dlg.getByRole('textbox', { name: '電子郵件' }).inputValue(), 'pc@example.invalid'); await t.shot('1設定'); await dlg.getByText('完整 Git 模式').click(); await t.dlg('套用'); await t.see(/^已切換到完整 Git 模式$/); assert.equal(t.settings().identity, undefined);
    await w.click('#settings'); await dlg.getByText('簡單模式', { exact: true }).click(); await t.dlg('套用'); await t.see(/^已切換到簡單模式$/);
    await git.initRepo(t.dir); t.write('a.txt', '1\n'); await t.open(); await t.save('一'); assert.equal(await last(), '電腦名字 <pc@example.invalid>');
    // 在 App 裡修改會有作用，而且不會動到電腦的 Git 設定
    await w.click('#settings'); await name.fill('小華'); await t.dlg('套用'); await t.see('名字已改成「小華」'); t.write('a.txt', '2\n'); await t.save('二'); assert.equal(await last(), '小華 <pc@example.invalid>'); assert.equal(fs.readFileSync(rc, 'utf8'), global);
    await w.click('#settings'); await t.dlgSee('使用模式'); assert.equal(await dlg.getByText('這台電腦的 Git 設定').count(), 0); await w.evaluate(() => document.querySelector('.toast')?.remove()); await name.fill('小華 '); await t.dlg('套用'); await dlg.waitFor({ state: 'detached' }); assert.equal(await w.locator('.toast').count(), 0); // 只多了空格，不算修改
    await t.end();
  },
  /** 剛裝好時用電腦的語言。之後在開始頁或設定都能切換，重新打開也記得 */
  async 切換語言() {
    let t = await start('Q', null); let { w } = t; let say; const speaks = (code) => { const d = code === 'zh-TW' ? {} : require(`../src/lang/${code}.json`); say = (key, ...v) => (d[key] ?? key).replace(/#.*$/, '').replace(/\{(\d)\}/g, (_, i) => v[i]); };
    const [dlg, menus] = [() => w.locator('dialog'), () => t.app.evaluate(({ Menu }) => Menu.getApplicationMenu().items.map((i) => i.label))];
    await w.locator('#lang-menu').waitFor(); const system = Lang.detect(await t.app.evaluate(({ app }) => app.getPreferredSystemLanguages())); assert.equal(await w.evaluate(() => Lang.code), system); assert.equal(t.settings().lang, system);
    // 開始頁：直接選語言，選單和視窗的標題也會換
    await w.click('#lang-menu'); assert.deepEqual(await w.getByRole('menuitem').allTextContents(), Object.values(Lang.NAMES)); await t.small('語言選單'); await w.getByRole('menuitem', { name: 'English' }).click(); speaks('en'); await t.see(say('選一個資料夾，開始管理版本')); assert.equal(t.settings().lang, 'en');
    assert.ok((await menus()).includes(say('編輯'))); assert.equal(await w.title(), say('版本小幫手 for Git')); await t.shot('1英文');
    // 第一次使用：開始管理、輸入名字、儲存。沒有寫說明時，自動產生的說明也是英文
    t.write('plan.txt', '1\n'); await t.open(); await dlg().getByText(say('開始管理「{0}」的版本？', '旅遊 手冊')).waitFor(); await dlg().getByRole('button', { name: say('開始管理') }).click(); await w.locator('.file').waitFor(); await w.click('#commit'); await dlg().getByText(say('你的名字是？')).waitFor(); await dlg().getByRole('textbox').first().fill('Ann'); await dlg().getByRole('button', { name: say('確定') }).click();
    await w.locator('.file').waitFor({ state: 'detached' }); assert.deepEqual(await t.titles(), ['Add plan.txt']);
    await t.page('history'); await t.find('today'); await w.locator('.commit', { hasText: 'plan.txt' }).waitFor();
    // 在設定裡切換：留在同一頁，打到一半的說明還在
    await t.page('save'); t.write('note.txt', '1\n'); await t.reload(1); await w.fill('#message', 'half'); await w.click('#settings'); await w.locator('#lang').selectOption('de'); await t.shot('2設定'); await dlg().getByRole('button', { name: say('套用#按鈕') }).click(); speaks('de'); await t.see(say('語言已改成{0}', 'Deutsch'));
    assert.equal(await w.inputValue('#message'), 'half'); assert.equal(t.settings().lang, 'de'); assert.equal(await w.locator('html').getAttribute('lang'), 'de'); assert.ok((await menus()).includes(say('編輯'))); await t.shot('3德文');
    // 核心的錯誤訊息、搜尋時日期的說法，也都是新的語言
    await w.evaluate(() => { call('createBranch', { name: '' }).catch(showError); }); await dlg().getByText(say('請輸入分支名稱。')).waitFor(); await w.keyboard.press('Escape'); await t.page('history'); await t.find('heute'); await w.locator('.commit', { hasText: 'plan.txt' }).waitFor();
    // 重新打開還是同一種語言；再換回繁體中文
    await t.app.close(); t = await start('Q', null, { again: t.root }); ({ w } = t); await t.see(say('選一個資料夾，開始管理版本')); await w.click('#settings'); await w.locator('#lang').selectOption('zh-TW'); await dlg().getByRole('button', { name: say('套用#按鈕') }).click(); await t.see('語言已改成繁體中文'); await t.see('選一個資料夾，開始管理版本'); assert.ok((await menus()).includes('編輯'));
    // 舊版升級上來的人沒有選過語言，維持繁體中文
    await t.app.close(); fs.writeFileSync(path.join(t.root, 'data/settings.json'), JSON.stringify({ identity: me, mode: 'full' })); t = await start('Q', null, { again: t.root }); ({ w } = t); await t.see('選一個資料夾，開始管理版本'); assert.equal(t.settings().lang, 'zh-TW');
    await t.end();
  },
  /** 兩種模式各跑一次 */
  async Word和Excel() { await office('J', 'simple'); },
  async Word和Excel完整模式() { await office('K', 'full'); },
  async 各種語言一() { await languages(1, 'simple'); },
  async 各種語言二() { await languages(2, 'simple'); },
  async 各種語言完整模式一() { await languages(1, 'full'); },
  async 各種語言完整模式二() { await languages(2, 'full'); },
  /** 從程式碼執行時，流程和正式的 App 一樣，只差在最後不會真的換掉 App。真的更換由 npm run test:update 測試 */
  async 標籤與搜尋() {
    const t = await start('N', { mode: 'simple' }); const { w } = t; const dlg = w.locator('dialog');
    const bare = path.join(t.root, '雲端.git'); await git.run(t.root, ['init', '-q', '--bare', '-b', 'main', bare]); const url = pathToFileURL(bare).href; const cloudTags = async () => (await git.run(bare, ['tag', '--list'])).stdout.trim();
    await git.initRepo(t.dir); await t.commit('第一次整理', { '企劃書.docx': plan('5,000 元，含住宿和車票', '小明'), '預算.xlsx': cost(1800), '流程.txt': '09:00 開場\n12:00 午餐\n' }, '2026-10-05');
    await t.commit('依照老師的意見修改\n\n要記得加上保險。', { '企劃書.docx': plan('5,800 元，含住宿、車票和保險', '小美') }, '2026-10-20'); await t.commit('調整單價', { '預算.xlsx': cost(2200, [['保險', 200, 40]]) }, '2026-11-02'); await t.commit('更新時間', { '流程.txt': '09:00 開場\n12:30 午餐\n', '照片/舞台.png': Buffer.from('89504e470d0a1a0a00', 'hex') }, '2026-11-03');
    await git.connectRemote(t.dir, { url }); await git.sync(t.dir, { identity: me }); const { dir: other } = await git.clone({ url, parent: t.root });
    // 從選單打開搜尋；加上標籤之後，用標籤就找得到
    await t.open(); await w.locator('#nav-save').waitFor(); await t.app.evaluate(({ Menu }) => Menu.getApplicationMenu().items.flatMap((m) => m.submenu.items).find((m) => m.label === '搜尋歷史紀錄…').click()); await w.locator('#find:focus').waitFor(); await w.getByRole('button', { name: '已同步' }).waitFor();
    await t.log('依照老師').click(); await t.b(/轉移到這個版本/); await t.see('已經變成「依照老師的意見修改」'); await w.evaluate(() => document.querySelector('.toast')?.remove()); await t.b(/加標籤/); await t.dlg('取消'); assert.equal(await w.locator('.toast').count(), 0); await t.b(/加標籤/); await w.getByRole('textbox', { name: '標籤名稱' }).fill('送審 版本'); await t.dlg(/加上標籤/); await t.see('已加上標籤「送審-版本」'); await t.b(/回到最新版本/); await t.see('已回到「main」的最新版本');
    assert.deepEqual(await t.find('送審'), ['依照老師的意見修改']); assert.deepEqual(await w.locator('.found .tag.on').allTextContents(), ['送審-版本']); assert.deepEqual(await t.find('送審 版本'), ['依照老師的意見修改']); await t.shot('1標籤');
    // 說明、改過的內容：點進去會打開那個檔案，並標出要找的字
    assert.deepEqual(await t.find('保險'), ['依照老師的意見修改', '調整單價']); await t.see('改過的內容'); await t.log('調整單價').click(); await w.locator('.sheet').first().waitFor(); assert.deepEqual(await t.marked(), ['保險']); await t.shot('2內容'); await t.small('搜尋');
    assert.deepEqual(await t.find('和車票'), ['依照老師的意見修改', '第一次整理']); await w.locator('.found .commit').first().click(); await w.locator('.ln.del').first().waitFor(); assert.deepEqual(await t.marked(), ['和車票']);
    // 數字、檔名、日期、是誰儲存的，都可以混在一起找
    for (const [q, want] of [['5800', ['依照老師的意見修改']], ['舞台', ['更新時間']], ['預算', ['調整單價', '第一次整理']], ['10/20', ['依照老師的意見修改']], ['11月 小華', ['更新時間', '調整單價']], ['10月 午餐', ['第一次整理']], ['沒有這種東西', []]]) assert.deepEqual(await t.find(q), want, q);
    await t.see('找不到「沒有這種東西」'); await t.shot('3找不到'); await t.b('清除搜尋'); await w.locator('#ref').waitFor(); assert.equal(await w.locator('.commit').count(), 4); assert.equal(await w.locator('.commit.on').count(), 1);
    // 只用鍵盤：Enter 打開第一個，Esc 回到路線圖
    await w.locator('#find').press('ControlOrMeta+a'); await w.keyboard.type('午餐'); await w.keyboard.press('Enter'); await w.waitForFunction(() => ui.found?.id === findId && ui.found.done); await w.keyboard.press('Enter'); await w.locator('.detail h2', { hasText: '更新時間' }).waitFor(); await w.locator('.ln.add').waitFor(); assert.deepEqual(await t.marked(), ['午餐', '午餐']); await w.keyboard.press('Escape'); await w.locator('#ref').waitFor(); assert.deepEqual(await t.marked(), []);
    // 用輸入法打到一半時，不會先搜尋，畫面自動更新也不會打斷
    const ime = await w.context().newCDPSession(w); await t.app.evaluate(({ BrowserWindow }) => { globalThis.blurs = 0; BrowserWindow.getAllWindows()[0].on('blur', () => { globalThis.blurs++; }); });
    for (let k = 0; k < 5; k++) { // 別組情境剛好打開視窗、搶走焦點時，系統會結束選字，這時重打一次
      await w.fill('#find', ''); await w.locator('#ref').waitFor(); await w.locator('#find').focus(); await t.app.evaluate(() => { globalThis.blurs = 0; }); // 先等上一次的搜尋清掉，選字時畫面不會更新
      await ime.send('Input.imeSetComposition', { text: 'ㄉㄢ', selectionStart: 2, selectionEnd: 2 }); await t.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send('focus')); await w.waitForTimeout(500);
      if (!(await t.app.evaluate(() => globalThis.blurs))) break;
    }
    assert.deepEqual(await w.evaluate(() => [document.getElementById('find').value, choosing(), !!document.getElementById('ref')]), ['ㄉㄢ', true, true]); await ime.send('Input.insertText', { text: '單價' }); await w.waitForFunction(() => ui.found?.id === findId && ui.found.done); assert.deepEqual(await w.locator('.found .commit-title').allTextContents(), ['調整單價', '第一次整理']); await w.keyboard.press('Escape');
    // 只看有標籤的版本；刪除標籤可以復原，同步後雲端也會刪除
    await w.locator('#ref').selectOption({ label: '有標籤的版本' }); await w.waitForFunction(() => document.querySelectorAll('.commit').length === 1); await t.page('cloud'); await t.see('個標籤等待更新'); await t.shot('4雲端'); await t.b(/立即同步/); await t.see('同步完成，標籤也更新了'); assert.equal(await cloudTags(), '送審-版本');
    await t.page('history'); await t.log('依照老師').click(); await t.b('刪除標籤 送審-版本'); await t.dlgSee('如果雲端上也有這個標籤，下次同步時會一起刪除。'); await t.shot('5刪除'); await t.small('刪除標籤'); await t.dlg('取消'); assert.equal((await t.state()).tags.length, 1);
    await t.b('刪除標籤 送審-版本'); await t.dlg(/刪除/); await t.see('已刪除標籤「送審-版本」'); assert.deepEqual((await t.state()).tags, []); await t.undo(); await t.see('已救回標籤「送審-版本」'); assert.equal((await t.state()).tags.length, 1); await w.getByRole('button', { name: '已同步' }).waitFor();
    await t.b('刪除標籤 送審-版本'); await t.dlg(/刪除/); await t.b(/^同步/); await t.see('同步完成，標籤也更新了'); assert.equal(await cloudTags(), '');
    // 別人加的標籤會下載回來；別人刪掉的，這裡也跟著刪除，還可以救回來
    await git.addTag(other, { name: '定稿', sha: (await git.getState(other)).head.sha, identity: me }); await git.sync(other, { identity: me }); await t.page('cloud'); await t.b(/立即同步/); await w.waitForFunction(() => repo.tags.some((x) => x.name === '定稿')); await git.deleteTag(other, { name: '定稿' }); await git.sync(other, { identity: me });
    await t.b(/立即同步/); await t.see('標籤「定稿」在雲端上已經刪除，這裡也一起刪除了'); await t.shot('6救回來'); await t.undo('救回來'); await t.see('已救回標籤「定稿」'); await t.page('history'); assert.deepEqual(await t.find('定稿'), ['更新時間']);
    // 在這裡刪過的標籤，又被別的電腦（例如還在用舊版的）傳上去：會再刪除一次，也可以救回來
    await t.b(/^同步/); await t.see('同步完成，標籤也更新了'); await git.sync(other, { identity: me }); const old = () => git.run(other, ['push', '-q', 'origin', '定稿:refs/tags/定稿']); await t.log('更新時間').click(); await t.b('刪除標籤 定稿'); await t.dlg(/刪除/); await t.b(/^同步/); await t.see('同步完成，標籤也更新了'); assert.equal(await cloudTags(), '');
    await old(); assert.equal(await cloudTags(), '定稿'); await t.b(/同步/); await t.see('標籤「定稿」又從別的電腦傳上雲端，已經再刪除一次'); assert.equal(await cloudTags(), ''); await t.shot('7再刪除'); await t.undo('救回來'); await t.see('已救回標籤「定稿」'); await t.b(/^同步/); await t.see('同步完成，標籤也更新了'); assert.equal(await cloudTags(), '定稿');
    // 雲端上已經有同名的標籤
    await git.addTag(other, { name: '決選', sha: (await git.getLog(other)).commits.at(-1).sha, identity: me }); await git.run(other, ['push', '-q', 'origin', '決選']); await t.b(/加標籤/); await w.getByRole('textbox', { name: '標籤名稱' }).fill('決選'); await t.dlg(/加上標籤/); await t.b(/^同步/); await t.see('同步完成。雲端上已經有同名的標籤「決選」，標示的是別的版本，所以這裡的沒有上傳'); await t.shot('8同名');
    await t.b(/同步/); await t.see('已經是最新的了'); assert.equal((await t.state()).tags.length, 2);
    await t.end();
  },
  async 標籤與搜尋完整模式() {
    const t = await start('O', { mode: 'full' }); const { w } = t; const dlg = w.locator('dialog');
    const bare = path.join(t.root, '遠端.git'); await git.run(t.root, ['init', '-q', '--bare', '-b', 'main', bare]); const url = pathToFileURL(bare).href; const cloudTags = async () => (await git.run(bare, ['tag', '--list'])).stdout.trim().split('\n');
    await git.initRepo(t.dir); const first = await t.commit('第一章', { '章.txt': '春天\n' }, '2026-09-01'); await git.createBranch(t.dir, { name: '試寫' }); const side = await t.commit('試寫結局', { '結局.txt': '下雪了\n' }, '2026-09-02'); await git.switchBranch(t.dir, { name: 'main' }); await t.commit('第二章', { '章.txt': '春天\n夏天\n' }, '2026-09-03');
    await git.addTag(t.dir, { name: '結局草稿', sha: side, identity: me }); await git.addTag(t.dir, { name: '初版', sha: first, identity: me }); await git.deleteBranch(t.dir, { name: '試寫', force: true }); await git.connectRemote(t.dir, { url }); await git.run(t.dir, ['push', '-q', 'origin', 'main', '--tags']);
    await t.open(); await t.page('history'); await t.log('第二章').waitFor();
    // 用版本代碼、內容找；從找到的版本看單一檔案的歷史，再回到路線圖
    assert.deepEqual(await t.find(first.slice(0, 7)), ['第一章']); assert.equal(await w.locator('.found .hash.on').count(), 1); assert.deepEqual(await t.find('夏天'), ['第二章']); await t.shot('1內容'); await t.small('搜尋'); await t.log('第二章').click(); await w.locator('.ln.add').waitFor(); assert.deepEqual(await t.marked(), ['夏天']);
    await t.menu('章.txt 的更多選項', /看這個檔案的歷史/); await t.see('的歷史'); await w.waitForFunction(() => document.querySelectorAll('.commit').length === 2); await t.b('看全部'); await w.locator('#find').waitFor(); assert.equal(await w.inputValue('#find'), '');
    assert.deepEqual(await t.find('下雪'), ['試寫結局']); await t.page('branches'); await t.menu('main 的更多選項', /看這個分支的歷史/); await w.waitForFunction(() => document.querySelector('#ref')?.value === 'main' && document.querySelectorAll('.commit').length === 2);
    // 只剩這個標籤還留著的版本：再確認一次才刪除，也可以復原
    await t.find('結局草稿'); await t.log('試寫結局').click(); await t.b('刪除標籤 結局草稿'); await t.dlg(/刪除/); await t.dlgSee('有版本會跟著消失'); await t.shot('2只剩標籤'); await t.small('只剩標籤'); await t.dlg('取消'); assert.equal((await t.state()).tags.length, 2);
    await t.b('刪除標籤 結局草稿'); await t.dlg(/刪除/); await t.dlg('還是要刪除'); await t.see('已刪除標籤「結局草稿」'); await w.waitForFunction(() => ui.found?.id === findId && ui.found.done && !ui.found.named.length); await t.undo(); await t.see('已救回標籤「結局草稿」'); await t.log('試寫結局').waitFor(); assert.deepEqual(await cloudTags(), ['初版', '結局草稿']);
    // 勾選時，遠端的標籤也一起刪除
    await t.find('初版'); await t.log('第一章').click(); await t.b('刪除標籤 初版'); await dlg.getByText('也從遠端刪除').click(); await t.shot('3遠端'); await t.small('刪除標籤'); await t.dlg(/刪除/); await t.see('已刪除標籤「初版」'); assert.deepEqual(await cloudTags(), ['結局草稿']); assert.deepEqual((await t.state()).tags.map((x) => x.name), ['結局草稿']);
    await t.end();
  },
  async 更新到新版本() {
    if (APP) return;
    const site = await serve({ seconds: 1 }); site.hold = true; let t = await start('L', { mode: 'simple' }, { update: site.url }); let { w } = t; const dlg = () => w.locator('dialog'); const { version } = require('../package.json');
    await git.initRepo(t.dir); await t.commit('初稿', { 'a.txt': '1\n' });
    // 打開時就會詢問。選「先不要」的話，提示會留在畫面上
    await t.dlgSee('有新版本 9.9.9'); await t.dlgSee(`你現在用的是 ${version} 版`); await t.shot('1詢問'); await dlg().getByText('這個版本改了什麼').click(); await t.dlgSee('檔案很多時，畫面不會再停住。'); assert.equal(await dlg().getByText('這一段不會顯示').count(), 0); await t.shot('2改了什麼'); await t.small('詢問');
    await t.dlg('先不要'); await w.locator('.welcome #update', { hasText: '有新版本 9.9.9' }).waitFor(); await t.shot('3開始畫面'); assert.equal(t.settings().update.later.version, '9.9.9'); assert.equal(t.settings().updates, undefined);
    // 想更新時再按提示；下載時照常使用
    await t.open(); await w.locator('.side #update').click(); await dlg().getByText('以後有新版本時自動更新').click(); await t.dlg('更新'); await w.locator('#update', { hasText: /正在下載新版 \d+%/ }).waitFor(); await t.shot('4下載中'); await t.small('下載中');
    await w.click('#update'); await t.dlgSee('下載時可以繼續使用'); await t.dlg('繼續下載'); t.write('a.txt', '2\n'); await t.save('下載時存的版本'); t.write('a.txt', '3\n'); await t.reload(1);
    // 正在打字時不會跳出來打斷
    await w.fill('#message', '打到一半'); site.hold = false; await w.locator('#update', { hasText: '新版本準備好了' }).waitFor(); await w.waitForTimeout(2000); assert.equal(await dlg().count(), 0); await w.click('#update'); await t.dlgSee('新版本 9.9.9 準備好了'); await t.shot('5準備好了'); await t.small('準備好了');
    await t.dlg('下次打開時再更新'); await w.locator('#update', { hasText: '新版本準備好了' }).waitFor(); assert.equal(t.settings().updates, 'auto'); for (const h of site.seen) assert.deepEqual([h.cookie, h['user-agent']], [undefined, 'VersionHelper']);
    await t.app.evaluate(({ app }) => { app.relaunch = () => {}; }); await w.click('#update'); const closed = t.app.waitForEvent('close'); await t.dlg('重新開啟並更新'); await closed; assert.deepEqual(t.problems, []); assert.deepEqual(t.settings().update.back, { dir: t.dir, message: '打到一半' });
    // 更新完：回到同一個專案，打到一半的說明還在；之後改成自動下載，不會再跳出詢問
    t = await start('L', null, { update: site.url, again: t.root }); ({ w } = t); await t.see(`已更新到 ${version} 版`); await w.waitForFunction(() => document.querySelector('#message')?.value === '打到一半'); assert.equal(await w.locator('#project').textContent(), '旅遊 手冊'); await t.shot('6更新完');
    await w.locator('#update', { hasText: '新版本準備好了' }).waitFor(); await w.waitForTimeout(300); assert.equal(await dlg().count(), 0); assert.equal(t.settings().update.back, undefined); await t.end(); site.close();
  },
  async 更新的設定和例外() {
    if (APP) return;
    const site = await serve({ seconds: 1 }); const t = await start('M', { mode: 'full', update: { tried: '9.9.9' } }, { update: site.url }); const { w } = t; const dlg = w.locator('dialog'); const notice = (text) => w.locator('#update', { hasText: text }).waitFor(); const { version } = require('../package.json');
    await git.initRepo(t.dir); await t.commit('初稿', { 'a.txt': '1\n' }); const settings = async () => { await w.click('#settings'); await t.dlgSee('使用模式'); }; const row = dlg.locator('.setting').nth(1);
    // 上次沒有換成功：請使用者自己下載
    await t.dlgSee('上次自動更新沒有成功'); await t.shot('1請自己下載'); await t.small('請自己下載'); await t.dlg('打開下載頁'); assert.equal(await t.app.evaluate(() => globalThis.opened), encodeURI('https://github.com/boatman3132/version-helper-for-git#下載'));
    // 設定：看新版本、不要檢查
    await t.open(); await settings(); await t.dlgSee(`目前是 ${version} 版，有新版本 9.9.9`); await t.dlg('看看新版本'); await t.dlgSee('上次自動更新沒有成功'); await t.dlg('先不要');
    await settings(); await dlg.locator('#prefer').selectOption('off'); await dlg.locator('#prefer').scrollIntoViewIfNeeded(); await t.shot('2設定'); await t.small('設定'); await t.dlg('套用'); await t.see('不會再檢查有沒有新版本'); await w.locator('#update').waitFor({ state: 'detached' }); assert.equal(t.settings().updates, 'off');
    // 自己按「檢查更新」：已經是最新的、沒有回應、有新版本
    site.publish('0.0.1'); await settings(); await t.dlg('檢查更新'); await t.dlgSee(`${version} 已經是最新的版本`); site.status = 503; await t.dlg('檢查更新'); await t.dlgSee('GitHub 現在沒有回應，請過一陣子再試一次。'); await t.shot('3沒有回應'); site.status = 200; site.publish('9.9.10'); await t.dlg('檢查更新'); await row.getByText('有新版本 9.9.10').waitFor();
    // 下載到一半斷線，再試一次時取消
    await t.dlg('看看新版本'); await t.dlgSee('要讓 App 自動更新嗎？'); site.cut = 1e6; await t.dlg('更新'); await notice('更新沒有完成'); await w.click('#update'); await t.dlgSee('下載到一半就斷線了'); await t.shot('4斷線'); site.cut = Infinity; site.hold = true; await t.dlg('再試一次'); await notice(/正在下載/); await w.click('#update'); await t.dlg('取消下載'); await notice('有新版本 9.9.10'); assert.equal(await dlg.count(), 0);
    // 下載好的時候沒有在忙，就會主動通知；一直在動滑鼠的話，等停下來才會跳出來
    await w.click('#update'); await t.dlg('更新'); await notice(/正在下載新版/); site.hold = false; for (let i = 0; i < 25; i++) { await w.mouse.move(600 + i, 300); await w.waitForTimeout(80); } await notice('新版本準備好了'); assert.equal(await dlg.count(), 0); await t.dlgSee('新版本 9.9.10 準備好了'); await t.dlg('下次打開時再更新'); await notice('新版本準備好了');
    await settings(); assert.equal(await dlg.locator('#prefer').inputValue(), 'off'); await dlg.locator('#prefer').selectOption('ask'); await dlg.getByText('簡單模式', { exact: true }).click(); await t.dlg('套用'); await t.see('已切換到簡單模式，有新版本時會先問你'); await notice('新版本準備好了'); await t.end(); site.close();
  },
  async 暫存區與暫時收起() {
    const t = await start('E', { mode: 'full' }); const { w } = t;
    const text = (a, z) => `${a}\n${'相同的一行\n'.repeat(12)}${z}\n`;
    await git.initRepo(t.dir); await t.commit('初稿', { '文案.txt': text('開頭', '結尾'), '章節/一.txt': '一\n' });
    t.write('文案.txt', text('新開頭', '新結尾')); t.write('章節/一.txt', '改過\n'); t.write('草稿.txt', '新的\n'); await t.open(); await w.locator('.zone.unstaged .file').nth(2).waitFor();
    assert.equal(await w.locator('#commit').isDisabled(), true);
    // 逐段加入
    await w.locator('.zone.unstaged .file-main', { hasText: '文案.txt' }).click(); await w.getByRole('button', { name: /加入這一段/ }).nth(1).click(); await w.locator('.zone.staged .file').waitFor(); await t.shot('1逐段'); await t.small('提交');
    assert.equal((await git.run(t.dir, ['show', ':文案.txt'])).stdout, text('開頭', '新結尾'));
    await t.b('加入 草稿.txt'); await w.locator('.zone.staged .file').nth(1).waitFor(); await t.b('移出 草稿.txt'); await w.locator('.zone.staged .file').nth(1).waitFor({ state: 'detached' });
    await w.fill('#message', '只改結尾'); await w.click('#commit'); await t.see('已提交 1 個檔案'); assert.equal((await git.run(t.dir, ['show', 'HEAD:文案.txt'])).stdout, text('開頭', '新結尾'));
    // 復原提交，再提交一次，接著併入上一個提交
    await t.undo(); await t.see('已復原，檔案都還在暫存區'); assert.equal(await w.inputValue('#message'), '只改結尾'); await w.click('#commit'); await t.see('已提交 1 個檔案');
    await w.getByRole('button', { name: '全部加入' }).click(); await w.locator('.zone.staged .file').nth(2).waitFor(); await w.locator('#amend').check(); await w.waitForFunction(() => document.querySelector('#message').value === '只改結尾'); await w.fill('#message', '改開頭和結尾'); await t.shot('2併入'); await w.click('#commit'); await t.see('已修改上一個提交');
    assert.deepEqual(await t.titles(), ['改開頭和結尾', '初稿']); await t.see('所有修改都已經提交');
    // 暫時收起，從提示放回來，再收起來刪除、復原
    t.write('文案.txt', text('做到一半', '新結尾')); t.write('新檔.txt', 'n\n'); await t.reload(2); await t.menu('未暫存修改的更多選項', /暫時收起所有修改/); await w.fill('#stash-name', '封面改到一半'); await t.shot('3收起'); await t.dlg(/收起來/); await t.see('已收起 2 個檔案的修改'); assert.equal(t.has('新檔.txt'), false); assert.equal(t.read('文案.txt'), text('新開頭', '新結尾'));
    await t.undo('放回來'); await t.see('已放回收起的修改'); assert.equal(t.has('新檔.txt'), true); assert.equal((await t.state({ full: true })).stashes.length, 0);
    await t.page('stash'); await w.click('#stash-now'); await t.dlg(/收起來/); await t.see('更新 文案.txt、新檔.txt'); await w.locator('.changed .file-main', { hasText: '新檔.txt' }).click(); await w.locator('.changed-diff .ln').waitFor(); await t.shot('4收起清單');
    await t.b(/^刪除/); await t.dlg(/刪除/); await t.see('沒有暫時收起的修改'); await t.undo(); await t.see('已救回來了'); await t.b(/放回來，並保留這一份/); await t.see('清單裡也還留著一份'); assert.equal(t.has('新檔.txt'), true);
    // 放棄未暫存的修改，內容會進垃圾桶
    await t.menu('文案.txt 的更多選項', /放棄這個檔案未暫存的修改/); await t.dlg(/放棄修改/); await t.see('已放棄 1 個檔案的修改'); assert.equal(t.read('文案.txt'), text('新開頭', '新結尾')); assert.equal(fs.readdirSync(path.join(t.root, 'trash')).length, 1);
    // 切換分支時還有修改：可以先收起來
    await git.run(t.dir, ['branch', '草稿', 'HEAD~1']); t.write('文案.txt', text('又改', '新結尾')); await t.reload(2); await w.click('#station'); await w.getByRole('menuitem', { name: '草稿' }).click(); await t.dlgSee('有 1 個檔案的修改還沒提交'); await t.shot('5先處理'); await t.dlg(/暫時收起/); await t.see('已切換到「草稿」'); assert.equal(t.has('新檔.txt'), true); assert.equal(t.read('文案.txt'), text('開頭', '結尾'));
    // 在另一個分支放回來會衝突，選好之後完成
    await t.page('stash'); await t.b(/^放回來 /); await t.see('選擇要保留哪一份'); await t.see('「草稿」和'); await t.shot('6放回衝突'); await w.locator('.option.theirs').first().click(); if (await w.locator('.option.theirs').count() > 1) await w.locator('.option.theirs').nth(1).click(); await w.click('#apply'); await t.see('都選好了'); await w.click('#finish'); await t.see('放回完成'); assert.match(t.read('文案.txt'), /^又改/);
    await t.end();
  },
  async 歷史的進階操作() {
    const t = await start('F', { mode: 'full' }); const { w } = t;
    await git.initRepo(t.dir); await t.commit('第一章', { '章.txt': '一\n' }); await t.commit('第二章', { '章.txt': '一\n二\n' }); await t.commit('加封面', { '封面.txt': 'c\n' }); await t.commit('第三章', { '章.txt': '一\n二\n三\n' });
    await git.createBranch(t.dir, { name: '草稿' }); const idea = await t.commit('草稿的點子', { '點子.txt': 'i\n' }); await git.switchBranch(t.dir, { name: 'main' });
    await t.open(); await t.page('history'); await t.log('草稿的點子').click(); await t.b(/套用到「main」/); await t.see('已把「草稿的點子」套用到「main」'); assert.equal(t.has('點子.txt'), true); await t.shot('1套用');
    await t.undo(); await t.see('已復原'); assert.equal(t.has('點子.txt'), false);
    // 抵銷
    await t.log('加封面').click(); await t.b(/抵銷這個提交/); await t.dlg(/抵銷/); await t.see('已抵銷「加封面」'); assert.equal(t.has('封面.txt'), false); assert.equal((await t.titles())[0], '抵銷「加封面」');
    // 整理提交：把抵銷的那一個移除、第三章併入第二章之前先移到它旁邊、改說明
    await t.log('第二章').click(); await t.b(/從這裡開始整理提交/); await t.dlgSee('整理 4 個提交'); const step = (n) => w.locator('.step').nth(n);
    await step(0).locator('select').selectOption('drop'); await w.getByRole('button', { name: '第 2 個往下移' }).click(); await step(2).locator('select').selectOption('squash'); await step(3).locator('input').fill('第二、三章'); await t.shot('2整理'); await t.small('整理'); await t.dlg(/開始整理/); await t.see('整理完成');
    assert.deepEqual(await t.titles(), ['加封面', '第二、三章', '第一章']); assert.equal(t.read('章.txt'), '一\n二\n三\n'); assert.equal(t.has('封面.txt'), true);
    // 退回：三種方式
    await t.log('第一章').click(); await t.b(/退回到這裡/); await t.dlgSee('後面的 2 個提交會離開這個分支'); await t.shot('3退回'); await t.dlg(/退回/); await t.see('「main」已移到「第一章」'); let s = await t.state({ full: true }); assert.deepEqual(s.files.map((f) => [f.path, f.staged]), [['封面.txt', null], ['章.txt', null]]); assert.equal(t.read('章.txt'), '一\n二\n三\n');
    await t.undo(); await t.see('已復原'); assert.equal((await t.state({ full: true })).files.length, 0);
    await t.log('第一章').click(); await t.b(/退回到這裡/); await w.locator('dialog').getByText('檔案也變回當時的樣子').click(); await t.dlg(/退回/); await t.see('「main」已移到「第一章」'); assert.equal(t.read('章.txt'), '一\n');
    // 從操作紀錄把提交找回來
    await t.page('reflog'); await t.log('加封面').click(); await t.see('這個版本改了 1 個檔案'); await t.shot('4操作紀錄'); await t.small('操作紀錄'); await t.b(/從這裡建立分支/); await w.getByRole('textbox', { name: '分支名稱' }).fill('救回'); await t.dlg(/建立並切換過去/); await t.see('已建立並切換到「救回」'); assert.equal(t.read('章.txt'), '一\n二\n三\n');
    // 逐行追溯，跳到提交；單一檔案的歷史
    await t.page('history'); await t.log('第二、三章').click(); await t.menu('章.txt 的更多選項', /逐行看是誰改的/); await t.dlgSee('每一行是誰改的'); assert.equal(await w.locator('.bl').count(), 3); await t.shot('5逐行'); await w.locator('button.bl-who', { hasText: '第一章' }).click(); await w.locator('.detail h2', { hasText: '第一章' }).waitFor();
    await t.menu('章.txt 的更多選項', /看這個檔案的歷史/); await t.see('的歷史'); await w.waitForFunction(() => document.querySelectorAll('.commit').length === 2); await t.shot('6檔案歷史'); await t.b('看全部'); await w.waitForFunction(() => document.querySelectorAll('.commit').length > 2);
    // 合併並壓成一個提交
    await t.page('branches'); await w.locator('#from').selectOption('草稿'); await w.locator('#into').selectOption('main'); await w.locator('#style').selectOption('squash'); await w.locator('#merge:not([disabled])').click(); await t.see('已把「草稿」合併到「main」'); s = await t.state(); assert.equal(s.head.isMerge, false); assert.match(s.head.subject, /壓成一個提交/); assert.equal(t.has('點子.txt'), true); assert.notEqual(s.head.sha, idea);
    await t.end();
  },
  async 重排與遠端() {
    const t = await start('G', { mode: 'full' }); const { w } = t; const x = (m) => `頭\n1\n2\n3\n${m}\n5\n6\n7\n尾\n`;
    const bare = path.join(t.root, '遠端.git'); await git.run(t.root, ['init', '-q', '--bare', '-b', 'main', bare]); const url = pathToFileURL(bare).href;
    await git.initRepo(t.dir); await t.commit('初稿', { 'a.txt': x('原文') }); await git.createBranch(t.dir, { name: '草稿' }); await t.commit('草稿一', { 'a.txt': x('草稿一') }); await t.commit('草稿二', { 'a.txt': x('草稿二'), 'b.txt': 'b\n' }); await git.switchBranch(t.dir, { name: 'main' }); await t.commit('主線改', { 'a.txt': x('主線') });
    // 重排：連續兩次衝突，先取消一次再重來
    await t.open(); await t.page('branches'); await t.see('其中 1 個檔案兩邊都改過'); await w.click('#join-rebase'); await t.see('會把「草稿」的 2 個提交'); await t.see('可能有 1 個檔案需要你選擇'); await t.shot('1重排');
    await w.click('#rebase'); await t.see('第 1 個提交，共 2 個'); await t.see('正在重排分支'); await w.locator('.option.ours').waitFor(); await t.shot('2重排衝突'); await t.b(/取消重排，回到原本的樣子/); await t.dlg(/取消重排/); await t.see('已取消重排'); assert.equal((await t.state()).branch, 'main');
    await t.page('branches'); await w.locator('#rebase:not([disabled])').click(); await t.see('第 1 個提交，共 2 個'); await w.locator('.option.ours').click(); await w.locator('.choice .link').click(); await w.click('#apply'); await t.see('都選好了'); await w.click('#finish');
    await t.see('第 2 個提交，共 2 個'); await w.locator('.option.theirs').waitFor(); assert.equal(await w.locator('.option.picked').count(), 0); await w.locator('.option.theirs').click(); await w.click('#apply'); await t.see('都選好了'); await w.click('#finish'); await t.see('重排完成');
    assert.deepEqual(await t.titles(), ['草稿二', '草稿一', '主線改', '初稿']); assert.equal(t.read('a.txt'), x('草稿二'));
    // 加入遠端並推送
    await t.page('remote'); await t.b(/貼上網址/); await w.getByRole('textbox', { name: '專案網址' }).fill(url); await t.dlg(/加入/); await t.see('已加入遠端'); await t.see('「草稿」還沒有推送過'); await w.click('#push'); await t.see('已推送 4 個提交到 origin/草稿'); await t.see('和遠端一致'); await t.shot('3遠端');
    // 別人推送了新內容：抓取後看到差異，推送被拒絕，拉取時選擇重排
    const { dir: other } = await git.clone({ url, parent: t.root }); await git.getCloudBranch(other, { name: '草稿' }); fs.writeFileSync(path.join(other, '他.txt'), 't'); await git.commit(other, { message: '他的', identity: me }); await core.push(other, {});
    await t.commit('我的', { '我.txt': 'm\n' }); await t.reload(); await w.click('#push'); await t.dlgSee('遠端有你這裡沒有的提交'); await t.shot('4推送被拒'); await t.small('推送'); await t.dlg(/先拉取/); await t.dlgSee('兩邊都有新的提交'); await t.dlg(/重排/); await t.see('已拉取 1 個提交'); assert.deepEqual((await t.titles()).slice(0, 2), ['我的', '他的']); await w.click('#push'); await t.see('已推送 1 個提交');
    // 修改已推送的提交，要強制推送
    await t.page('save'); await w.locator('#amend').check(); await w.waitForFunction(() => document.querySelector('#message').value === '我的'); await w.fill('#message', '我的（改）'); await w.click('#commit'); await t.dlgSee('已經推送過了'); await t.dlg(/還是要修改/); await t.see('已修改上一個提交'); await w.click('#push'); await t.dlg(/強制推送…/); await t.dlg(/強制推送/); await t.see('已推送 1 個提交到 origin/草稿'); assert.equal((await git.run(bare, ['log', '-1', '--format=%s', '草稿'])).stdout.trim(), '我的（改）');
    // 分支頁：推送 main、刪除遠端分支
    await t.page('branches'); await t.menu('main 的更多選項', /推送這個分支/); await t.see('origin/main'); await t.shot('5分支頁'); await t.small('分支頁'); await t.menu('origin/草稿 的更多選項', /刪除遠端的這個分支/); await t.dlg(/從遠端刪除/); await t.see('已刪除 origin/草稿'); await t.see('遠端已刪除'); assert.equal((await git.run(bare, ['branch', '--list'])).stdout.includes('草稿'), false);
    await w.click('#fetch'); await t.see('抓取完成'); await t.end();
  },
};

(async () => {
  // 登入元件必須真的能執行，而且 git 找得到它（用不存在的網站，不會讀到任何真實帳號）
  const gitHome = APP ? path.join(APP, WIN ? '../resources/git' : '../../Resources/git') : path.join(__dirname, '../node_modules/dugite/git');
  const gcm = require('node:child_process').spawnSync(path.join(gitHome, WIN ? 'ucrt64/bin/git-credential-manager.exe' : 'libexec/git-core/git-credential-manager'), ['--version'], { encoding: 'utf8' });
  assert.match(gcm.stdout, /^\d+\.\d+/, `登入元件無法執行：${gcm.stderr}`);
  console.log('✔ 登入元件', gcm.stdout.split('+')[0].trim());
  const names = Object.keys(flows).filter((n) => !ONLY || n.includes(ONLY));
  const line = [...names]; const done = {};
  /** 一組做完再換下一組 */
  const worker = async () => {
    for (let n; (n = line.shift());) {
      const began = Date.now(); let timer;
      const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`超過 ${LIMIT} 秒，已走到結尾：${[...ended]}`)), LIMIT * 1000); });
      [done[n]] = await Promise.allSettled([Promise.race([flows[n](), late])]);
      clearTimeout(timer);
      if (done[n].status === 'fulfilled') console.log(`✔ ${n}（${Math.round((Date.now() - began) / 1000)} 秒）`);
      else console.log(`✘ ${n}`, done[n].reason?.stack?.split('\n').filter((l) => !/node_modules/.test(l)).slice(0, 14).join('\n') ?? '');
    }
  };
  await Promise.all(Array.from({ length: Number(process.env.JOBS) || names.length }, worker));
  const res = names.map((n) => done[n]);
  for (const [n, w] of Object.entries(live)) { // 沒有走完的，列出最後看到的提示和對話框
    if (ended.has(n)) continue;
    const last = await Promise.race([w.locator('.toast, dialog').allTextContents(), new Promise((r) => { setTimeout(r, 3000, []); })]).catch(() => []); if (last.length) console.log(`  ${n} 最後的提示：${last.join(' ／ ').replace(/\s+/g, ' ').slice(0, 500)}`);
  }
  if (SHOTS && res.some((r) => r.status === 'rejected')) await Promise.all(Object.entries(live).map(([n, w]) => w.screenshot({ path: path.join(SHOTS, `${n}-失敗.png`), timeout: 2000 }).catch(() => {})));
  process.exit(res.some((r) => r.status === 'rejected') ? 1 : 0);
})();
