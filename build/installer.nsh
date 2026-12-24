; 在 Windows 檔案總管的資料夾右鍵選單加入「用 版本小幫手 開啟」。文字會用 Windows 的語言，
; 有哪些語言由 package.json 的 nsis.installerLanguages 決定，沒有列在那裡的會略過
!macro openWith LANG TEXT
  !ifdef LANG_${LANG}
    LangString OpenWithHelper ${LANG_${LANG}} "${TEXT}"
  !endif
!macroend
!macro customHeader
  !insertmacro openWith TRADCHINESE "用 版本小幫手 開啟"
  !insertmacro openWith SIMPCHINESE "用 版本小帮手 打开"
  !insertmacro openWith ENGLISH "Open with Version Helper"
  !insertmacro openWith JAPANESE "Version Helper で開く"
  !insertmacro openWith KOREAN "Version Helper로 열기"
  !insertmacro openWith GERMAN "Mit Version Helper öffnen"
  !insertmacro openWith SPANISHINTERNATIONAL "Abrir con Version Helper"
  !insertmacro openWith FRENCH "Ouvrir avec Version Helper"
  !insertmacro openWith ITALIAN "Apri con Version Helper"
  !insertmacro openWith PORTUGUESEBR "Abrir com o Version Helper"
  !insertmacro openWith RUSSIAN "Открыть в Version Helper"
  !insertmacro openWith VIETNAMESE "Mở bằng Version Helper"
  !insertmacro openWith THAI "เปิดด้วย Version Helper"
  !insertmacro openWith INDONESIAN "Buka dengan Version Helper"
!macroend
!macro customInstall
  WriteRegStr HKCU "Software\Classes\Directory\shell\GitSimple" "" "$(OpenWithHelper)"
  WriteRegStr HKCU "Software\Classes\Directory\shell\GitSimple" "Icon" "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
  WriteRegStr HKCU "Software\Classes\Directory\shell\GitSimple\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%V"'
  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\GitSimple" "" "$(OpenWithHelper)"
  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\GitSimple" "Icon" "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\GitSimple\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%V"'
!macroend
!macro customUnInstall
  DeleteRegKey HKCU "Software\Classes\Directory\shell\GitSimple"
  DeleteRegKey HKCU "Software\Classes\Directory\Background\shell\GitSimple"
!macroend
