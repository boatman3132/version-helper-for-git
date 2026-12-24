'use strict';
/** 把提交紀錄排成捷運路線圖：每個分支是一條線，main 永遠在最左邊。 */
(function (root) {
  const COLORS = ['#0070bd', '#e3002c', '#008659', '#f08300', '#8b5bb5', '#00a0a8', '#c48c31', '#d6478f'];

  /** 每個分支固定一個顏色 */
  function branchColors(names) {
    return Object.fromEntries(names.map((n, i) => [n, COLORS[i % COLORS.length]]));
  }

  /** commits 由新到舊；tips 依優先順序 [{name, sha}] */
  function layout(commits, tips) {
    const row = new Map(commits.map((c, i) => [c.sha, i]));
    const line = new Map();
    const lines = [];
    const follow = (sha, name) => {
      if (!row.has(sha) || line.has(sha)) return;
      const l = { name, first: row.get(sha), top: row.get(sha), bottom: row.get(sha) };
      lines.push(l);
      let s = sha;
      while (s && row.has(s) && !line.has(s)) {
        line.set(s, l);
        l.bottom = row.get(s);
        s = commits[l.bottom].parents[0];
      }
      if (s) l.bottom = row.has(s) ? row.get(s) : commits.length;
    };
    tips.forEach((t) => follow(t.sha, t.name));
    commits.forEach((c) => { follow(c.sha, null); c.parents.slice(1).forEach((p) => follow(p, null)); });
    // 合併的線會從合併點往下延伸，把那段也算進佔用範圍
    commits.forEach((c, i) => c.parents.slice(1).forEach((p) => { const l = line.get(p); if (l) l.top = Math.min(l.top, i); }));

    const columns = [];
    lines.forEach((l) => {
      let col = columns.findIndex((used) => used.every((u) => l.bottom < u.top || l.top > u.bottom));
      if (col < 0) col = columns.push([]) - 1;
      columns[col].push(l);
      l.col = col;
    });
    let extra = tips.length;
    lines.forEach((l) => { l.color = COLORS[(l.name ? tips.findIndex((t) => t.name === l.name) : extra++) % COLORS.length]; });

    const edges = [];
    commits.forEach((c, i) => c.parents.forEach((p, k) => {
      const from = line.get(c.sha);
      const to = line.get(p);
      const end = row.has(p) ? row.get(p) : commits.length;
      const branchOff = k === 0;
      edges.push({ fromCol: from.col, fromRow: i, toCol: to ? to.col : from.col, toRow: end, bend: branchOff ? 'end' : 'start', color: (branchOff ? from : to ?? from).color });
    }));
    return { nodes: commits.map((c) => ({ col: line.get(c.sha).col, color: line.get(c.sha).color })), edges, width: Math.max(1, columns.length) };
  }

  function edgePath(e, H, W, X) {
    const x1 = X + e.fromCol * W;
    const x2 = X + e.toCol * W;
    const y1 = e.fromRow * H + H / 2;
    const y2 = e.toRow * H + H / 2;
    if (x1 === x2) return `M${x1} ${y1}V${y2}`;
    const r = Math.min(H * 0.8, y2 - y1);
    return e.bend === 'end'
      ? `M${x1} ${y1}V${y2 - r}C${x1} ${y2 - r * 0.4} ${x2} ${y2 - r * 0.6} ${x2} ${y2}`
      : `M${x1} ${y1}C${x1} ${y1 + r * 0.6} ${x2} ${y1 + r * 0.4} ${x2} ${y1 + r}V${y2}`;
  }

  const api = { COLORS, branchColors, layout, edgePath };
  if (typeof module !== 'undefined') module.exports = api; else root.Graph = api;
})(this);
