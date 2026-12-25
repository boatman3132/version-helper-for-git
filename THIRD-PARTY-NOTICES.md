# 第三方軟體授權 Third-party notices

「版本小幫手 for Git」的安裝檔裡附帶下列軟體，它們各有自己的授權條款。
授權全文放在安裝後的 `licenses` 資料夾，以及原始碼的 `build/licenses`。

The installers bundle the following software, each under its own licence.
Full licence texts are in the `licenses` folder of the installed app.

| 軟體 Software | 版本 Version | 授權 Licence | 對應的原始碼 Source |
| --- | --- | --- | --- |
| Git（Mac 版安裝檔） | 2.56.1 | GPL-2.0 | https://github.com/git/git/tree/v2.56.1 |
| Git for Windows（Windows 版安裝檔） | 2.56.1.windows.1 | GPL-2.0 | https://github.com/git-for-windows/git/tree/v2.56.1.windows.1 |
| dugite-native（上面兩份 Git 的編譯與打包方式） | 2.56.1-1 | GPL-2.0 | https://github.com/desktop/dugite-native/tree/v2.56.1-1 |
| dugite | 3.3.4 | MIT | https://github.com/desktop/dugite |
| Git LFS | 3.8.1 | MIT | https://github.com/git-lfs/git-lfs/tree/v3.8.1 |
| Git Credential Manager | 2.9.1 | MIT | https://github.com/git-ecosystem/git-credential-manager |
| pdf.js（pdfjs-dist，讀取 PDF 的文字） | 6.5.438 | Apache-2.0 | https://github.com/mozilla/pdf.js/tree/v6.5.438 |
| Adobe CMap Resources（pdf.js 附帶的中日韓文字對照表） | 隨 pdf.js 提供 | BSD-3-Clause | https://github.com/adobe-type-tools/cmap-resources |
| core-js（pdf.js 附帶） | 3.51.0 | MIT | https://github.com/zloirock/core-js/tree/v3.51.0 |
| Electron | 45.8.2 | MIT | https://github.com/electron/electron/tree/v45.8.2 |

- Git 的執行檔直接取自 dugite-native 發布的檔案，沒有修改。App 是以獨立程式的方式呼叫 Git。
  The Git binaries are taken unmodified from the dugite-native release and are run as a separate program.
- Electron 內含 Chromium、Node.js 等軟體，授權全文在安裝後的 `LICENSES.chromium.html`。
  Licences for Chromium, Node.js and other components of Electron are in `LICENSES.chromium.html`.
- Windows 版的 Git 還包含 OpenSSL、curl、zlib 等元件，授權全文在安裝後的 `resources/git/usr/share/licenses` 和 `resources/git/ucrt64/share/licenses`。
  Licences for the other components shipped with Git for Windows are in those two folders.

如果上面的原始碼連結失效，請到 https://github.com/boatman3132/version-helper-for-git/issues 告訴我們。

Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc.,
corporate home of the Git Project, in the United States and/or other countries.
「版本小幫手 for Git」不是 Git 官方軟體，和 Git 專案、Software Freedom Conservancy 沒有關係。
