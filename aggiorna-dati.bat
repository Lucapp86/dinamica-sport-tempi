@echo off
cd /d "%~dp0"

set "GIT_EXE=git"
where git >nul 2>nul
if errorlevel 1 (
  if exist "%LOCALAPPDATA%\Microsoft\WinGet\Packages\Git.MinGit_Microsoft.Winget.Source_8wekyb3d8bbwe\cmd\git.exe" (
    set "GIT_EXE=%LOCALAPPDATA%\Microsoft\WinGet\Packages\Git.MinGit_Microsoft.Winget.Source_8wekyb3d8bbwe\cmd\git.exe"
  ) else (
    echo Git non trovato su questo PC.
    pause
    exit /b 1
  )
)

set /p TEAM_PW=Inserisci la password di squadra per cifrare i dati: 
if "%TEAM_PW%"=="" (
  echo Password vuota, operazione annullata.
  pause
  exit /b 1
)

echo.
echo Controllo aggiornamenti remoti su GitHub...
"%GIT_EXE%" pull --rebase --autostash origin main >nul 2>nul

echo.
echo Aggiornamento dati in corso...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\update_results.ps1" -Password "%TEAM_PW%" -Force
if %ERRORLEVEL% equ 0 (
  echo.
  echo ========================================================
  echo Pubblicazione automatica online su GitHub in corso...
  echo ========================================================
  "%GIT_EXE%" add -A
  "%GIT_EXE%" diff --cached --quiet
  if errorlevel 1 (
    "%GIT_EXE%" commit -m "Aggiornamento automatico dati gare e atleti"
  )

  "%GIT_EXE%" pull --rebase --autostash origin main
  "%GIT_EXE%" push origin main
  if errorlevel 1 (
    echo.
    echo ATTENZIONE: Errore durante la pubblicazione online (git push).
    echo Puoi provare a rieseguire "pubblica-su-github.bat" o verificare la connessione.
  ) else (
    echo.
    echo ========================================================
    echo DATI AGGIORNATI E PUBBLICATI ONLINE CON SUCCESSO!
    echo L'app sullo smartphone si aggiornera automaticamente
    echo entro circa 1-2 minuti.
    echo ========================================================
  )
) else (
  echo.
  echo Errore durante l'elaborazione dei risultati.
)

pause
