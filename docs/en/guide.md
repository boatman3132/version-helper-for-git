# Version Helper User Guide

[繁體中文](../guide.md) · [简体中文](../zh-CN/guide.md) · **English** · [日本語](../ja/guide.md) · [한국어](../ko/guide.md) · [Deutsch](../de/guide.md) · [Español](../es/guide.md) · [Français](../fr/guide.md) · [Italiano](../it/guide.md) · [Português (Brasil)](../pt-BR/guide.md) · [Русский](../ru/guide.md) · [Tiếng Việt](../vi/guide.md) · [ไทย](../th/guide.md) · [Bahasa Indonesia](../id/guide.md) <!-- languages -->

This guide is for people using Version Helper for the first time. You don’t need to know anything about programming or Git, and you can do everything with the mouse.

Text shown like **“Save this version”** is a button or label that you’ll see on the screen. The Windows version looks almost the same as the pictures here.

> **Only want the basics?** Read chapters 1 to 4 and you’re ready to start. Come back to the rest when you need it.

1. [What it does for you](#1-what-it-does-for-you)
2. [Install](#2-install)
3. [Your first time](#3-your-first-time)
4. [Everyday use](#4-everyday-use)
5. [Go back in time](#5-go-back-in-time)
6. [Broken files and wrong saves](#6-broken-files-and-wrong-saves)
7. [Try a different approach](#7-try-a-different-approach)
8. [Back up to the cloud](#8-back-up-to-the-cloud)
9. [Common questions](#9-common-questions)
10. [Everything on one page](#10-everything-on-one-page)

## 1. What it does for you

Does your folder contain “Report”, “Report final”, “Report final 2” and “Report really final”?

With Version Helper, you keep just one copy of each file. Every time you finish a stage of your work, click **“Save this version”**, and it remembers exactly how the whole folder looked. If something goes wrong or you change your mind, you can go back at any time.

It works like a save point in a video game. Once you’ve saved, you can try anything without worrying.

| Words you’ll see | What they mean |
| --- | --- |
| Folder | The place where you keep your files. Version Helper looks after all the files inside it. |
| Version, also called a commit | A save point: how the whole folder looked at that moment. |
| Branch | A separate path for the same content, where you can try things safely. You won’t need it until chapter 7. |

**How is this different from saving normally?** When you save in Word, only the latest state is kept. When you save a version in Version Helper, every state is kept. So do both: save in Word first, then save a version in Version Helper.

## 2. Install

Go to the [download page](https://github.com/boatman3132/version-helper-for-git/blob/main/docs/en/README.md#download) and download the installer for your computer.

### Mac

You need an M1 chip or newer, and macOS 13 or later. To check, click the Apple menu in the top left corner of the screen, then “About This Mac”. If you see “Chip”, you’re fine. If you see “Processor”, your Mac isn’t supported at the moment.

1. Open the downloaded file and drag “Version Helper for Git” into “Applications”.
2. Open it from “Applications”. Your Mac will say that the app was not opened. Click **“Done”**, not “Move to Trash”.
3. Open “System Settings”, go to “Privacy & Security”, scroll down to “Security” and click **“Open Anyway”**. When you’re asked again, click **“Open Anyway”** once more and enter the password for this Mac.

### Windows 10 or 11

1. Double-click the downloaded file. The app installs itself and opens. If your browser warns you that this file isn’t commonly downloaded, choose to keep it.
2. If a blue protection screen appears, click **“More info”**, then **“Run anyway”**. If there is no **“Run anyway”**, the settings on this computer don’t allow it, and the app can’t be installed for now.

> **Why is there a security warning?** Software only opens without a warning if the developer pays for a signature from Apple and Microsoft. This free test version isn’t signed yet, so you need to do this each time you install it. Please download it only from the page above.

## 3. Your first time

Try it with a practice folder first. Once you’re used to it, use it for your important work.

### Step 1: Choose a folder

Open Version Helper and click **“Choose folder”**, or drag a folder into the window.

<img src="guide/start.webp" width="760" alt="The start screen, with “Choose folder” in the middle">

> Choose a folder that holds just one project, such as a travel booklet. Don’t choose your whole “Documents” folder or “Desktop”.

### Step 2: Start managing

Click **“Start managing”**. This step doesn’t change any of your files.

<img src="guide/begin.webp" width="405" alt="A question asking whether to start managing versions, with “Start managing” at the bottom right">

### Step 3: Save the first version

You’ll now see this screen. Follow the numbers in the picture:

<img src="guide/first.webp" width="760" alt="The screen for saving a version, with the file list, the description box and “Save this version” marked">

- ① All the files in the folder are listed here and already ticked.
- ② Write a short description. You can also leave it empty, and one will be added for you.
- ③ Click **“Save this version”**.

The first time you save, you’ll be asked for your name, so that each version shows who saved it. You can leave the email address empty. Click **“OK”** and you’re done. You won’t be asked again, and you can change your name later in **“Settings”**.

You now have your first save point.

## 4. Everyday use

There are only three things to do each time:

1. Open a file the way you normally do, edit it and save it.
2. Go back to Version Helper. The files you changed are listed automatically.
3. Write a short description and click **“Save this version”**.

<img src="guide/save.webp" width="760" alt="The screen after files have been edited, with the changed files, the changes, the description box and “Save this version” marked">

- ① The files you changed. If you don’t want to include one this time, untick it.
- ② What changed. Green was added and red was removed.
- ③ Describe what you changed. A clear description makes the version easier to find later.
- ④ Click here and you have a new save point. If you unticked a file, the button says something like **“Save 1 selected file”** instead. Click it in the same way.

**You can also see what changed in Word, Excel and PDF files.** In Word files, the changed words are marked:

<img src="guide/word.webp" width="464" alt="Changes in proposal.docx: the cost went from NT$5,650 to NT$5,450, and a line about signing up was added">

In Excel files, the changed cells are marked. You didn’t edit the grey cells yourself. They contain formula results that changed as a consequence:

<img src="guide/excel.webp" width="464" alt="Changes in budget.xlsx: the hotel price went from 3,600 to 3,200, and a row for insurance was added">

In PDF files, the changed words are marked too, together with the page number:

<img src="guide/pdf.webp" width="464" alt="Changes on page 2 of information.pdf: the meeting time went from 7:30 to 7:10, and a reminder to bring the health insurance card was added">

Only text and numbers are compared. If you changed just the font, color or layout, you’ll see **“The text hasn’t changed”**.

If you add a page near the start of a Word file or PDF, every page number in the table of contents shifts. If you add a reference, a later [3] becomes [4]. You didn’t change these numbers yourself, so they aren’t marked one by one. You’ll just see one line at the top, such as **“5 page numbers in the table of contents shifted.”**

For some files you can’t see what changed yet, but they are still saved completely: old .doc and .xls files, files with a password, and PDFs made from scans or photos (each page is one big picture with no text in it).

**When should you save a version?** When you finish a section, before a big change, before you hand your work to someone, and at the end of the day. Saving more often does no harm.

**Does it have to stay open?** No, just open it when you want to save a version. Click your folder under **“Recent”** to get back to it.

## 5. Go back in time

Click **“History”** on the left. All your saved versions are here, with the newest at the top. Click a version to see on the right which files it changed. Click a file name to see what changed in it:

<img src="guide/history.webp" width="760" alt="The history screen, with “Go to this version” and “Save a copy of this file” marked">

- To see how the whole folder looked back then, click ① **“Go to this version”**.
- To get back just one file, click its name first, then ② **“Save a copy of this file”**. The file from back then is saved as a separate file, and your current one doesn’t change.

> **Before you go to another version**, save and close the files you’re editing. If there are changes you haven’t saved as a version yet, Version Helper will first ask you what to do with them.

### After you arrive, decide what to do

The whole folder temporarily goes back to how it was. Open the files and take your time. When you’ve seen enough, choose one of these three:

<img src="guide/travel.webp" width="760" alt="The screen after going to an old version, with “Back to latest version”, “Restore this version” and “Create branch from here” marked">

| What you want | Click | What happens |
| --- | --- | --- |
| Done looking, return to the present | ① **“Back to latest version”** | The folder goes back to its latest state. |
| Use the content from back then | ② **“Restore this version”** | The folder gets the content from back then, saved as a new version. |
| Start something separate from there | ③ **“Create branch from here”** | You get a new path, and the original content isn’t affected. Chapter 7 explains branches. |

None of the three will lose your later versions, so feel free to try them.

### Find the version you want

Once you have many versions, you don’t need to scroll through them. In the history, type a word you remember into the search box ①, and the matching versions are listed. Click one ②, and the file opens on the right with your word highlighted:

<img src="guide/find.webp" width="760" alt="Searching for “Taroko”, with the search box and a matching version marked">

- **What can you search for?** Tags, descriptions, file names, the person who saved a version, and the text that was added or removed in each version, including text in Word, Excel and PDF files.
- **Only remember the date?** Type “12/24”, “December” or “last week”.
- **Too many results?** Add another word after a space, and only versions that match all the words are listed.

For pictures, scanned PDFs, presentations and old .doc and .xls files, search by file name.

### Tag important versions

A tag is like a bookmark that lets you spot an important version at a glance. After you save, click the newest version at the top of the history, click ① **“Add tag”**, enter a name such as “for-the-teacher”, then click **“Add tag”** again.

<img src="guide/tag.webp" width="307" alt="A version with a tag, with “Add tag” and “Delete” next to the tag marked">

To tag an earlier version, click **“Go to this version”** first. You’ll then see **“Add tag”**.

Later, you can find it by typing the tag name into the search box, or by choosing **“Versions with tags”** next to **“Show”**.

If you no longer need a tag, click ② **“Delete”**. This removes only the tag. The version and your files don’t change.

## 6. Broken files and wrong saves

Version Helper asks you to confirm each of the steps below, so don’t worry about clicking the wrong thing.

### You broke a file and want it back as you last saved it

Click **“Save version”** on the left. To the right of that file, click ① **“⋯”**, then ② **“Discard changes to this file…”**.

<img src="guide/undo.webp" width="443" alt="The menu that opens from “⋯” to the right of a file, with “Discard changes to this file…”">

The broken content goes to the Trash first (the Recycle Bin on Windows), so you can still get it back if you change your mind.

### You deleted a file by accident

Do the same. The deleted file is marked **“Deleted”**. Click **“⋯”**, then **“Discard changes to this file…”**, and the file is back.

### The version you just saved is wrong

Click **“History”** on the left, click the version at the top, then click **“Undo this save”**. The content of your files stays as it is. Fix what you need to and save again.

You can’t undo a version this way once it has been synced to the cloud. Instead, follow chapter 5: go to the previous version, then click **“Restore this version”**.

## 7. Try a different approach

If you’d like to write something differently but don’t want to mess up what you have, create a branch.

Think of it as a fork in the road. The original road is called main. Whatever you change on the side road, main stays the same. If it works out, bring the result back. If not, just return to main.

### Create a branch

Click **“New branch”** in the top right corner, enter a name, then click **“Create and switch to it”**.

<img src="guide/branch.webp" width="405" alt="The window for a new branch, with the branch name and “Create and switch to it” marked">

Then edit your files and save versions as usual.

### Move to another path

Click **“Branches”** on the left, then click **“Switch”** next to the one you want.

The files in your folder change to the content of that branch. If something you just wrote seems to be gone, check which branch is shown under **“Current branch”** at the top of the window. Switch back and it will reappear.

### Happy with it? Merge it back

Click **“Branches”** on the left:

<img src="guide/merge.webp" width="760" alt="The branches screen, with the direction of the merge and “Start merge” marked">

- ① Check the direction: the work from the new branch goes into main.
- ② Click **“Start merge”**.

### Both sides changed the same place

Version Helper will then ask you which one to keep:

<img src="guide/conflict.webp" width="760" alt="The screen for choosing which one to keep, with both contents, “Apply these choices” and “Finish the merge” marked">

- ① Click the one you want to keep.
- ② Click **“Apply these choices”**.
- ③ Click **“Finish the merge”**.

If you’re not sure what to choose, click **“Cancel the merge and go back to how things were”**. The content on both sides is still there.

## 8. Back up to the cloud

You can do this chapter whenever you like. Once you have a backup, you can get your files and all your versions back even if your computer breaks.

1. Create a free account on [GitHub](https://github.com/signup).
2. Click **“Cloud backup”** on the left, then **“Back up with GitHub”**.
3. Enter a name in English letters and click **“Create and upload”**. Then sign in to GitHub in the browser that opens.

<img src="guide/cloud.webp" width="760" alt="The cloud backup screen, with “Back up with GitHub” marked">

From then on, after you save a version or add or delete a tag, click **“Sync”** in the top right corner to update the cloud.

> **Can other people see it?** No, unless you tick **“Make it public for everyone”**. Once it’s public, other people can see all your old versions, and also the names and email addresses you entered.

**Continuing on another computer:** Install Version Helper on the new computer, click **“Download a project from the cloud”** and paste the address of your project. You’ll be asked to sign in to GitHub if needed. You can find the address under **“Cloud backup”** on the original computer.

## 9. Common questions

### Are my files sent to the internet?

No. Your content is uploaded only if you set up a cloud backup yourself. The app goes online to check for a new version, but it only reads version information and never sends your data.

### How do I update to a new version?

When there’s a new version, the app asks you as soon as you open it:

<img src="guide/update.webp" width="405" alt="The message about a new version, with the checkbox for automatic updates and the “Update” button marked">

Click ② **“Update”**. You can keep working while it downloads. When it’s ready, click **“Restart and update”** to switch to the new version. Your files, versions and settings don’t change.

If you don’t want to be asked each time, tick ① before you click ②, and the app will update by itself from then on. To change this later, or to check for a new version right away, go to **“Updates”** at the bottom of **“Settings”**.

After an update on a Mac, you may be asked again whether the app can use folders such as “Documents”. Just allow it.

### Which files can I use?

All of them. For text files, pictures, Word, Excel and PDF files, you can see what changed directly in the app. Other files are saved completely too. Very large files such as videos are less suitable, because every change takes up the same amount of space again. Files over 100 MB also can’t be backed up to GitHub.

### Can I rename the folder, move it, or copy it to a USB drive?

Yes, all the versions go with it. After moving it, just choose the folder again. The versions are stored in a hidden folder called “.git” inside your folder, so please don’t delete it.

### Can I keep it in iCloud, OneDrive or Dropbox?

Better not, especially if you use it on two computers. These services move files around by themselves and sometimes damage the version history. For a backup, please use the method in chapter 8.

### I entered the wrong name. Can I change it?

Yes. Click **“Settings”** in the bottom left corner, change **“Your name”**, then click **“Apply”**. Versions you save from now on use the new name. Earlier versions don’t change.

If only the newest version has the wrong name, take it back with **“Undo this save”** from chapter 6 and save it again. It will then have the new name.

### Can I use another language?

Yes. You can choose from Traditional Chinese, Simplified Chinese, English, Japanese, Korean, German, Spanish, French, Italian, Portuguese (Brazil), Russian, Vietnamese, Thai and Indonesian. Click **“Settings”** in the bottom left corner, choose one under **“Language”** at the top, then click **“Apply”**. The screen changes immediately. If you haven’t chosen a folder yet, you can also switch at the bottom of the start screen.

Only the text on the screen changes. Your files, your tags and the descriptions you’ve written stay the same. This guide is available in the same languages. The links are at the top of the web version.

### What is “Full Git mode”?

It’s for people who know Git, and it adds many advanced features. If the screen suddenly looks complicated, click **“Settings”** in the bottom left corner, choose **“Simple mode”**, then click **“Apply”** to change it back. Your files aren’t affected.

### What if I don’t want to use it anymore?

Just uninstall the app. All your files stay where they are.

### Who can I ask for help?

Tell us on the [issues page](https://github.com/boatman3132/version-helper-for-git/issues) what you did and what message you saw (you need a GitHub account).

## 10. Everything on one page

| I want to | Where | What to click | Git term |
| --- | --- | --- | --- |
| Remember how things are now | Save version | **“Save this version”** | Commit |
| See how things were | History | **“Go to this version”** | Checkout |
| Return to the present | The yellow notice at the top | **“Back to latest version”** | Switch |
| Use old content again | History, after going to that version | **“Restore this version”** | Restore |
| Start separately from an old version | History, after going to that version | **“Create branch from here”** | Branch |
| Get back just one old file | History, after clicking the file name | **“Save a copy of this file”** | Show |
| Bring back a broken or deleted file | Save version, ⋯ to the right of the file | **“Discard changes to this file…”** | Restore |
| Undo the version I just saved | History, the version at the top | **“Undo this save”** | Undo |
| Find a version | History | The search box at the top | Log |
| Name an important version | History | **“Add tag”** | Tag |
| Remove a tag | History, to the right of the tag | **“Delete”** | Tag |
| Open a path to try something else | Top right corner | **“New branch”** | Branch |
| Move to another path | Branches | **“Switch”** | Switch |
| Bring the result back | Branches | **“Start merge”** | Merge |
| Update the backup in the cloud | Top right corner | **“Sync”** | Sync |
| Change my name or the language | Bottom left corner | **“Settings”** | Config |
