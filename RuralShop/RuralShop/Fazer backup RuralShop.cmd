@echo off
setlocal
title Backup RuralShop
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalador\gerenciar.ps1" -Acao backup %*
if errorlevel 1 (
    echo.
    pause
    exit /b 1
)
exit /b 0
