'use strict';
/** 測試更新用的假下載頁：只在這台電腦上，回答的格式和 GitHub 一樣 */
const { createHash, randomBytes } = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const { updateFile } = require('../src/core/platform');

const NOTES = `給完全不懂程式的人使用的版本管理工具。

## 要下載哪一個？

| 你的電腦 | 下載 |
| --- | --- |

## 這個版本改了什麼

**歷史紀錄更好找**

- 可以輸入文字尋找版本，詳細用法請看[說明書](https://example.invalid)。
- 重要的版本會用 \`標籤\` 標示出來。

**修正的問題**

- 檔案很多時，畫面不會再停住。

## 安裝說明

這一段不會顯示在 App 裡。
`;

/**
 * file：要給的檔案；沒有的話，產生 size 大小的假檔案。seconds：大約花幾秒傳完
 * 回傳的 site 可以隨時改：status 回答的狀態、hold 傳到一半先停住、cut 傳到幾個位元組就斷線、body 和 release 換掉內容、range 能不能接著下載
 */
async function serve({ version = '9.9.9', file, size = 3e6, seconds = 0, notes = NOTES } = {}) {
  const data = file ? fs.readFileSync(file) : randomBytes(size);
  const site = { status: 200, cut: Infinity, body: data, range: true, seconds, asked: [], seen: [] };
  const name = updateFile(version);
  const server = http.createServer(async (req, res) => {
    site.asked.push(`${req.url}${req.headers.range ? ` ${req.headers.range}` : ''}`);
    site.seen.push(req.headers);
    if (req.url === '/latest') {
      if (site.status === 'hang') return;
      if (site.status !== 200) return res.writeHead(site.status).end('{"message":"x"}');
      if (site.page) return res.end(site.page);
      return res.end(JSON.stringify({ tag_name: `v${version}`, draft: false, prerelease: false, body: notes, ...site.release,
        assets: [{ name: 'other.txt', state: 'uploaded', size: 1 }, { name, state: 'uploaded', size: data.length, digest: `sha256:${createHash('sha256').update(data).digest('hex')}`, browser_download_url: `http://127.0.0.1:${server.address().port}/files/${name}`, ...site.asset }] }));
    }
    if (site.gone) return res.writeHead(404).end();
    const from = site.range ? Number(/^bytes=(\d+)-$/.exec(req.headers.range ?? '')?.[1] ?? 0) : 0;
    res.writeHead(from ? 206 : 200, { 'Content-Length': site.body.length - from });
    const step = Math.max(1, Math.ceil(site.body.length / 40));
    for (let i = from; i < site.body.length && !res.destroyed; i += step) {
      if (i >= site.cut) return site.stall ? undefined : res.destroy();
      while (site.hold && i >= site.body.length / 2 && !res.destroyed) await new Promise((r) => { setTimeout(r, 20); });
      res.write(site.body.subarray(i, Math.min(i + step, site.cut)));
      if (site.seconds) await new Promise((r) => { setTimeout(r, (site.seconds * 1000) / 40); });
    }
    res.end();
  });
  await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
  server.unref();
  /** 換成發布另一個版本 */
  const publish = (v) => { site.release = { tag_name: `v${v}` }; site.asset = { name: updateFile(v) }; };
  return Object.assign(site, { url: `http://127.0.0.1:${server.address().port}/latest`, version, name, publish, close: () => { server.closeAllConnections(); server.close(); } });
}

module.exports = { serve, NOTES };
