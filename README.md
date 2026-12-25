# 版本小幫手 for Git

**繁體中文** · [简体中文](docs/zh-CN/README.md) · [English](docs/en/README.md) · [日本語](docs/ja/README.md) · [한국어](docs/ko/README.md) · [Deutsch](docs/de/README.md) · [Español](docs/es/README.md) · [Français](docs/fr/README.md) · [Italiano](docs/it/README.md) · [Português (Brasil)](docs/pt-BR/README.md) · [Русский](docs/ru/README.md) · [Tiếng Việt](docs/vi/README.md) · [ไทย](docs/th/README.md) · [Bahasa Indonesia](docs/id/README.md) <!-- languages -->

幫你的資料夾保留每一個版本，隨時可以回到過去。給完全不懂程式的人使用，全部用滑鼠操作，不需要輸入任何指令。

不用再存「最終版」、「最終版 2」、「真的最終版」。改壞了可以回到之前的樣子，想試試不同的做法，也不怕弄亂原本的檔案。

## 下載

| 你的電腦 | 安裝檔 |
| --- | --- |
| Mac（M1 或更新的 Apple 晶片，macOS 13 以上） | **[下載 Mac 版](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-mac-arm64.dmg)**（185 MB） |
| Windows 10 或 11（64 位元） | **[下載 Windows 版](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-win-x64.exe)**（153 MB） |

免費使用，也不需要另外安裝 Git。目前不支援 Intel 晶片的 Mac。

畫面可以切換成 14 種語言：繁體中文、简体中文、English、日本語、한국어、Deutsch、Español、Français、Italiano、Português (Brasil)、Русский、Tiếng Việt、ไทย、Bahasa Indonesia。第一次打開時會跟著電腦的語言，之後可以在「設定」切換。

**第一次使用？** 請看[圖文說明書](docs/guide.md)，從安裝開始，一步一步照著做。也可以[下載 PDF 版](https://github.com/boatman3132/version-helper-for-git/raw/main/docs/版本小幫手-使用說明書.pdf)，方便列印或傳給別人。

> **這是測試版。** 第一次使用時，請先用練習用的資料夾試試看。Windows 版已經在實際的電腦上確認可以安裝和自動更新，其他功能還沒有完整測試，遇到問題歡迎[告訴我們](https://github.com/boatman3132/version-helper-for-git/issues)。

![歷史紀錄：每一次儲存的版本都列在這裡，可以隨時回去看](docs/history.png)

### 在 Mac 上安裝

1. 打開下載的檔案，把「版本小幫手 for Git」拖到「應用程式」。
2. 第一次打開時，Mac 會顯示「未打開」，並說無法驗證這個 App。請按「完成」，**不要按「丟到垃圾桶」**。
3. 到「系統設定 → 隱私權與安全性」，往下捲到「安全性」，按「強制打開」。再問一次時，同樣按「強制打開」，並輸入這台 Mac 的密碼。

每次安裝後，只有第一次打開需要這樣做。

### 在 Windows 上安裝

1. 雙擊下載的檔案，就會自動安裝並開啟。如果瀏覽器提醒這個檔案不常見，請選擇保留。
2. 如果出現藍色的保護畫面，按「其他資訊」，再按「仍要執行」。
3. 之後也可以在任何資料夾按右鍵，選「用 版本小幫手 開啟」（Windows 11 在「顯示更多選項」裡）。

有些 Windows 11 電腦開著「智慧型應用程式控制」，會直接擋下沒有簽章的軟體，也沒有「仍要執行」可以按。這種電腦目前無法安裝。

### 為什麼會出現安全提醒？

軟體要付費取得 Apple 和 Windows 的開發者簽章，才不會出現提醒，這個免費的測試版還沒有簽章。請只從這個頁面下載。全部的程式碼都公開在這裡，不放心的話，可以請懂程式的朋友幫忙看。

### 更新

有新版本時，App 會在打開時問你要不要更新。按「更新」就會自動下載並換成新版，專案和設定都會保留。也可以選擇以後都自動更新，或是在「設定」裡改成不要檢查。

0.3.1 和更早的版本還沒有這個功能，請下載新的安裝檔，再安裝一次。

## 開始使用

1. 選擇或拖入一個資料夾，按「開始管理」。
2. 改完檔案後，在「儲存版本」看看改了哪裡，寫一句說明，按「儲存這個版本」。第一次會問你的名字，之後可以在「設定」修改。
3. 想回到過去時，到「歷史紀錄」選一個版本，按「轉移到這個版本」，先看看當時的樣子。看完可以回到最新版本；確定要用回當時的內容，再按「恢復成這個版本」。
4. 重要的版本可以加上標籤。版本多了以後，在「歷史紀錄」搜尋就找得到：標籤、說明、檔名、日期，或是改過的內容都可以，包括 Word、Excel 和 PDF 裡的字。

每個步驟的圖片，以及分支、還原和雲端備份的用法，都在[說明書](docs/guide.md)裡。

![儲存版本：左邊是改過的檔案，右邊是改了哪些內容](docs/save.png)

文字檔、圖片、Word（.docx）、Excel（.xlsx）和 PDF 都能直接看到改了哪裡。Word 和 PDF 會標出改過的字，Excel 會標出哪一格從什麼改成什麼：

<img src="docs/guide/excel.png" width="464" alt="預算.xlsx 改過的地方：住宿的單價從 3,600 改成 3,200，並多了保險這一列">

你的檔案都留在自己的電腦裡，App 不會蒐集任何資料。只有你自己設定「雲端備份」時，內容才會上傳到你指定的地方。App 會到 GitHub 查有沒有新版本，只讀取版本資訊，可以在「設定」關掉。

## 兩種模式

按左下角的「設定」就能切換（快速鍵：Mac 是 Command + 逗號，Windows 是 Ctrl + 逗號）。兩種模式用的是同一份紀錄，隨時可以換，不會影響檔案。

- **簡單模式**（預設）：只有最常用的功能，不需要懂 Git。
- **完整 Git 模式**：包含簡單模式的全部功能，再加上暫存區、暫時收起、重排等進階功能，一樣全部用滑鼠操作。

![設定：修改名字，選擇簡單模式或完整 Git 模式，以及有新版本時要怎麼更新](docs/modes.png)

<details>
<summary>功能對照表（附 Git 原詞）</summary>

兩種模式都有：

| 畫面上的說法 | Git 原詞 |
| --- | --- |
| 開始管理 | init（主分支為 main） |
| 儲存這個版本（可勾選檔案） | add + commit |
| 放棄修改（內容先移到垃圾桶） | restore |
| 取消上一次提交 | reset --soft |
| 轉移到這個版本 | checkout |
| 恢復成這個版本（記成新版本，不刪歷史） | restore + commit |
| 建立、切換、改名、刪除分支 | branch / switch |
| 合併分支、逐段選擇要保留哪一份 | merge |
| 歷史時間軸與路線圖 | log --graph |
| 搜尋歷史紀錄（標籤、說明、檔名、日期、改過的內容） | log --grep / -S |
| 另存舊版檔案 | show |
| 加上、刪除標籤（同步時雲端也會更新） | tag / tag -d |
| 忽略檔案 | .gitignore |
| 雲端備份、同步、下載專案 | remote / fetch / merge / push / clone |

只有完整 Git 模式才有：

| 畫面上的說法 | Git 原詞 |
| --- | --- |
| 加入、移出暫存區（整個檔案或其中一段） | stage / unstage / hunk |
| 併入上一個提交 | commit --amend |
| 暫時收起修改、放回來 | stash |
| 選擇合併的方式（包含壓成一個提交） | merge --no-ff / --ff / --squash |
| 重排分支 | rebase |
| 整理提交：改說明、換順序、併入前一個、移除 | rebase -i |
| 套用到目前的分支 | cherry-pick |
| 抵銷這個提交 | revert |
| 退回到這裡（三種方式） | reset --soft / --mixed / --hard |
| 抓取、拉取、推送、強制推送 | fetch / pull / push / push --force-with-lease |
| 多個遠端、推送標籤、刪除遠端的分支和標籤 | remote / push --tags / push --delete |
| 操作紀錄（可以找回離開分支的提交） | reflog |
| 逐行看是誰改的、單一檔案的歷史 | blame / log |

沒有包含：子模組（submodule）、多個工作資料夾（worktree）、二分搜尋（bisect）、逐行暫存、指令輸入視窗。

</details>

## 遇到問題或有建議

請到[問題回報](https://github.com/boatman3132/version-helper-for-git/issues)按「New issue」，寫下你做了什麼、看到什麼訊息（需要有 GitHub 帳號）。截圖前，請先確認畫面上沒有私人的內容。

## 授權

程式碼採用 [MIT 授權](LICENSE)，任何人都可以使用、修改和再發布。安裝檔裡附帶的 Git 等軟體有各自的授權，請看[第三方軟體授權](THIRD-PARTY-NOTICES.md)。

這不是 Git 官方軟體，和 Git 專案沒有關係。Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc., corporate home of the Git Project, in the United States and/or other countries.

## 給開發者

- `npm install`、`npm start`：開發模式（第一次啟動時會自動下載 Electron）
- `npm test`：核心功能測試
- `npm run test:ui`：以滑鼠操作真正的視窗測試（設定 `APP` 可改測打包後的執行檔）
- `npm run test:random`：隨機修改檔案和按各種功能，檢查內容不會消失、動作不會卡住
- `npm run docs`：用 14 種語言照著說明書操作真正的視窗，重新拍下 README 和說明書的畫面，並產生 PDF。後面加上語言代碼可以只做其中幾種，例如 `npm run docs -- en ja`
- 前面三種測試加上 `LIKE_WINDOWS=1`，會改用 Windows 內建 Git 的預設值
- `npm run test:update`：用打包好的 Mac App 真的自動更新一次（要先打包）
- `npm run build`：測試後同時打包 Mac 與 Windows 到 `dist/`，核對兩邊的程式一致，再執行一次自動更新（需要在 Apple 晶片的 Mac 上執行）
- 啟動過一次後，Mac 上可以雙擊 `開啟測試版.command` 邊改邊測試，程式一有修改，App 就會自動更新並回到原本的資料夾。打開的資料夾是真的，請用練習用的資料夾

`src/core` 是 Git 操作、搜尋和自動更新，`src/main` 是視窗與系統功能，`src/renderer` 是畫面。`src/lang` 是翻譯，一種語言一個檔案，左邊是原文，右邊是翻譯，改過後用 `npm test` 檢查有沒有漏掉。`core` 和 `renderer` 裡的 `full.js` 是完整 Git 模式多出來的部分。Mac 與 Windows 共用全部程式。
