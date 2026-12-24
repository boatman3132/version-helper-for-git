'use strict';
/**
 * 列出程式裡所有的文字，給 lang.test.js 核對翻譯用。
 * 用的是 Node 內附的語法解析器，所以要在另一個程序執行，並加上 --expose-internals：
 *   node --expose-internals test/texts.js
 * 輸出 { keys: 有 T 的原文 → [位置], loose: 沒有 T 的中文 → [位置] }
 */
const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('internal/deps/acorn/acorn/dist/acorn');
const { fullAncestor } = require('internal/deps/acorn/acorn-walk/dist/walk');

const src = path.join(__dirname, '../src');
const HAN = /[\u3400-\u9fff\uff00-\uffef\u3000-\u303f]/;
const [keys, loose] = [{}, {}];
const put = (all, text, at) => { (Object.hasOwn(all, text) ? all[text] : (all[text] = [])).push(at); };
const textOf = (quasi) => quasi.quasis.map((q, i) => `${i ? `{${i - 1}}` : ''}${q.value.cooked}`).join('');

for (const f of fs.readdirSync(src, { recursive: true }).filter((x) => x.endsWith('.js')).sort()) {
  const code = fs.readFileSync(path.join(src, f), 'utf8');
  fullAncestor(parse(code, { ecmaVersion: 'latest', locations: true }), (n, above) => {
    const up = above.at(-2);
    const at = `${f.replaceAll('\\', '/')}:${n.loc.start.line}`;
    const tagged = up?.type === 'TaggedTemplateExpression' && up.tag.name === 'T';
    if (n.type === 'TaggedTemplateExpression' && n.tag.name === 'T') put(keys, textOf(n.quasi), at);
    else if (n.type === 'CallExpression' && n.callee.name === 'T') put(keys, n.arguments[0].type === 'Literal' ? n.arguments[0].value : `不是固定的文字：${code.slice(n.start, n.end)}`, at);
    else if (n.type === 'Literal' && !(up.type === 'CallExpression' && up.callee.name === 'T' && up.arguments[0] === n)) { if (HAN.test(n.regex ? n.raw : n.value)) put(loose, n.regex ? n.raw : n.value, at); }
    else if (n.type === 'TemplateLiteral' && !tagged && HAN.test(textOf(n))) put(loose, textOf(n), at);
  });
}
process.stdout.write(JSON.stringify({ keys, loose }));
