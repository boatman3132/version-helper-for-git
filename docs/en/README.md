# Version Helper for Git

[繁體中文](../../README.md) · [简体中文](../zh-CN/README.md) · **English** · [日本語](../ja/README.md) · [한국어](../ko/README.md) · [Deutsch](../de/README.md) · [Español](../es/README.md) · [Français](../fr/README.md) · [Italiano](../it/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Русский](../ru/README.md) · [Tiếng Việt](../vi/README.md) · [ไทย](../th/README.md) · [Bahasa Indonesia](../id/README.md) <!-- languages -->

Keep every version of your folder and go back in time whenever you like. Made for people who know nothing about programming: everything is done with the mouse, with no commands to type.

No more “final”, “final 2” and “really final”. If something breaks, go back to how it was. If you want to try a different approach, your original files stay safe.

## Download

| Your computer | Installer |
| --- | --- |
| Mac (M1 or newer Apple chip, macOS 13 or later) | **[Download for Mac](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-mac-arm64.dmg)** (185 MB) |
| Windows 10 or 11 (64-bit) | **[Download for Windows](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-win-x64.exe)** (153 MB) |

It’s free, and you don’t need to install Git separately. Macs with an Intel chip aren’t supported at the moment.

The app is available in 14 languages: 繁體中文, 简体中文, English, 日本語, 한국어, Deutsch, Español, Français, Italiano, Português (Brasil), Русский, Tiếng Việt, ไทย, Bahasa Indonesia. The first time you open it, it uses the language of your computer. You can change it later in “Settings”.

**First time here?** Follow the [illustrated guide](guide.md) step by step, starting with the installation. You can also [download it as a PDF](https://github.com/boatman3132/version-helper-for-git/raw/main/docs/en/VersionHelper-guide.pdf) to print or share.

> **This is a test version.** Please try it with a practice folder first. On Windows, installing and automatic updates have been confirmed on a real computer, but the other features haven’t been fully tested yet. If you run into a problem, please [tell us](https://github.com/boatman3132/version-helper-for-git/issues).

![History: every version you’ve saved is listed here, and you can go back to any of them](history.webp)

### Install on a Mac

1. Open the downloaded file and drag “Version Helper for Git” into “Applications”.
2. Open it from “Applications”. Your Mac will say that the app was not opened. Click **“Done”**, not “Move to Trash”.
3. Open “System Settings”, go to “Privacy & Security”, scroll down to “Security” and click **“Open Anyway”**. When you’re asked again, click **“Open Anyway”** once more and enter the password for this Mac.

You only need to do this the first time you open the app after each installation.

### Install on Windows

1. Double-click the downloaded file. The app installs itself and opens. If your browser warns you that this file isn’t commonly downloaded, choose to keep it.
2. If a blue protection screen appears, click **“More info”**, then **“Run anyway”**.
3. Later, you can also right-click any folder and choose “Open with Version Helper” (on Windows 11, it’s under “Show more options”).

Some Windows 11 computers have Smart App Control turned on. It blocks unsigned software completely, without offering **“Run anyway”**. The app can’t be installed on these computers at the moment.

### Why is there a security warning?

Software only opens without a warning if the developer pays for a signature from Apple and Microsoft. This free test version isn’t signed yet. Please download it only from this page. All the code is public here, so if you have doubts, you can ask a friend who knows programming to take a look.

### Updates

When there’s a new version, the app asks you when you open it. Click “Update” and it downloads and installs the new version by itself. Your projects and settings are kept. You can also choose to always update automatically, or turn off the check in “Settings”.

Version 0.3.1 and earlier don’t have this feature. Please download the new installer and install it again.

## Getting started

1. Choose a folder or drag one in, then click “Start managing”.
2. After you’ve edited your files, see what changed under “Save version”, write a short description and click “Save this version”. You’ll be asked for your name the first time, and you can change it later in “Settings”.
3. To go back in time, pick a version in “History” and click “Go to this version” to see how things looked. When you’ve finished looking, go back to the latest version. If you’re sure you want the old content back, click “Restore this version”.
4. You can tag important versions. Once you have many versions, use the search in “History”: it finds tags, descriptions, file names, dates and changed text, including text in Word, Excel and PDF files.

The [guide](guide.md) has pictures of each step and also covers branches, undoing changes and cloud backup.

![Save version: the changed files are on the left, and what changed is on the right](save.webp)

You can see what changed directly in text files, pictures, Word (.docx), Excel (.xlsx) and PDF files. In Word and PDF files, the changed words are marked. In Excel files, you can see which cell changed from what to what:

<img src="guide/excel.webp" width="464" alt="Changes in budget.xlsx: the hotel price went from 3,600 to 3,200, and a row for insurance was added">

Your files stay on your own computer, and the app doesn’t collect any data. Content is uploaded only if you set up “Cloud backup” yourself, and only to the place you choose. The app checks GitHub for new versions. It only reads version information, and you can turn this off in “Settings”.

## Two modes

Click “Settings” in the bottom left corner to switch (shortcut: Command + comma on a Mac, Ctrl + comma on Windows). Both modes use the same history, so you can switch at any time without affecting your files.

- **Simple mode** (default): only the features you need most. No knowledge of Git required.
- **Full Git mode**: everything in Simple mode, plus advanced features such as staging, stashing and rebasing, all with the mouse as well.

![Settings: change your name, choose a mode, and decide how to update when there’s a new version](modes.webp)

<details>
<summary>Feature list (with Git terms)</summary>

In both modes:

| In the app | Git term |
| --- | --- |
| Start managing (the main branch is called main) | init（主分支為 main） |
| Save this version (you can choose which files) | add + commit |
| Discard changes (the content goes to the Trash first) | restore |
| Undo the last save | reset --soft |
| Go to this version | checkout |
| Restore this version (saved as a new version, history is kept) | restore + commit |
| Create, switch, rename and delete branches | branch / switch |
| Merge branches and choose which side to keep, section by section | merge |
| History as a timeline and a graph | log --graph |
| Search the history (tags, descriptions, file names, dates, changed content) | log --grep / -S |
| Save a copy of an old file | show |
| Add and delete tags (also updated in the cloud when you sync) | tag / tag -d |
| Ignore files | .gitignore |
| Cloud backup, sync, download a project | remote / fetch / merge / push / clone |

Only in Full Git mode:

| In the app | Git term |
| --- | --- |
| Stage and unstage (a whole file or part of it) | stage / unstage / hunk |
| Amend the last commit | commit --amend |
| Stash changes and put them back | stash |
| Choose how to merge (including squashing into one commit) | merge --no-ff / --ff / --squash |
| Rebase a branch | rebase |
| Tidy up commits: reword, reorder, squash, drop | rebase -i |
| Apply a commit to the current branch | cherry-pick |
| Revert a commit | revert |
| Reset to here (three ways) | reset --soft / --mixed / --hard |
| Fetch, pull, push, force push | fetch / pull / push / push --force-with-lease |
| Several remotes, pushing tags, deleting remote branches and tags | remote / push --tags / push --delete |
| Activity log (can recover commits that no branch points to) | reflog |
| See who changed each line, history of a single file | blame / log |

Not included: submodules, multiple working trees (worktree), bisect, staging single lines, a command-line window.

</details>

## Problems and suggestions

Go to the [issues page](https://github.com/boatman3132/version-helper-for-git/issues), click “New issue”, and describe what you did and what message you saw (you need a GitHub account). Before taking a screenshot, please make sure nothing private is visible.

## License

The code is under the [MIT License](../../LICENSE), so anyone can use, change and redistribute it. The installers include Git and other software with their own licenses. See the [third-party notices](../../THIRD-PARTY-NOTICES.md).

This isn’t official Git software and has no connection with the Git project. Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc., corporate home of the Git Project, in the United States and/or other countries.

## For developers

- `npm install`, `npm start`: development mode (Electron is downloaded automatically on the first start)
- `npm test`: core tests
- `npm run test:ui`: tests that operate the real window with the mouse (set `APP` to test a packaged app instead)
- `npm run test:random`: changes files and clicks features at random, checking that no content disappears and nothing gets stuck
- `npm run docs`: follows the guide in the real window in all 14 languages, takes the pictures for the READMEs and guides again, and creates the PDFs. Add language codes to do only some of them, for example `npm run docs -- en ja`
- Add `LIKE_WINDOWS=1` to any of the three tests above to use the default settings of the Git included in the Windows version
- `npm run test:update`: really updates the packaged Mac app once (package it first)
- `npm run build`: runs the tests, packages the Mac and Windows versions into `dist/`, checks that both contain the same code, and runs one automatic update (requires a Mac with an Apple chip)
- After you’ve started it once, you can double-click `開啟測試版.command` on a Mac to test while you edit. The app updates itself whenever the code changes and goes back to the same folder. The folders you open are real, so use a practice folder

`src/core` contains the Git operations, search and automatic updates, `src/main` the windows and system features, and `src/renderer` the screens. `src/lang` contains the translations, one file per language, with the original on the left and the translation on the right. After changing them, run `npm test` to check that nothing is missing. The `full.js` files in `core` and `renderer` hold the extra parts of Full Git mode. The Mac and Windows versions share all the code.
