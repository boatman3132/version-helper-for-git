; 在 Windows 檔案總管的資料夾右鍵選單加入「用 版本小幫手 開啟」
!macro customInstall
  WriteRegStr HKCU "Software\Classes\Directory\shell\GitSimple" "" "用 版本小幫手 開啟"
  WriteRegStr HKCU "Software\Classes\Directory\shell\GitSimple" "Icon" "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
  WriteRegStr HKCU "Software\Classes\Directory\shell\GitSimple\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%V"'
  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\GitSimple" "" "用 版本小幫手 開啟"
  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\GitSimple" "Icon" "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\GitSimple\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%V"'
!macroend
!macro customUnInstall
  DeleteRegKey HKCU "Software\Classes\Directory\shell\GitSimple"
  DeleteRegKey HKCU "Software\Classes\Directory\Background\shell\GitSimple"
!macroend
