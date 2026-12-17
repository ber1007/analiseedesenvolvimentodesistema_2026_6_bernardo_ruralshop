@echo off
setlocal
title Iniciar RuralShop
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalador\gerenciar.ps1" -Acao iniciar %*
if errorlevel 1 (
    echo.
    pause
    exit /b 1
)
exit /b 0
