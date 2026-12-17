@echo off
setlocal
title Instalar RuralShop
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalador\instalar.ps1" %*
if errorlevel 1 (
    echo.
    echo A instalacao nao foi concluida. Leia a mensagem acima e tente novamente.
    pause
    exit /b 1
)
exit /b 0
