# 版本小幫手 for Git

給完全不懂程式的人使用的圖形化 Git（Electron，介面為繁體中文）。公開在 https://github.com/boatman3132/version-helper-for-git ，MIT 授權。

## 必須遵守
- **Mac 與 Windows 版永遠同步**：任何修改或除錯都要同時適用兩邊，使用同一個版本號，並一起重新產生兩個安裝檔。只發生在一邊的問題，也要檢查另一邊。
- 程式完全共用 `src/`。平台差異只放在 `src/core/platform.js`、`src/main/main.js` 的視窗設定，以及 `style.css` 的 `.win32`。
- 使用者不需要輸入任何指令；用詞以白話為主，Git 原詞用小字附在旁邊。
- 會動到使用者檔案的操作，先確認沒有未儲存的修改；放棄的內容移到垃圾桶／資源回收筒。
- **兩種模式**：由使用者在設定中選擇，預設是「簡單模式」。簡單模式維持精簡；進階功能（包含暫時收起 Stash）只放在「完整 Git 模式」。修改共用的功能時，兩種模式都要測試。
- **名稱**：Git 是註冊商標，其他軟體只能用「某某 for Git」的寫法，所以名稱固定是「版本小幫手 for Git」，檔名用 `VersionHelper`。0.2.0 以前叫「Git簡易版」；內部代號 `git-simple`（appId、登錄機碼、`.git` 裡的檔名）不要改，否則已經安裝的人無法直接更新。
- **說明書**：`docs/guide.md` 是給使用者看的說明書。畫面上的文字或操作步驟有改時，要一起修改，再執行 `npm run docs` 更新畫面和 PDF。
- **這個專案是公開的**：不要放進私人資料；提交時用這個 repo 設定好的作者（GitHub noreply 信箱）。

## 程式的位置
- `src/core/git.js`：兩種模式共用的 Git 操作；`src/core/full.js`：完整模式多出來的
- `src/renderer/app.js`：共用畫面與簡單模式；`src/renderer/full.js`：完整模式多出來的畫面
- 會強制寫回檔案的 Git 指令，前面要先呼叫 `ensureNotCovering`／`ensureNoClobber`；處理衝突途中的取消、略過、繼續，要包在 `keepEdits` 裡，才不會弄丟使用者另外改過的檔案

## 指令
- `npm run build`：測試 → 同時打包 Mac、Windows → 核對兩邊內容一致（交付前一律用這個）
- `npm test`、`npm run test:ui`：核心測試、視窗操作測試
- 前面加上 `LIKE_WINDOWS=1`（三種測試都可以）：改用 Windows 內建 Git 的預設值，主要是文字檔會自動換成 CRLF。`npm run build` 會自動多跑一次核心測試
- `npm run test:random`：隨機亂按，檢查使用者寫過的內容不會消失（約 1 分鐘）。改到會動檔案的程式時一定要跑
- `npm run docs`：照著說明書操作真正的 App，步驟不符會直接失敗；通過後更新 `docs/` 裡的畫面和 PDF（約 6 秒，會跳出視窗）
- `開啟測試版.command`：Mac 上免安裝測試，修改後自動更新

## 發布新版本（使用者要求時才做）
1. 修改 `package.json`、`package-lock.json` 的版本，以及 README 的下載連結（打包時會核對）。附帶的 Git、Electron 等版本有變時，同時更新 `THIRD-PARTY-NOTICES.md`。再執行 `npm run docs`，PDF 上才會是新的版本。
2. `npm run build`，再用 `APP=…` 對打包好的 Mac App 跑一次 `npm run test:ui`。
3. 推送程式碼後分三步發布：`gh release create v<版本> --draft` 建立草稿 → `gh release upload` 上傳 Mac 和 Windows 的安裝檔 → 兩個都完成後，才用 `gh release edit v<版本> --draft=false` 公開。不要一次做完：最後一步逾時的話，gh 會把整個草稿刪掉。
4. 從公開網址重新下載兩個安裝檔，核對和 `dist/` 完全相同。

## 注意
- 這台 Mac 無法執行 Windows 版。`LIKE_WINDOWS=1` 只模擬 Git 的設定，不能代表真的在 Windows 執行過；回報時要說清楚 Windows 沒有實際執行過。
- electron-builder 在 Mac 打包時會略過 `.dll`，所以內建的 Git 必須走 `extraResources`。
