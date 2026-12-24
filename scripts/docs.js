'use strict';
/**
 * 產生給使用者看的文件：npm run docs
 * 1. 照著 docs/guide.md 的步驟操作真正的 App，拍下標了編號的畫面；步驟或按鈕名稱和 App 不符時會直接失敗
 * 2. 把 docs/guide.md 排版成 PDF
 */
const { _electron } = require('playwright-core');
const { marked } = require('marked');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { git, project, home } = require('../test/helpers');
const { docx, xlsx } = require('../test/office-files');
const { pdf: pdfFile, layout } = require('../test/pdf-files');
const { serve } = require('../test/fake-release');
const root = path.join(__dirname, '..');
const docs = path.join(root, 'docs');
const PDF = '版本小幫手-使用說明書.pdf';
const who = { name: '小華', email: '' };
const plan = ['第一天 台北出發，中午到花蓮', '第二天 太魯閣步道', '第三天 台東看日出'];

/** 用指定的日期儲存版本，讓歷史看起來像用了好幾天 */
function diary(p) {
  let day = 0; const mail = 'user@version-helper.invalid'; // 沒填電子郵件時，App 用的就是這個
  return async (message, files) => {
    for (const [f, c] of Object.entries(files)) await p.write(f, c);
    const at = new Date(Date.now() - (9 - day++) * 86400e3 - (day * 37 % 50) * 60e3).toISOString();
    await git.run(p.dir, ['add', '-A']);
    await git.run(p.dir, ['commit', '-q', '-m', message], { env: { GIT_AUTHOR_NAME: who.name, GIT_AUTHOR_EMAIL: mail, GIT_COMMITTER_NAME: who.name, GIT_COMMITTER_EMAIL: mail, GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at } });
  };
}

async function launch(p, { identity, size, update = '' }) {
  const data = path.join(p.root, 'data');
  fs.mkdirSync(data);
  fs.writeFileSync(path.join(data, 'settings.json'), JSON.stringify({ lang: 'zh-TW', identity }));
  const env = { ...process.env, HOME: home, GIT_SIMPLE_UPDATE: update }; delete env.ELECTRON_RUN_AS_NODE;
  const app = await _electron.launch({ args: ['.', `--user-data-dir=${data}`, '--force-device-scale-factor=2'], cwd: root, env });
  const w = await app.firstWindow(); w.setDefaultTimeout(5000);
  await app.evaluate(({ dialog, shell, BrowserWindow }, o) => {
    const f = process.getBuiltinModule('node:fs');
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [o.dir] });
    shell.trashItem = async (x) => { f.mkdirSync(o.bin, { recursive: true }); f.renameSync(x, `${o.bin}/${Date.now()}`); }; // 不要動到真正的垃圾桶
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: o.copy });
    const win = BrowserWindow.getAllWindows()[0]; win.setMinimumSize(900, 440); win.setContentSize(...o.size);
  }, { dir: p.dir, bin: path.join(p.root, 'bin'), copy: path.join(p.root, '另存的檔案.txt'), size });
  await w.waitForFunction((x) => innerWidth === x, size[0]);
  const button = (name, scope = w) => scope.getByRole('button', { name }).first();
  return {
    app, w, button,
    press: (name, scope) => button(name, scope).click(),
    dialog: () => w.locator('dialog'),
    page: (id) => w.click(`#nav-${id}`),
    see: (text) => w.getByText(text).first().waitFor(),
    refresh: () => w.evaluate(() => refresh()),
    /** marks：[編號或 null, 要框起來的地方, 編號的位置：side 左邊外側、corner 左上角、right 右上角、low 右下角]；crop：只拍 [左, 上, 右, 下] 或某個元素的周圍 */
    shot: async (file, marks = [], crop = [0, 0, ...size]) => {
      const alone = !Array.isArray(crop); // 只拍對話框時，背景留白比較清楚
      await w.evaluate((hide) => { document.querySelectorAll('.toast').forEach((e) => e.remove()); document.activeElement?.blur(); document.documentElement.style.pointerEvents = 'none'; document.getElementById('app').style.visibility = hide ? 'hidden' : ''; }, alone);
      await w.mouse.move(size[0] / 2, size[1] - 4); await w.waitForTimeout(250);
      /** 符合的元素不只一個時，框住全部 */
      const area = async (target) => {
        const all = []; for (const e of await target.all()) all.push(await e.boundingBox());
        assert.ok(all.length, `${file}：找不到要標示的地方`);
        const l = Math.min(...all.map((b) => b.x)); const t = Math.min(...all.map((b) => b.y));
        return { x: l, y: t, width: Math.max(...all.map((b) => b.x + b.width)) - l, height: Math.max(...all.map((b) => b.y + b.height)) - t };
      };
      const boxes = [];
      for (const [n, target, at = 'side'] of marks) boxes.push({ n, at, ...(await area(target)) });
      if (alone) { const a = await area(crop); crop = [a.x - 16, a.y - 16, a.x + a.width + 16, a.y + a.height + 16]; }
      const clip = { x: crop[0], y: crop[1], width: crop[2] - crop[0], height: crop[3] - crop[1] };
      if (marks.length) await w.evaluate(({ list, c }) => {
        const box = (css) => Object.assign(document.createElement('div'), { style: `position:absolute;box-sizing:border-box;${css}` });
        const top = box('position:fixed;inset:0;width:100vw;height:100vh;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none');
        top.id = 'marks'; top.popover = 'manual'; // 對話框在最上層，標記要疊在它上面
        for (const b of list) {
          top.append(box(`left:${b.x - 5}px;top:${b.y - 5}px;width:${b.width + 10}px;height:${b.height + 10}px;border:3px solid #e8590c;border-radius:12px`));
          if (b.n == null) continue;
          const [cx, cy] = { side: [b.x - 20, b.y + b.height / 2], corner: [b.x - 4, b.y - 4], right: [b.x + b.width + 4, b.y - 4], low: [b.x + b.width + 4, b.y + b.height + 3] }[b.at];
          const dot = box(`left:${cx - 14}px;top:${cy - 14}px;width:28px;height:28px;border-radius:50%;background:#e8590c;color:#fff;font:700 16px/28px system-ui;text-align:center;box-shadow:0 0 0 2.5px #fff`);
          dot.textContent = b.n; top.append(dot);
        }
        top.append(box(`left:${c.x}px;top:${c.y}px;width:${c.width}px;height:${c.height}px;border:1px solid #ccd3da`));
        document.body.append(top); top.showPopover();
      }, { list: boxes, c: clip });
      await w.screenshot({ path: path.join(docs, file), clip });
      await w.evaluate(() => { document.getElementById('marks')?.remove(); document.documentElement.style.pointerEvents = ''; document.getElementById('app').style.visibility = ''; });
    },
    close: async () => { await app.close(); await p.done(); },
  };
}

/** README 的三張畫面 */
async function readme() {
  const p = await project('花東旅遊手冊');
  await git.initRepo(p.dir);
  const save = diary(p);
  await save('開始寫旅遊手冊', { '行程.txt': `${plan[0]}\n`, '封面.txt': '花東三日\n' });
  await save('排好三天的行程', { '行程.txt': `${plan.join('\n')}\n` });
  await save('加上預算表', { '預算.txt': '車票 1,200\n住宿 3,600\n' });
  await git.createBranch(p.dir, { name: '新封面' });
  await save('試試看手繪風格的封面', { '封面.txt': '花東三日・手繪版\n' });
  await save('封面加上地圖', { '封面.txt': '花東三日・手繪版\n附地圖\n' });
  await git.switchBranch(p.dir, { name: 'main' });
  await save('第二天改成泛舟', { '行程.txt': `${plan[0]}\n第二天 秀姑巒溪泛舟\n${plan[2]}\n` });
  await git.addTag(p.dir, { name: '給同學看的版本', sha: (await git.getState(p.dir)).head.sha, identity: who });
  await save('補上集合時間', { '集合.txt': '早上 7:30 台北車站東三門\n' });
  await p.write('行程.txt', `${plan[0]}\n第二天 秀姑巒溪泛舟，下午自由活動\n${plan[2]}\n第四天 搭火車回台北\n`);
  await p.write('預算.txt', '車票 1,200\n住宿 3,600\n泛舟 850\n');
  const t = await launch(p, { identity: who, size: [1120, 700] });
  const shot = async (name, crop) => { await t.shot(`${name}.png`, [], crop); execFileSync('sips', ['--resampleWidth', '1680', path.join(docs, `${name}.png`)], { stdio: 'ignore' }); };
  await t.press('選擇資料夾'); await t.see('秀姑巒溪泛舟，下午自由活動'); await shot('save');
  await t.page('history'); await t.w.locator('.commit', { hasText: '第二天改成泛舟' }).first().click(); await t.see('這個版本改了 1 個檔案'); await shot('history');
  await t.press('設定'); await t.dialog().getByText('使用模式').waitFor();
  const tall = await t.dialog().evaluate((e) => e.scrollHeight + 62); await t.app.evaluate(({ BrowserWindow }, y) => BrowserWindow.getAllWindows()[0].setContentSize(1120, y), tall); await t.w.waitForFunction((y) => innerHeight === y, tall); // 視窗拉高，才看得到全部的設定
  await shot('modes', [0, 0, 1120, tall]);
  await t.close();
}

const SIZE = [960, 560];

/** 說明書第 3、4 章：第一次使用 */
async function firstUse() {
  const SIZE = [960, 480];
  const p = await project('花東旅遊手冊');
  await p.write('行程.txt', `${plan.join('\n')}\n`); await p.write('封面.txt', '花東三日\n'); await p.write('預算.txt', '車票 1,200\n住宿 3,600\n');
  const t = await launch(p, { size: SIZE });
  const { w } = t;
  await t.button('從雲端下載專案').waitFor();
  await t.shot('guide/start.png', [[null, w.locator('.drop')]], [0, 50, 960, 440]);
  await t.press('選擇資料夾');
  await t.shot('guide/begin.png', [[null, t.button('開始管理', t.dialog())]], t.dialog());
  await t.press('開始管理', t.dialog());
  await w.fill('#message', '開始寫旅遊手冊');
  await t.shot('guide/first.png', [[1, w.locator('.files .file')], [2, w.locator('#message')], [3, t.button('儲存這個版本')]]);
  await t.press('儲存這個版本');
  await t.dialog().getByText('你的名字是？').waitFor(); await t.dialog().getByLabel('名字').fill(who.name); await t.press('確定', t.dialog());
  await t.see('已儲存 3 個檔案的版本'); await t.see('所有修改都已經儲存');
  await p.write('行程.txt', `${plan[0]}\n第二天 秀姑巒溪泛舟\n${plan[2]}\n第四天 搭火車回台北\n`); await p.write('預算.txt', '車票 1,200\n住宿 3,600\n泛舟 850\n');
  await t.refresh(); await w.locator('.file', { hasText: '行程.txt' }).locator('.file-main').click(); await t.see('秀姑巒溪泛舟');
  await w.fill('#message', '第二天改成泛舟');
  await t.shot('guide/save.png', [[1, w.locator('.files .file')], [2, w.locator('.diff')], [3, w.locator('#message')], [4, t.button('儲存這個版本')]]);
  await t.press('儲存這個版本'); await t.see('已儲存 2 個檔案的版本');
  // 常見問題：換回簡單模式；名字填錯了，改好之後把最新的版本收回再存一次
  await t.press('設定'); await t.dialog().getByText('簡單模式').first().waitFor(); await t.dialog().getByText('完整 Git 模式').waitFor();
  await t.dialog().getByLabel('你的名字').fill('小花'); await t.press('套用', t.dialog()); await t.see('名字已改成「小花」');
  await t.page('history'); await w.locator('.commit').first().click(); await t.press('取消這次提交'); await t.press('取消提交', t.dialog()); await t.see('已取消，檔案內容都還在');
  await t.press('儲存這個版本'); await t.see('已儲存 2 個檔案的版本'); assert.deepEqual((await git.run(p.dir, ['log', '--format=%an'])).stdout.trim().split('\n'), ['小花', who.name]);
  await t.w.click('#project'); await w.getByRole('menuitem', { name: '回到開始畫面' }).click(); await t.see('最近開啟');
  await t.close();
}

/** 說明書第 4 章：Word、Excel 和 PDF 改了哪裡 */
async function office() {
  const p = await project('花東旅遊手冊');
  await git.initRepo(p.dir);
  const text = (fee, ...more) => docx(['花東三日旅遊企劃書', '集合：早上 7:30，台北車站東三門。', `費用：每人 ${fee}。`, ...more]);
  const cost = (...items) => {
    const sum = (r) => ({ f: `B${r}*C${r}`, v: items[r - 2][1] * 30, as: '#,##0' });
    return xlsx({ 預算: [['項目', '單價', '人數', '小計'], ...items.map(([name, price], i) => [name, { v: price, as: '#,##0' }, 30, sum(i + 2)]), ['合計', null, null, { f: `SUM(D2:D${items.length + 1})`, v: items.reduce((n, x) => n + x[1] * 30, 0), as: '#,##0' }]] });
  };
  const rules = Array.from({ length: 20 }, (_, i) => `第 ${i + 1} 條　活動時請聽從帶隊老師的指示，不要自己脫隊；身體不舒服時，馬上告訴老師。`);
  const leaflet = (time, ...more) => pdfFile(layout(['花東三日旅遊須知', ...rules, `集合：早上 ${time}，台北車站東三門。`, ...more, '沒有參加的同學請到圖書館自習。'], { rows: 32 }));
  await diary(p)('寫好企劃書和預算', { '企劃書.docx': text('5,650 元，含住宿和車票'), '預算.xlsx': cost(['車票', 1200], ['住宿', 3600], ['泛舟', 850]), '須知.pdf': leaflet('7:30') });
  await p.write('企劃書.docx', text('5,450 元，含住宿、車票和保險', '報名：9 月 15 日前向小華報名。')); await p.write('預算.xlsx', cost(['車票', 1200], ['住宿', 3200], ['保險', 200], ['泛舟', 850]));
  const t = await launch(p, { identity: who, size: SIZE });
  const { w } = t; const pick = (f) => w.locator('.file', { hasText: f }).locator('.file-main').click();
  const shot = async (file) => { const [a, b] = [await w.locator('.viewer').boundingBox(), await w.locator('.diff').boundingBox()]; await t.shot(file, [], [a.x, a.y, SIZE[0], Math.round(b.y + b.height + 16)]); };
  await t.press('選擇資料夾'); await pick('企劃書.docx'); await t.see('報名：9 月 15 日前向小華報名。'); await t.see('新增的內容'); await t.see('刪除的內容'); await shot('guide/word.png');
  await p.write('須知.pdf', leaflet('7:10', '請帶健康保險卡。')); await t.refresh(); await pick('須知.pdf'); await t.see('請帶健康保險卡。'); await t.see('第 2 頁'); await shot('guide/pdf.png');
  await pick('預算.xlsx'); await t.see('改了 1 格，新增 1 列'); await t.see('公式的結果跟著變'); await shot('guide/excel.png');
  await p.write('企劃書.docx', docx(['<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>花東三日旅遊企劃書</w:t></w:r></w:p>', '集合：早上 7:30，台北車站東三門。', '費用：每人 5,650 元，含住宿和車票。'])); await t.refresh(); await pick('企劃書.docx'); await t.see('文字沒有改變');
  await p.write('須知.pdf', pdfFile([[]])); await t.refresh(); await pick('須知.pdf'); await t.see('讀不到修改後的 PDF 裡的文字');
  await t.close();
}

/** 說明書第 5、6 章：回到過去、還原 */
async function goBack() {
  const p = await project('花東旅遊手冊');
  await git.initRepo(p.dir);
  const save = diary(p); const final = `${plan[0]}\n第二天 秀姑巒溪泛舟\n${plan[2]}\n`;
  await save('開始寫旅遊手冊', { '行程.txt': `${plan[0]}\n`, '封面.txt': '花東三日\n' });
  await save('排好三天的行程', { '行程.txt': `${plan.join('\n')}\n` });
  await save('加上預算表', { '預算.txt': '車票 1,200\n住宿 3,600\n' });
  await save('第二天改成泛舟', { '行程.txt': final });
  await save('補上集合時間', { '集合.txt': '早上 7:30 台北車站東三門\n' });
  const t = await launch(p, { identity: who, size: SIZE });
  const { w } = t; const old = () => w.locator('.commit', { hasText: '排好三天的行程' }).first(); const read = (f) => fs.readFileSync(path.join(p.dir, f), 'utf8');
  await t.press('選擇資料夾'); await t.page('history'); await old().click(); await t.see('這個版本改了 1 個檔案');
  for (const later of ['恢復成這個版本', '從這裡建立分支', '加標籤']) assert.equal(await t.button(later).count(), 0, later); // 轉移過去之後才會出現
  await t.button('行程.txt').click(); await t.see('太魯閣步道');
  await t.shot('guide/history.png', [[1, t.button('轉移到這個版本')], [2, t.button('另存這份檔案'), 'corner']], [0, 0, 960, 490]);
  // 找版本：改過的內容、標籤、說明、檔名、名字、日期都找得到
  const day = /^排好三天的行程 (.+)$/m.exec((await git.run(p.dir, ['log', '--format=%s %cd', '--date=format-local:%m/%d'])).stdout)[1];
  const find = async (text, want) => { await w.fill('#find', text); await w.waitForFunction((x) => ui.find === x && ui.findKey.includes(x) && ui.found?.id === findId && ui.found.done, text); assert.deepEqual(await w.locator('.found .commit-title').allTextContents(), want, text); };
  await find('太魯閣', ['第二天改成泛舟', '排好三天的行程']); await w.locator('.found .commit').first().click(); await t.see('秀姑巒溪泛舟'); await w.waitForFunction(() => CSS.highlights.get('found')?.size === 1);
  await t.shot('guide/find.png', [[1, w.locator('.find .input')], [2, w.locator('.found .commit').first()]], [0, 0, 960, 534]);
  for (const [text, want] of [['三天', ['排好三天的行程']], ['預算', ['加上預算表']], ['車票', ['加上預算表']], [`${day} ${who.name}`, ['排好三天的行程']], ['太魯閣 泛舟', ['第二天改成泛舟']]]) await find(text, want);
  await t.press('清除搜尋');
  // 加標籤、刪除標籤
  await w.locator('.commit').first().click(); await t.press('加標籤'); await t.dialog().getByLabel('標籤名稱').fill('交給老師的版本'); await t.press('加上標籤', t.dialog()); await t.see('已加上標籤「交給老師的版本」'); await find('老師', ['補上集合時間']); await t.press('清除搜尋');
  const untag = t.button(/^刪除標籤/); const top = async (e) => { const b = await e.boundingBox(); return [Math.round(b.x), Math.round(b.y), Math.round(b.x + b.width), Math.round(b.y + b.height)]; }; const pane = await top(w.locator('.viewer'));
  await t.shot('guide/tag.png', [[1, t.button('加標籤'), 'low'], [2, untag, 'low']], [pane[0], pane[1], 960, (await top(w.locator('.detail .actions')))[3] + 24]);
  await t.see('顯示'); await w.locator('#ref').selectOption({ label: '有標籤的版本' }); await w.waitForFunction(() => document.querySelectorAll('.commit').length === 1);
  await untag.click(); await t.dialog().getByText('只會拿掉標籤，版本和檔案都不會改變。').waitFor(); await t.press('刪除', t.dialog()); await t.see('已刪除標籤「交給老師的版本」'); await w.waitForFunction(() => document.querySelectorAll('.commit').length === 5);
  await old().click(); await t.button('行程.txt').click(); await t.press('另存這份檔案'); await t.see('已另存舊版檔案'); assert.ok(fs.readFileSync(path.join(p.root, '另存的檔案.txt'), 'utf8').includes('太魯閣')); assert.equal(read('行程.txt'), final);
  const travel = async () => { await old().click(); await t.press('轉移到這個版本'); await t.see('看完後記得回到'); assert.ok(read('行程.txt').includes('太魯閣')); await t.button('加標籤').waitFor(); };
  await travel(); await t.shot('guide/travel.png', [[1, t.button('回到最新版本')], [2, t.button('恢復成這個版本')], [3, t.button('從這裡建立分支')]], [0, 0, 960, 490]);
  await t.press('從這裡建立分支'); await t.dialog().getByLabel('分支名稱').waitFor(); await t.press('取消', t.dialog());
  await t.press('回到最新版本'); await t.see('已回到「main」的最新版本'); assert.equal(read('行程.txt'), final);
  await travel(); await t.press('恢復成這個版本'); await t.press('恢復', t.dialog()); await t.see('已恢復，並記成一個新版本'); assert.ok(read('行程.txt').includes('太魯閣'));
  // 剛存的版本存錯了
  await w.locator('.commit').first().click(); await t.press('取消這次提交'); await t.press('取消提交', t.dialog()); await t.see('已取消，檔案內容都還在');
  await t.press('放棄修改'); await t.press('放棄修改', t.dialog()); await t.see('所有修改都已經儲存'); assert.equal(read('行程.txt'), final);
  // 改壞了、不小心刪掉
  await p.write('行程.txt', '哎呀，內容不小心被清掉了\n'); fs.rmSync(path.join(p.dir, '預算.txt')); await t.refresh();
  const row = (f) => w.locator('.file', { hasText: f });
  await row('預算.txt').getByText('刪除').waitFor(); await row('行程.txt').locator('.file-main').click(); await t.see('哎呀');
  const more = (f) => row(f).getByRole('button', { name: '更多選項' }); const item = w.getByRole('menuitem', { name: '放棄這個檔案的修改…' });
  await more('行程.txt').click(); await item.waitFor();
  await t.shot('guide/undo.png', [[1, more('行程.txt'), 'right'], [2, item]], [212, 64, 772, 300]);
  for (const f of ['行程.txt', '預算.txt']) { if (!(await item.isVisible())) await more(f).click(); await item.click(); await t.press('放棄修改', t.dialog()); await t.see('已放棄 1 個檔案的修改'); await w.evaluate(() => document.querySelectorAll('.toast').forEach((e) => e.remove())); }
  assert.equal(read('行程.txt'), final); assert.ok(read('預算.txt').includes('住宿'));
  await t.close();
}

/** 說明書第 7、8 章：分支與雲端 */
async function branches() {
  const p = await project('花東旅遊手冊');
  await git.initRepo(p.dir);
  const save = diary(p);
  await save('開始寫旅遊手冊', { '行程.txt': `${plan[0]}\n`, '封面.txt': '花東三日\n' });
  await save('排好三天的行程', { '行程.txt': `${plan.join('\n')}\n` });
  const t = await launch(p, { identity: who, size: SIZE });
  const { w } = t; const read = () => fs.readFileSync(path.join(p.dir, '封面.txt'), 'utf8'); const go = (name) => w.locator('.branch', { hasText: name }).getByRole('button', { name: '切換過去' }).click();
  await t.press('選擇資料夾'); await t.see('所有修改都已經儲存');
  await t.press('建立新分支'); await t.dialog().getByLabel('分支名稱').fill('新封面');
  await t.shot('guide/branch.png', [[1, t.dialog().getByLabel('分支名稱')], [2, t.button('建立並切換過去', t.dialog()), 'right']], t.dialog());
  await t.press('建立並切換過去', t.dialog()); await t.see('已建立並切換到「新封面」');
  await save('試試看手繪風格的封面', { '封面.txt': '花東三日・手繪版\n' }); await t.refresh();
  await t.page('branches'); await go('main'); await t.see('已切換到「main」'); assert.equal(read(), '花東三日\n');
  await go('新封面'); await t.see('已切換到「新封面」'); await t.see('會帶入 1 個版本');
  await t.shot('guide/merge.png', [[1, w.locator('.stops')], [2, t.button('開始合併'), 'corner']], [0, 0, 960, 510]);
  await t.press('開始合併'); await t.see('已把「新封面」合併到「main」'); assert.equal(read(), '花東三日・手繪版\n');
  // 兩邊都改過同一個地方
  await git.switchBranch(p.dir, { name: '新封面' }); await save('封面標題改成慢旅行', { '封面.txt': '花東慢旅行・手繪版\n' });
  await git.switchBranch(p.dir, { name: 'main' }); await save('封面標題加上年份', { '封面.txt': '2026 花東三日・手繪版\n' });
  await t.refresh(); await t.page('branches'); await t.see('兩邊都改過'); await t.press('開始合併'); await t.see('選擇要保留哪一份');
  const pick = w.locator('.option.theirs'); await pick.click();
  await t.shot('guide/conflict.png', [[1, w.locator('.options')], [2, t.button('套用這些選擇')], [3, t.button('完成合併')]]);
  await t.button('取消合併，回到原本的樣子').waitFor(); await t.press('套用這些選擇'); await t.see('都選好了'); await t.press('完成合併'); await t.see('合併完成'); assert.equal(read(), '花東慢旅行・手繪版\n');
  // 雲端：只走到登入之前
  await t.page('cloud'); await t.shot('guide/cloud.png', [[null, t.button('用 GitHub 備份')]], [0, 0, 960, 380]);
  await t.press('用 GitHub 備份'); await t.button('建立並上傳', t.dialog()).waitFor(); await t.dialog().getByText('公開給所有人看').waitFor(); await t.press('取消', t.dialog());
  await t.close();
}

/** 說明書第 9 章：更新到新版本 */
async function newVersion() {
  const p = await project('花東旅遊手冊');
  const newer = require('../package.json').version.replace(/\d+\.\d+$/, (x) => `${+x.split('.')[0] + 1}.0`); // 比現在的版本新
  const site = await serve({ version: newer, size: 178e6 });
  const t = await launch(p, { identity: who, size: SIZE, update: site.url });
  await t.dialog().getByText(`有新版本 ${newer}`).waitFor();
  await t.shot('guide/update.png', [[1, t.dialog().locator('label.check')], [2, t.button('更新', t.dialog()), 'right']], t.dialog());
  await t.press(/^更新$/, t.dialog()); await t.dialog().getByText(`新版本 ${newer} 準備好了`).waitFor({ timeout: 20e3 }); await t.button('重新開啟並更新', t.dialog()).waitFor(); await t.press('下次打開時再更新', t.dialog());
  await t.press('設定'); await t.dialog().getByLabel('有新版本時').selectOption({ label: '不要檢查' }); await t.press('套用', t.dialog()); await t.see('不會再檢查有沒有新版本');
  await t.press('設定'); await t.press('檢查更新', t.dialog()); await t.dialog().getByText(`有新版本 ${newer}`).waitFor();
  await t.close(); site.close();
}

/** GitHub 替標題產生的連結名稱 */
const slug = (title) => title.toLowerCase().replace(/[^\p{L}\p{M}\p{Nd}\p{Pc}\- ]/gu, '').replace(/ /g, '-');

const FONT = `'Helvetica Neue', 'Heiti TC', 'Microsoft JhengHei', sans-serif`; // 蘋方無法正常嵌入 PDF，會有些字搜尋不到
const CSS = `
* { box-sizing: border-box; }
body { margin: 0; color: #16212b; font: 10.5pt/1.7 ${FONT}; -webkit-print-color-adjust: exact; }
header { display: flex; align-items: center; gap: 14pt; padding-bottom: 14pt; border-bottom: 2pt solid #0b5c99; margin-bottom: 14pt; }
header img { width: 54pt; height: 54pt; margin-left: -5pt; }
h1, h2, h3, th, strong, .ui, td:first-child { font-weight: 600; }
h1 { font-size: 24pt; line-height: 1.3; margin: 0; }
header p { margin: 2pt 0 0; color: #5b6875; font-size: 10pt; }
h2 { display: flex; align-items: center; gap: 4pt; font-size: 17pt; line-height: 1.35; margin: 26pt 0 8pt; }
h2 .no { flex: none; width: 24pt; height: 24pt; border-radius: 50%; background: #0b5c99; color: #fff; font-size: 12.5pt; line-height: 24pt; text-align: center; }
h3 { font-size: 12.5pt; line-height: 1.45; margin: 15pt 0 4pt; }
h2 + h3 { margin-top: 6pt; }
h2, h3 { break-after: avoid; break-inside: avoid; }
p { margin: 0 0 7pt; orphans: 3; widows: 3; }
ul, ol { margin: 0 0 8pt; padding-left: 20pt; }
li { margin: 2pt 0; break-inside: avoid; }
ul.steps { list-style: none; padding: 0; }
ul.steps li { padding-left: 20pt; text-indent: -20pt; }
ul.steps li > * { text-indent: 0; }
a { color: #0b5c99; text-decoration: none; border-bottom: .5pt solid #a9c4d8; }
nav { background: #f3f6f9; border-radius: 8pt; padding: 10pt 14pt; margin: 12pt 0 0; break-inside: avoid; }
nav ol { columns: 2; margin: 0; } nav li { margin: 0; padding: 1.5pt 0; } nav a { border: 0; }
.ui { display: inline-block; text-indent: 0; line-height: 1.5; padding: 0 4.5pt; border: .75pt solid #b9c6d2; border-radius: 4pt; background: #f6f9fb; color: #0b4b7d; white-space: nowrap; }
.n { display: inline-block; text-indent: 0; width: 13.5pt; height: 13.5pt; border-radius: 50%; background: #e8590c; color: #fff; font-size: 9pt; line-height: 13.5pt; font-weight: 600; text-align: center; vertical-align: 1pt; }
figure { margin: 8pt 0 11pt; break-inside: avoid; break-before: avoid; } figure img { display: block; max-width: 100%; }
blockquote { margin: 8pt 0 11pt; padding: 8pt 12pt; border-radius: 6pt; background: #eaf3fa; break-inside: avoid; } blockquote p { margin: 0; }
table { width: 100%; border-collapse: collapse; margin: 6pt 0 11pt; font-size: 10pt; line-height: 1.6; }
th { text-align: left; color: #5b6875; font-size: 9pt; border-bottom: 1pt solid #9fb0bf; padding: 3pt 8pt 3pt 0; white-space: nowrap; }
td { border-bottom: .5pt solid #dde2e7; padding: 5pt 8pt 5pt 0; vertical-align: top; } tr { break-inside: avoid; }
.new { break-before: page; margin-top: 0; }
.url { color: #5b6875; font-size: 9pt; }
`;

const PAGES = [2, 4, 5, 6, 10]; // 這幾章從新的一頁開始

/** 把 docs/guide.md 轉成適合列印的網頁。圖片直接放進網頁裡，PDF 才不會留下這台電腦的檔案位置 */
function page(version) {
  const data = (f) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
  let body = marked.parse(fs.readFileSync(path.join(docs, 'guide.md'), 'utf8'))
    .replace(/<strong>「([^<]+?)」<\/strong>/g, '<span class="ui">$1</span>')
    .replace(/<img src="([^"]+)" width="(\d+)" alt="([^"]*)">/g, (_, src, w, alt) => `<figure><img src="${data(path.join(docs, src))}" style="width:${w / 7.6 * 0.9}%" alt="${alt}"></figure>`)
    .replace(/[①-⑳](?![^<]*>)/g, (c) => `<span class="n">${c.codePointAt(0) - 0x245f}</span>`)
    .replace(/<ul>(?=\s*<li><span class="n">)/g, '<ul class="steps">')
    .replace(/<h1>(.*?)<\/h1>/, (_, t) => `<header><img src="${data(path.join(root, 'build/icon.png'))}" alt=""><div><h1>${t}</h1><p>適用 ${version} 版，Mac 和 Windows 都可以用</p></div></header>`)
    .replace(/<h2>(\d+)\. (.*?)<\/h2>/g, (_, no, t) => `<h2 id="${slug(`${no}. ${t}`)}"${PAGES.includes(+no) ? ' class="new"' : ''}><span class="no">${no}</span>&nbsp;${t}</h2>`)
    .replace(/<a href="https:\/\/([^"#]+)([^"]*)">(.*?)<\/a>/g, '<a href="https://$1$2">$3</a><span class="url">（$1）</span>') // 印在紙上也看得到網址
    .replace(/<ol>(?=\s*<li><a href="#)([\s\S]*?)<\/ol>/, '<nav><ol>$1</ol></nav>');
  assert.ok(!/「⋯」<\/strong>|<img src="guide/.test(body));
  return `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>版本小幫手 使用說明書（${version} 版）</title><style>${CSS}</style><body>${body}</body></html>`;
}

async function pdf() {
  const { version } = require('../package.json');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guide-')); const at = (f) => path.join(dir, f);
  fs.writeFileSync(at('guide.html'), page(version)); fs.writeFileSync(at('main.js'), "require('electron').app.setName('版本小幫手 for Git');");
  const app = await _electron.launch({ args: [at('main.js'), `--user-data-dir=${at('data')}`], env: { ...process.env, HOME: home } });
  const out = await app.evaluate(async ({ BrowserWindow }, o) => {
    const w = new BrowserWindow({ show: false });
    await w.loadFile(o.html); await w.webContents.executeJavaScript('document.fonts.ready.then(() => 1)');
    const foot = (s) => `<div style="width:100%;margin:0 16mm;font:8pt ${o.font};color:#75818c;display:flex;justify-content:space-between">${s}</div>`;
    return (await w.webContents.printToPDF({ pageSize: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: foot(`<span>版本小幫手 使用說明書（${o.version} 版）</span><span class="pageNumber"></span>`), margins: { top: 0.6, bottom: 0.75, left: 0.63, right: 0.63 }, generateTaggedPDF: true, generateDocumentOutline: true })).toString('base64');
  }, { html: at('guide.html'), version, font: FONT });
  await app.close(); fs.rmSync(dir, { recursive: true, force: true });
  const bytes = Buffer.from(out, 'base64'); fs.writeFileSync(path.join(docs, PDF), bytes);
  return Math.round(bytes.length / 1024);
}

module.exports = { docs, PDF, slug, pdf };
if (require.main === module) (async () => {
  fs.mkdirSync(path.join(docs, 'guide'), { recursive: true });
  await Promise.all([readme(), firstUse(), office(), goBack(), branches(), newVersion()]);
  console.log('✔ 說明書的每個步驟都和 App 相符，畫面已更新');
  console.log(`✔ docs/${PDF}（${await pdf()} KB）`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
