'use strict';
/** 測試（核心測試會用 Mac 和 Windows 內建 Git 的設定各跑一次）→ 同時打包 Mac 與 Windows → 核對兩邊內容一致 → 用打包好的 Mac App 真的更新一次 */
const { spawn } = require('node:child_process');
const path = require('node:path');
const run = (script, env = {}, note = '') => new Promise((resolve, reject) => {
  const start = Date.now();
  let out = '';
  const c = spawn('npm', ['run', '-s', script], { cwd: path.join(__dirname, '..'), shell: process.platform === 'win32', env: { ...process.env, ...env } });
  c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d));
  c.on('close', (code) => { console.log(`${code ? '✘' : '✔'} ${script}${note}（${Math.round((Date.now() - start) / 1000)} 秒）`); code ? reject(new Error(out.slice(-3000))) : resolve(out); });
});
(async () => {
  await Promise.all([run('test'), run('test', { LIKE_WINDOWS: '1' }, '，Windows 的 Git 設定')]);
  await run('test:ui'); // 不和核心測試同時跑：電腦太忙的話，視窗操作會超過時間限制
  await Promise.all([run('build:mac'), run('build:win')]);
  console.log(await run('verify'));
  console.log(await run('test:update'));
})().catch((e) => { console.error(e.message); process.exit(1); });
