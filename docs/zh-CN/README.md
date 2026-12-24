# 版本小帮手 for Git

[繁體中文](../../README.md) · **简体中文** · [English](../en/README.md) · [日本語](../ja/README.md) · [한국어](../ko/README.md) · [Deutsch](../de/README.md) · [Español](../es/README.md) · [Français](../fr/README.md) · [Italiano](../it/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Русский](../ru/README.md) · [Tiếng Việt](../vi/README.md) · [ไทย](../th/README.md) · [Bahasa Indonesia](../id/README.md) <!-- languages -->

帮你的文件夹保留每一个版本，随时可以回到过去。给完全不懂编程的人使用，全部用鼠标操作，不需要输入任何命令。

不用再存“最终版”、“最终版 2”、“真的最终版”。改坏了可以回到之前的样子，想试试不同的做法，也不怕弄乱原本的文件。

## 下载

| 你的电脑 | 安装文件 |
| --- | --- |
| Mac（M1 或更新的 Apple 芯片，macOS 13 以上） | **[下载 Mac 版](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-mac-arm64.dmg)**（185 MB） |
| Windows 10 或 11（64 位） | **[下载 Windows 版](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-win-x64.exe)**（153 MB） |

免费使用，也不需要另外安装 Git。目前不支持 Intel 芯片的 Mac。

画面可以切换成 14 种语言：繁體中文、简体中文、English、日本語、한국어、Deutsch、Español、Français、Italiano、Português (Brasil)、Русский、Tiếng Việt、ไทย、Bahasa Indonesia。第一次打开时会跟随电脑的语言，之后可以在“设置”里切换。

**第一次使用？** 请看[图文说明书](guide.md)，从安装开始，一步一步照着做。也可以[下载 PDF 版](https://github.com/boatman3132/version-helper-for-git/raw/main/docs/zh-CN/VersionHelper-guide.pdf)，方便打印或发给别人。

> **这是测试版。** 第一次使用时，请先用练习用的文件夹试试看。Windows 版已经在实际的电脑上确认可以安装和自动更新，其他功能还没有完整测试，遇到问题欢迎[告诉我们](https://github.com/boatman3132/version-helper-for-git/issues)。

![历史记录：每一次保存的版本都列在这里，可以随时回去看](history.webp)

### 在 Mac 上安装

1. 打开下载的文件，把“版本小帮手 for Git”拖到“应用程序”。
2. 从“应用程序”打开它。Mac 会提示没有打开这个 App，请点 **“完成”**，不要点“移到废纸篓”。
3. 打开“系统设置”里的“隐私与安全性”，往下滚动到“安全性”，点 **“仍要打开”**。再问一次时，同样点 **“仍要打开”**，并输入这台 Mac 的密码。

每次安装后，只有第一次打开需要这样做。

### 在 Windows 上安装

1. 双击下载的文件，就会自动安装并打开。如果浏览器提醒这个文件不常见，请选择保留。
2. 如果出现蓝色的保护画面，点 **“更多信息”**，再点 **“仍要运行”**。
3. 之后也可以在任何文件夹上点右键，选“用 版本小帮手 打开”（Windows 11 在“显示更多选项”里）。

有些 Windows 11 电脑开着“智能应用控制”（Smart App Control），会直接拦下没有签名的软件，也没有 **“仍要运行”** 可以点。这种电脑目前无法安装。

### 为什么会出现安全提醒？

软件要付费取得 Apple 和微软的开发者签名，才不会出现提醒，这个免费的测试版还没有签名。请只从这个页面下载。全部的代码都公开在这里，不放心的话，可以请懂编程的朋友帮忙看。

### 更新

有新版本时，App 会在打开时问你要不要更新。点“更新”就会自动下载并换成新版，项目和设置都会保留。也可以选择以后都自动更新，或是在“设置”里改成不要检查。

0.3.1 和更早的版本还没有这个功能，请下载新的安装文件，再安装一次。

## 开始使用

1. 选择或拖入一个文件夹，点“开始管理”。
2. 改完文件后，在“保存版本”看看改了哪里，写一句说明，点“保存这个版本”。第一次会问你的名字，之后可以在“设置”里修改。
3. 想回到过去时，到“历史记录”选一个版本，点“转移到这个版本”，先看看当时的样子。看完可以回到最新版本；确定要用回当时的内容，再点“恢复成这个版本”。
4. 重要的版本可以加上标签。版本多了以后，在“历史记录”搜索就找得到：标签、说明、文件名、日期，或是改过的内容都可以，包括 Word、Excel 和 PDF 里的字。

每个步骤的图片，以及分支、还原和云端备份的用法，都在[说明书](guide.md)里。

![保存版本：左边是改过的文件，右边是改了哪些内容](save.webp)

文字文件、图片、Word（.docx）、Excel（.xlsx）和 PDF 都能直接看到改了哪里。Word 和 PDF 会标出改过的字，Excel 会标出哪一格从什么改成什么：

<img src="guide/excel.webp" width="464" alt="预算.xlsx 改过的地方：住宿的单价从 3,600 改成 3,200，并多了保险这一行">

你的文件都留在自己的电脑里，App 不会收集任何数据。只有你自己设置“云端备份”时，内容才会上传到你指定的地方。App 会到 GitHub 查有没有新版本，只读取版本信息，可以在“设置”里关掉。

## 两种模式

点左下角的“设置”就能切换（快捷键：Mac 是 Command + 逗号，Windows 是 Ctrl + 逗号）。两种模式用的是同一份记录，随时可以换，不会影响文件。

- **简单模式**（默认）：只有最常用的功能，不需要懂 Git。
- **完整 Git 模式**：包含简单模式的全部功能，再加上暂存区、暂时收起、变基等高级功能，一样全部用鼠标操作。

![设置：修改名字，选择模式，以及有新版本时要怎么更新](modes.webp)

<details>
<summary>功能对照表（附 Git 原词）</summary>

两种模式都有：

| 画面上的说法 | Git 原词 |
| --- | --- |
| 开始管理 | init（主分支為 main） |
| 保存这个版本（可勾选文件） | add + commit |
| 放弃修改（内容先移到废纸篓） | restore |
| 取消上一次提交 | reset --soft |
| 转移到这个版本 | checkout |
| 恢复成这个版本（记成新版本，不删历史） | restore + commit |
| 创建、切换、改名、删除分支 | branch / switch |
| 合并分支、逐段选择要保留哪一份 | merge |
| 历史时间轴与路线图 | log --graph |
| 搜索历史记录（标签、说明、文件名、日期、改过的内容） | log --grep / -S |
| 另存旧版文件 | show |
| 加上、删除标签（同步时云端也会更新） | tag / tag -d |
| 忽略文件 | .gitignore |
| 云端备份、同步、下载项目 | remote / fetch / merge / push / clone |

只有完整 Git 模式才有：

| 画面上的说法 | Git 原词 |
| --- | --- |
| 加入、移出暂存区（整个文件或其中一段） | stage / unstage / hunk |
| 并入上一个提交 | commit --amend |
| 暂时收起修改、放回来 | stash |
| 选择合并的方式（包含压成一个提交） | merge --no-ff / --ff / --squash |
| 变基 | rebase |
| 整理提交：改说明、换顺序、并入前一个、移除 | rebase -i |
| 应用到当前的分支 | cherry-pick |
| 抵消这个提交 | revert |
| 退回到这里（三种方式） | reset --soft / --mixed / --hard |
| 抓取、拉取、推送、强制推送 | fetch / pull / push / push --force-with-lease |
| 多个远程、推送标签、删除远程的分支和标签 | remote / push --tags / push --delete |
| 操作记录（可以找回离开分支的提交） | reflog |
| 逐行看是谁改的、单个文件的历史 | blame / log |

没有包含：子模块（submodule）、多个工作文件夹（worktree）、二分查找（bisect）、逐行暂存、命令输入窗口。

</details>

## 遇到问题或有建议

请到[问题反馈](https://github.com/boatman3132/version-helper-for-git/issues)点“New issue”，写下你做了什么、看到什么信息（需要有 GitHub 账号）。截图前，请先确认画面上没有私人的内容。

## 许可

代码采用 [MIT 许可证](../../LICENSE)，任何人都可以使用、修改和再发布。安装文件里附带的 Git 等软件有各自的许可，请看[第三方软件许可](../../THIRD-PARTY-NOTICES.md)。

这个软件不是 Git 官方软件，和 Git 项目没有关系。Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc., corporate home of the Git Project, in the United States and/or other countries.

## 给开发者

- `npm install`、`npm start`：开发模式（第一次启动时会自动下载 Electron）
- `npm test`：核心功能测试
- `npm run test:ui`：用鼠标操作真正的窗口来测试（设置 `APP` 可改测打包后的程序）
- `npm run test:random`：随机修改文件和点击各种功能，检查内容不会消失、动作不会卡住
- `npm run docs`：用 14 种语言照着说明书操作真正的窗口，重新拍下 README 和说明书的画面，并生成 PDF。后面加上语言代码可以只做其中几种，例如 `npm run docs -- en ja`
- 前面三种测试加上 `LIKE_WINDOWS=1`，会改用 Windows 内置 Git 的默认值
- `npm run test:update`：用打包好的 Mac App 真的自动更新一次（要先打包）
- `npm run build`：测试后同时打包 Mac 与 Windows 到 `dist/`，核对两边的程序一致，再执行一次自动更新（需要在 Apple 芯片的 Mac 上执行）
- 启动过一次后，Mac 上可以双击 `開啟測試版.command` 边改边测试，代码一有修改，App 就会自动更新并回到原本的文件夹。打开的文件夹是真的，请用练习用的文件夹

`src/core` 是 Git 操作、搜索和自动更新，`src/main` 是窗口与系统功能，`src/renderer` 是画面。`src/lang` 是翻译，一种语言一个文件，左边是原文，右边是翻译，改过后用 `npm test` 检查有没有漏掉。`core` 和 `renderer` 里的 `full.js` 是完整 Git 模式多出来的部分。Mac 与 Windows 共用全部代码。
