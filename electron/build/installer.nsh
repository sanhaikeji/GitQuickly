; GitQuickly NSIS upgrade helper.
; The installer may be launched while the previous Electron process is still alive.
; Kill only GitQuickly's own process tree before files are replaced.
!macro customInit
  nsExec::ExecToLog 'taskkill /F /IM GitQuickly.exe /T'
!macroend