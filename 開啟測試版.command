#!/bin/bash
# 雙擊即可開啟測試版，不需要安裝。
cd "$(dirname "$0")" || exit 1
APP="node_modules/electron/dist/Electron.app/Contents/MacOS/Electron"
if [ ! -x "$APP" ]; then echo "找不到測試所需的檔案，請把這個畫面傳給協助你的人。"; exit 1; fi
GIT_SIMPLE_DEV=1 nohup "$APP" . > 測試紀錄.log 2>&1 &
echo ""
echo "  測試版已開啟。程式有修改時會自動更新。"
echo "  這個視窗可以關掉了。"
