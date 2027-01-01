@echo off
setlocal
cd /d "%~dp0"
echo Preparing Recall...
if not exist "%ProgramFiles%\nodejs\node.exe" (
  echo Install Node.js 24 LTS for Windows in Program Files and run setup again.
  goto failed
)
if not exist "dist\index.html" (
  call npm ci --no-audit --no-fund
  if errorlevel 1 goto failed
  call npm run build
  if errorlevel 1 goto failed
)
"%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /codepage:65001 /platform:anycpu /win32icon:desktop\Recall.ico /out:Recall.exe desktop\Launcher.cs
if errorlevel 1 goto failed
powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $dest=Join-Path ([Environment]::GetFolderPath('Desktop')) 'Recall.lnk'; $target=(Resolve-Path -LiteralPath '.\Recall.exe').Path; $lnk=(New-Object -ComObject WScript.Shell).CreateShortcut($dest); if((Test-Path -LiteralPath $dest) -and ($lnk.TargetPath -ne $target)){throw 'A different Recall shortcut already exists. Rename it before running setup.'}; $lnk.TargetPath=$target; $lnk.WorkingDirectory=(Get-Location).Path; $lnk.IconLocation=$target+',0'; $lnk.Description='Open the NeetCode 150 study tracker'; $lnk.Save()"
if errorlevel 1 goto failed
echo Open Recall from your desktop. No sign-in required.
echo Optional Chrome sync: sign in to LeetCode and NeetCode, then open
echo chrome://extensions, enable Developer mode and load this unpacked folder:
echo "%CD%\extension"
pause
exit /b 0
:failed
echo Setup could not finish. Check the message above.
pause
exit /b 1
