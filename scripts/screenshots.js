'use strict';
/** 用範例專案拍 README 的畫面，放到 docs/。畫面改版後重新執行一次：node scripts/screenshots.js */
const { _electron } = require('playwright-core');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { git, project, home } = require('../test/helpers');
const root = path.join(__dirname, '..');
const docs = path.join(root, 'docs');
const who = { name: '小華', email: 'user@version-helper.invalid' };

/** 範例專案：主線和一個嘗試新封面的分支 */
async function sample(p) {
  let day = 0;
  const save = async (message, files) => {
    for (const [f, c] of Object.entries(files)) await p.write(f, c);
    const at = new Date(Date.now() - (9 - day++) * 86400e3 - (day * 37 % 50) * 60e3).toISOString();
    await git.run(p.dir, ['add', '-A']);
    await git.run(p.dir, ['commit', '-q', '-m', message], { env: { GIT_AUTHOR_NAME: who.name, GIT_AUTHOR_EMAIL: who.email, GIT_COMMITTER_NAME: who.name, GIT_COMMITTER_EMAIL: who.email, GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at } });
  };
  await git.initRepo(p.dir);
  const plan = ['第一天 台北出發，中午到花蓮', '第二天 太魯閣步道', '第三天 台東看日出'];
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
}

(async () => {
  const p = await project('花東旅遊手冊');
  await sample(p);
  const data = path.join(p.root, 'data');
  fs.mkdirSync(data); fs.mkdirSync(docs, { recursive: true });
  fs.writeFileSync(path.join(data, 'settings.json'), JSON.stringify({ identity: who }));
  const env = { ...process.env, HOME: home }; delete env.ELECTRON_RUN_AS_NODE;
  const app = await _electron.launch({ args: ['.', `--user-data-dir=${data}`], cwd: root, env });
  try {
    const w = await app.firstWindow(); w.setDefaultTimeout(5000);
    await app.evaluate(({ dialog, BrowserWindow }, d) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [d] }); BrowserWindow.getAllWindows()[0].setContentSize(1120, 700); }, p.dir);
    const shot = async (name) => {
      const file = path.join(docs, `${name}.png`);
      await w.mouse.move(600, 690); await w.waitForTimeout(400); await w.screenshot({ path: file });
      execFileSync('sips', ['--resampleWidth', '1680', file], { stdio: 'ignore' });
    };
    await w.locator('.drop').click(); await w.getByText('秀姑巒溪泛舟，下午自由活動').first().waitFor(); await shot('save');
    await w.click('#nav-history'); await w.locator('.commit', { hasText: '第二天改成泛舟' }).first().click(); await w.getByText('這個版本改了 1 個檔案').waitFor(); await shot('history');
    await w.click('#settings'); await w.locator('dialog').getByText('使用模式').waitFor(); await shot('modes');
  } finally { await app.close(); await p.done(); }
  console.log(fs.readdirSync(docs).map((f) => `${f} ${Math.round(fs.statSync(path.join(docs, f)).size / 1000)} KB`).join('、'));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
