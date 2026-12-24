'use strict';
/** 版本上記的是誰。這裡會改動測試用的 Git 設定，所以獨立一個檔案，不影響其他測試 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { git, project, home } = require('./helpers');
const rc = path.join(home, '.gitconfig');
const before = fs.existsSync(rc) ? fs.readFileSync(rc, 'utf8') : '';
const computer = `${before}[user]\n\tname = 電腦 名字\n\temail = pc@example.invalid\n`;
const me = { name: '小華', email: 'h@example.invalid' };

test('名字：先用專案指定的，再來是 App 裡填的，最後才是電腦的 Git 設定', async () => {
  const p = await project(); await git.initRepo(p.dir); let n = 0;
  /** 儲存一個版本，看看記下來的是誰；作者和提交者要相同 */
  const saved = async (identity) => {
    await p.write('a', String(++n)); await git.commit(p.dir, { message: 'x', identity });
    const [author, committer] = (await git.run(p.dir, ['log', '-1', '--format=%an <%ae>|%cn <%ce>'])).stdout.trim().split('|'); assert.equal(author, committer); return author;
  };
  assert.deepEqual(await git.getIdentity(p.dir), { usual: {}, shared: false, project: {} });
  assert.equal(await saved({ name: '小華' }), '小華 <user@version-helper.invalid>');
  fs.writeFileSync(rc, computer);
  assert.equal(await saved(undefined), '電腦 名字 <pc@example.invalid>');
  assert.deepEqual(await git.getIdentity(p.dir), { usual: { name: '電腦 名字', email: 'pc@example.invalid' }, shared: true, project: {} });
  // 在 App 裡填過就用新的。電子郵件從來沒填過時沿用電腦的；特地清空的話，就不要記下來
  assert.equal(await saved({ name: '小華' }), '小華 <pc@example.invalid>');
  assert.equal(await saved({ name: '小華', email: '' }), '小華 <user@version-helper.invalid>');
  assert.equal(await saved(me), '小華 <h@example.invalid>');
  // 專案自己指定的不會被蓋過去，也可以只指定其中一個
  await git.run(p.dir, ['config', 'user.email', 'work@example.invalid']); assert.equal(await saved(me), '小華 <work@example.invalid>');
  await git.run(p.dir, ['config', 'user.name', '工作用']); assert.equal(await saved(me), '工作用 <work@example.invalid>');
  assert.deepEqual(await git.getIdentity(p.dir, me), { usual: me, shared: false, project: { name: '工作用', email: 'work@example.invalid' } });
  // 沒有打開專案，或資料夾剛被移走時，設定還是要打得開
  for (const dir of [null, path.join(p.root, '不見了')]) assert.deepEqual(await git.getIdentity(dir, me), { usual: me, shared: false, project: {} });
  assert.equal(fs.readFileSync(rc, 'utf8'), computer, '不應該動到電腦的 Git 設定');
  await p.done();
});
