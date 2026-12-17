param(
    [ValidateSet('iniciar','parar','backup')]
    [string]$Acao = 'iniciar',
    [string]$DiretorioDestino = '',
    [switch]$SemAbrirNavegador
)

. (Join-Path $PSScriptRoot 'comum.ps1')

try {
    if (!$DiretorioDestino) {
        $DiretorioDestino = Obter-DiretorioPadrao
    }
    $DiretorioDestino = [IO.Path]::GetFullPath($DiretorioDestino)
    $configuracao = Obter-ConfiguracaoInstalada $DiretorioDestino
    switch ($Acao) {
        'iniciar' {
            Iniciar-Aplicacao $configuracao $DiretorioDestino -SemAbrirNavegador:$SemAbrirNavegador
        }
        'parar' {
            Parar-Aplicacao $configuracao $DiretorioDestino
        }
        'backup' {
            $estavaAtiva = [bool](Obter-ProcessoGerenciado $DiretorioDestino 'aplicacao')
            $diretorioBackups = Join-Path $DiretorioDestino 'backups'
            $nomeBackup = 'RuralShop-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0,6)
            $diretorioBackup = Join-Path $diretorioBackups $nomeBackup
            New-Item -ItemType Directory -Path $diretorioBackup -Force | Out-Null
            Write-Host 'Preparando uma copia consistente. O site ficara indisponivel por alguns instantes.'
            Parar-Aplicacao $configuracao $DiretorioDestino
            try {
                Iniciar-Banco $configuracao $DiretorioDestino
                $executavelExportacao = Join-Path $configuracao.diretorioMysql 'bin\mysqldump.exe'
                $caminhoCliente = Join-Path $DiretorioDestino 'configuracao\cliente.ini'
                $caminhoCopiaBanco = Join-Path $diretorioBackup 'banco.sql'
                & $executavelExportacao "--defaults-extra-file=$caminhoCliente" '--single-transaction' '--no-tablespaces' "--result-file=$caminhoCopiaBanco" 'ruralshop'
                if ($LASTEXITCODE -ne 0) {
                    throw 'Nao foi possivel exportar o banco. O backup nao foi concluido.'
                }
                $diretorioImagens = Join-Path $configuracao.diretorioAplicacao 'public\uploads'
                Copy-Item -LiteralPath $diretorioImagens -Destination (Join-Path $diretorioBackup 'uploads') -Recurse -Force
                Salvar-TextoUtf8 (Join-Path $diretorioBackup 'LEIA-ME.txt') "Backup RuralShop`r`nData: $([DateTime]::Now.ToString('yyyy-MM-dd HH:mm:ss'))`r`nContem banco.sql e uploads. Guarde em local privado, pois inclui dados pessoais.`r`nPara restaurar, consulte o tutorial da aplicacao. As senhas administrativas nao fazem parte deste arquivo.`r`n"
                $caminhoZip = Join-Path $diretorioBackups ($nomeBackup + '.zip')
                Compress-Archive -Path (Join-Path $diretorioBackup '*') -DestinationPath $caminhoZip
                Proteger-Arquivo $caminhoZip
                Write-Host "Backup concluido: $caminhoZip"
            }
            finally {
                if ($estavaAtiva) {
                    Iniciar-Aplicacao $configuracao $DiretorioDestino -SemAbrirNavegador
                }
                else {
                    Parar-Aplicacao $configuracao $DiretorioDestino
                }
            }
            if (!$SemAbrirNavegador) {
                Start-Process explorer.exe -ArgumentList "`"$diretorioBackups`""
            }
        }
    }
}
catch {
    Write-Host "Nao foi possivel concluir: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
