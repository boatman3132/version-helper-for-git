'use strict';
/* 畫面小工具：建立元素、圖示、對話框、提示 */

/** h('div.card', {onclick}, 子元素…)；文字一律以純文字加入，不會被當成 HTML */
function h(spec, props, ...kids) {
  const [tag, ...cls] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props != null && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k === 'class') el.className += ` ${v}`;
    else if (['value', 'checked', 'disabled', 'indeterminate'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false).map((x) => (x instanceof Node ? x : String(x))));
  return el;
}

const ICONS = {
  save: '<path d="M12 3v11m0 0 4-4m-4 4-4-4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.3M3.5 3.5v4.8h4.8M12 7.5V12l3 2"/>',
  branch: '<circle cx="6" cy="5" r="2.2"/><circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="8" r="2.2"/><path d="M6 7.2v9.6M18 10.2c0 4-6 3.300-10.500 7.200"/>',
  cloud: '<path d="M7 18.500a4.500 4.500 0 0 1-.6-8.960 6 6 0 0 1 11.500 1.500A3.800 3.800 0 0 1 17.500 18.500z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', down: '<path d="m6 9.500 6 6 6-6"/>',
  more: '<circle cx="5" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="19" cy="12" r="1.300"/>',
  merge: '<circle cx="6" cy="5" r="2.200"/><circle cx="6" cy="19" r="2.200"/><circle cx="18" cy="12" r="2.200"/><path d="M6 7.200v9.600M6 8c1 3.500 5 4 9.800 4"/>',
  back: '<path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 5 5v1"/>', search: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>', tag: '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.300" cy="8.300" r="1.200"/>',
  gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v2.600M12 18.400V21M3 12h2.600M18.400 12H21M5.600 5.600l1.900 1.900M16.500 16.500l1.900 1.900M5.600 18.400l1.900-1.900M16.500 7.500l1.900-1.900"/>',
  stash: '<path d="M3.500 13h5l1.500 2.500h4l1.500-2.500h5M5.500 5h13l2.500 8v4.500a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500V13z"/>',
  list: '<path d="M9 6.500h11M9 12h11M9 17.500h11"/><circle cx="4.700" cy="6.500" r=".9"/><circle cx="4.700" cy="12" r=".9"/><circle cx="4.700" cy="17.500" r=".9"/>',
  minus: '<path d="M5 12h14"/>', up: '<path d="m6 14.500 6-6 6 6"/>', fetch: '<path d="M20 12a8 8 0 1 1-2.400-5.700L20 8.500M20 4v4.500h-4.500"/>',
  pull: '<path d="M12 4v13m0 0 5-5m-5 5-5-5M5 20.500h14"/>', push: '<path d="M12 20V7m0 0 5 5m-5-5-5 5M5 3.500h14"/>', copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 5.500a2 2 0 0 0-2-2h-7a3 3 0 0 0-3 3v7a2 2 0 0 0 2 2"/>',
  globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.600 3.700 5.400 3.700 8.500s-1.200 5.900-3.700 8.500c-2.500-2.600-3.700-5.400-3.700-8.500s1.200-5.900 3.700-8.500z"/>',
  warn: '<path d="M12 4 2.800 20h18.400zM12 10v4.500M12 17.300v.2"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
};
function icon(name, size = 18) {
  const s = document.createElement('span');
  s.className = 'icon';
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  return s;
}

/** Git 原詞用小字附在旁邊。白話裡已經有這個詞的話就不用（例如英文的 Commit） */
const small = (git, word = '') => git && !word.toLowerCase().includes(git.toLowerCase()) && h('span.term', git);
const term = (word, git) => [h('span', word), small(git, word)];

function button(label, onclick, { kind = '', git, ico, ...rest } = {}) {
  return h('button.btn', { type: 'button', class: kind, onclick, ...rest }, ico && icon(ico, 16), term(label, git));
}

/** 對話框；回傳按下的動作（取消為 null）。body 可以是函式，用來取得輸入值 */
function ask({ title, text, body, actions, tone }) {
  return new Promise((resolve) => {
    const err = h('p.field-error', { role: 'alert' });
    const dlg = h('dialog.dialog', { class: tone ?? '', 'aria-label': title });
    const finish = (v) => { dlg.close(); dlg.remove(); resolve(v); };
    const go = async (a, btn) => {
      if (!a.run) return finish(a.value ?? null);
      btn.disabled = true;
      err.textContent = '';
      try { finish((await a.run()) ?? true); } catch (e) { err.textContent = e.message; btn.disabled = false; }
    };
    const list = actions ?? [{ label: T`知道了`, value: true, primary: true }];
    dlg.append(h('form', { method: 'dialog', novalidate: true, onsubmit: (e) => { e.preventDefault(); dlg.querySelector('.btn.primary, .btn.danger')?.click(); } },
      h('h2', title), text && [].concat(text).map((t) => h('p', t)), body,
      h('div.dialog-foot', err, h('div.dialog-actions', list.map((a) => button(a.label, (e) => go(a, e.currentTarget), { kind: a.primary ? 'primary' : a.danger ? 'danger' : '', git: a.git }))))));
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (list.some((a) => a.cancel) || !actions) finish(null); });
    document.body.append(dlg);
    dlg.showModal();
    (dlg.querySelector('input:not([type=radio]):not([type=checkbox])') ?? dlg.querySelector('.btn.primary') ?? dlg.querySelector('.btn'))?.focus();
  });
}
let CANCEL;
Lang.each(() => { CANCEL = { label: T`取消`, cancel: true, value: null }; });

/** 一組單選卡片。options：[{ value, title, git, text }] */
function radioCards(name, options, value, onpick) {
  return h('div.radios', { role: 'radiogroup' }, options.map((o) => h('label.radio', h('input', { type: 'radio', name, value: o.value, checked: o.value === value, onchange: () => onpick(o.value) }),
    h('span.radio-text', h('strong', o.git ? term(o.title, o.git) : o.title), o.text && h('span', o.text), o.more))));
}

/** 單一欄位的輸入對話框，run 失敗時錯誤顯示在欄位下方 */
function askText({ title, text, label, value = '', action, git, run, extra, preview }) {
  const hint = h('p.hint');
  const input = h('input.input', { type: 'text', value, 'aria-label': label ?? title, maxlength: 400, oninput: () => update() });
  const update = () => { hint.textContent = preview?.(input.value) ?? ''; };
  update();
  return ask({ title, text, body: h('div.field', label && h('label', label), input, preview && hint, extra), actions: [CANCEL, { label: action, git, primary: true, run: () => run(input.value) }] });
}

function toast(message, undo) {
  const el = h('div.toast', icon('check', 16), h('span', message));
  if (undo) el.append(h('button', { type: 'button', onclick: () => { el.remove(); undo.run(); } }, undo.label));
  // 只留最新一則，避免按到舊提示上的「取消」
  document.getElementById('toasts').replaceChildren(el);
  setTimeout(() => el.remove(), undo ? 9000 : 4200);
}

/** 小選單 */
function menu(anchor, items) {
  document.querySelector('.menu')?.remove();
  const el = h('div.menu', { role: 'menu' }, items.filter(Boolean).map((i) => i === '-' ? h('hr') : h('button', { type: 'button', role: 'menuitem', class: i.danger ? 'danger' : '', disabled: i.disabled, lang: i.lang, onclick: () => { close(); i.run(); } }, i.color && h('span.dot', { style: { '--c': i.color } }), h('span', i.label), i.checked && icon('check', 15), small(i.git, i.label))));
  const close = () => { el.remove(); removeEventListener('pointerdown', outside, true); removeEventListener('keydown', key, true); };
  const outside = (e) => { if (!el.contains(e.target)) close(); };
  const key = (e) => {
    const all = [...el.querySelectorAll('button:not(:disabled)')];
    if (e.key === 'Escape') { close(); anchor.focus(); e.preventDefault(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[(all.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus(); }
  };
  document.body.append(el);
  const r = anchor.getBoundingClientRect();
  el.style.left = `${Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 8))}px`;
  el.style.top = `${r.bottom + 6 + el.offsetHeight > innerHeight ? Math.max(8, r.top - el.offsetHeight - 6) : r.bottom + 6}px`;
  el.querySelector('button:not(:disabled)')?.focus();
  setTimeout(() => { addEventListener('pointerdown', outside, true); addEventListener('keydown', key, true); });
}

/** 儲存的時間。放在句子裡面時用 when；單獨顯示時用 When，開頭要大寫的語言才會大寫 */
function when(unix) {
  const d = new Date(unix * 1000);
  const now = new Date();
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  if (days !== 0 && days !== 1) return Lang.dateText(d, d.getFullYear() !== now.getFullYear());
  return `${new Intl.RelativeTimeFormat(Lang.code, { numeric: 'auto' }).format(-days, 'day')} ${[d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':')}`;
}
const When = (unix) => { const [first, ...rest] = when(unix); return first.toLocaleUpperCase(Lang.code) + rest.join(''); };
function sizeText(n) {
  if (n == null) return '';
  if (n < 1024) return T`${n} 位元組`;
  return n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`;
}
