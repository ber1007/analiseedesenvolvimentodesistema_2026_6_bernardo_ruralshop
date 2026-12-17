param(
    [string]$DiretorioDestino = '',
    [string]$DiretorioPacotes = '',
    [ValidateRange(1024,65535)]
    [int]$PortaAplicacao = 8080,
    [ValidateRange(1024,65535)]
    [int]$PortaBanco = 33077,
    [switch]$SemAbrirNavegador,
    [switch]$SemAtalhos
)

. (Join-Path $PSScriptRoot 'comum.ps1')

function Baixar-Pacote($Pacote, [string]$DiretorioDownloads, [string]$DiretorioCache) {
    $caminhoPacote = Join-Path $DiretorioDownloads $Pacote.arquivo
    if ($DiretorioCache) {
        $caminhoCache = Join-Path $DiretorioCache $Pacote.arquivo
        if (Test-Path -LiteralPath $caminhoCache) {
            Copy-Item -LiteralPath $caminhoCache -Destination $caminhoPacote -Force
        }
    }
    if (!(Test-Path -LiteralPath $caminhoPacote)) {
        Write-Host "Baixando $($Pacote.nome) $($Pacote.versao) ($($Pacote.tamanho)). Aguarde..."
        $caminhoParcial = $caminhoPacote + '.parcial'
        $downloadConcluido = $false
        foreach ($enderecoDownload in @($Pacote.url, $Pacote.urlAlternativa)) {
            & curl.exe '--fail' '--location' '--retry' '2' '--connect-timeout' '30' '--max-time' '1800' '--tlsv1.2' '--proto' '=https' '--proto-redir' '=https' '--silent' '--show-error' '--output' $caminhoParcial $enderecoDownload
            if ($LASTEXITCODE -eq 0) {
                $downloadConcluido = $true
                break
            }
        }
        if (!$downloadConcluido) {
            throw "Falha no download de $($Pacote.nome). Verifique a internet e execute o instalador novamente."
        }
        $resumoParcial = (Get-FileHash -LiteralPath $caminhoParcial -Algorithm SHA256).Hash
        if ($resumoParcial -ne $Pacote.sha256) {
            Remove-Item -LiteralPath $caminhoParcial
            throw "A verificacao SHA256 de $($Pacote.nome) falhou. O arquivo nao foi executado."
        }
        Move-Item -LiteralPath $caminhoParcial -Destination $caminhoPacote -Force
    }
    if ((Get-FileHash -LiteralPath $caminhoPacote -Algorithm SHA256).Hash -ne $Pacote.sha256) {
        throw "O pacote armazenado de $($Pacote.nome) esta alterado. Remova apenas esse ZIP de downloads e tente novamente."
    }
    return $caminhoPacote
}

function Preparar-VisualCpp([string]$DiretorioDownloads, [string]$DiretorioCache) {
    $bibliotecaRuntime = Join-Path $env:WINDIR 'System32\vcruntime140.dll'
    $bibliotecaComplementar = Join-Path $env:WINDIR 'System32\vcruntime140_1.dll'
    if ((Test-Path -LiteralPath $bibliotecaRuntime) -and (Test-Path -LiteralPath $bibliotecaComplementar)) {
        $versaoRuntime = [Diagnostics.FileVersionInfo]::GetVersionInfo($bibliotecaRuntime)
        $versaoInstalada = [version]::new($versaoRuntime.FileMajorPart,$versaoRuntime.FileMinorPart,$versaoRuntime.FileBuildPart,$versaoRuntime.FilePrivatePart)
        $versaoComplementar = [Diagnostics.FileVersionInfo]::GetVersionInfo($bibliotecaComplementar)
        $versaoComplementarInstalada = [version]::new($versaoComplementar.FileMajorPart,$versaoComplementar.FileMinorPart,$versaoComplementar.FileBuildPart,$versaoComplementar.FilePrivatePart)
        if ($versaoComplementarInstalada -lt $versaoInstalada) {
            $versaoInstalada = $versaoComplementarInstalada
        }
        $versaoMinima = [version]'14.29.0.0'
        if ($DiretorioCache -and (Test-Path -LiteralPath (Join-Path $DiretorioCache 'vc_redist.x64.exe'))) {
            $versaoPacote = [Diagnostics.FileVersionInfo]::GetVersionInfo((Join-Path $DiretorioCache 'vc_redist.x64.exe'))
            $versaoIncluida = [version]::new($versaoPacote.FileMajorPart,$versaoPacote.FileMinorPart,$versaoPacote.FileBuildPart,$versaoPacote.FilePrivatePart)
            if ($versaoIncluida -gt $versaoMinima) {
                $versaoMinima = $versaoIncluida
            }
        }
        if ($versaoInstalada -ge $versaoMinima) {
            return
        }
    }
    Write-Host 'Instalando Microsoft Visual C++ x64. O Windows pode pedir autorizacao de administrador.'
    $caminhoInstalador = Join-Path $DiretorioDownloads 'vc_redist.x64.exe'
    if ($DiretorioCache -and (Test-Path -LiteralPath (Join-Path $DiretorioCache 'vc_redist.x64.exe'))) {
        Copy-Item -LiteralPath (Join-Path $DiretorioCache 'vc_redist.x64.exe') -Destination $caminhoInstalador -Force
    }
    elseif (!(Test-Path -LiteralPath $caminhoInstalador)) {
        & curl.exe '--fail' '--location' '--retry' '2' '--connect-timeout' '30' '--max-time' '600' '--tlsv1.2' '--proto' '=https' '--proto-redir' '=https' '--silent' '--show-error' '--output' $caminhoInstalador 'https://aka.ms/vs/17/release/vc_redist.x64.exe'
        if ($LASTEXITCODE -ne 0) {
            throw 'Nao foi possivel baixar o Visual C++ oficial da Microsoft.'
        }
    }
    $assinatura = Get-AuthenticodeSignature -LiteralPath $caminhoInstalador
    if ($assinatura.Status -ne 'Valid' -or $assinatura.SignerCertificate.Subject -notmatch 'O=Microsoft Corporation') {
        throw 'A assinatura Microsoft do Visual C++ nao foi validada. A instalacao foi interrompida.'
    }
    $processoInstalador = Start-Process -FilePath $caminhoInstalador -ArgumentList '/install /quiet /norestart' -Verb RunAs -WindowStyle Hidden -Wait -PassThru
    if ($processoInstalador.ExitCode -notin @(0, 1638, 3010)) {
        throw "O Visual C++ nao concluiu a instalacao (codigo $($processoInstalador.ExitCode))."
    }
}

function Copiar-Aplicacao([string]$DiretorioOrigem, [string]$DiretorioAplicacao) {
    if ([IO.Path]::GetFullPath($DiretorioOrigem).TrimEnd('\') -eq [IO.Path]::GetFullPath($DiretorioAplicacao).TrimEnd('\')) {
        return
    }
    foreach ($nomePasta in @('aplicacao','banco','public','scripts','instalador','infra','docs')) {
        $pastaOrigem = Join-Path $DiretorioOrigem $nomePasta
        if (!(Test-Path -LiteralPath $pastaOrigem)) {
            continue
        }
        foreach ($arquivoOrigem in Get-ChildItem -LiteralPath $pastaOrigem -File -Recurse) {
            $caminhoRelativo = $arquivoOrigem.FullName.Substring($DiretorioOrigem.TrimEnd('\').Length + 1)
            if ($caminhoRelativo -match '^public[\\/]uploads[\\/]') {
                continue
            }
            $arquivoDestino = Join-Path $DiretorioAplicacao $caminhoRelativo
            New-Item -ItemType Directory -Path (Split-Path -Parent $arquivoDestino) -Force | Out-Null
            Copy-Item -LiteralPath $arquivoOrigem.FullName -Destination $arquivoDestino -Force
        }
    }
    foreach ($nomeArquivo in @('Instalar RuralShop.cmd','Iniciar RuralShop.cmd','Parar RuralShop.cmd','Fazer backup RuralShop.cmd','README.md','.env.exemplo','Dockerfile','compose.yaml','compose.producao.yaml')) {
        $arquivoOrigem = Join-Path $DiretorioOrigem $nomeArquivo
        if (Test-Path -LiteralPath $arquivoOrigem) {
            Copy-Item -LiteralPath $arquivoOrigem -Destination (Join-Path $DiretorioAplicacao $nomeArquivo) -Force
        }
    }
}

function Criar-Atalhos([string]$DiretorioAplicacao) {
    $criadorAtalho = New-Object -ComObject WScript.Shell
    $pastasAtalhos = @([Environment]::GetFolderPath('Desktop'), (Join-Path ([Environment]::GetFolderPath('Programs')) 'RuralShop'))
    foreach ($pastaAtalho in $pastasAtalhos) {
        New-Item -ItemType Directory -Path $pastaAtalho -Force | Out-Null
        $atalho = $criadorAtalho.CreateShortcut((Join-Path $pastaAtalho 'RuralShop.lnk'))
        $atalho.TargetPath = Join-Path $DiretorioAplicacao 'Iniciar RuralShop.cmd'
        $atalho.WorkingDirectory = $DiretorioAplicacao
        $atalho.Description = 'Abrir RuralShop neste computador'
        $atalho.Save()
    }
}

try {
    if (![Environment]::Is64BitOperatingSystem) {
        throw 'O RuralShop requer Windows x64.'
    }
    if (!(Get-Command curl.exe -ErrorAction SilentlyContinue)) {
        throw 'O Windows precisa do curl integrado. Atualize o Windows 10/11 e tente novamente.'
    }
    $destinoPadrao = !$DiretorioDestino
    if ($destinoPadrao) {
        $DiretorioDestino = Obter-DiretorioPadrao
    }
    $DiretorioDestino = [IO.Path]::GetFullPath($DiretorioDestino)
    $diretorioOrigem = Split-Path -Parent $PSScriptRoot
    if (!$DiretorioPacotes -and (Test-Path -LiteralPath (Join-Path $diretorioOrigem 'pacotes'))) {
        $DiretorioPacotes = Join-Path $diretorioOrigem 'pacotes'
    }
    $diretorioAplicacao = Join-Path $DiretorioDestino 'aplicacao'
    $diretorioConfiguracao = Join-Path $DiretorioDestino 'configuracao'
    $diretorioDownloads = Join-Path $DiretorioDestino 'downloads'
    $diretorioRuntime = Join-Path $DiretorioDestino 'runtime'
    $diretorioDados = Join-Path $DiretorioDestino 'dados\mysql'
    foreach ($diretorio in @($DiretorioDestino,$diretorioAplicacao,$diretorioConfiguracao,$diretorioDownloads,$diretorioRuntime,(Join-Path $DiretorioDestino 'registros'),(Join-Path $DiretorioDestino 'backups'))) {
        New-Item -ItemType Directory -Path $diretorio -Force | Out-Null
    }
    $pacotes = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'pacotes.json') -Raw | ConvertFrom-Json
    Preparar-VisualCpp $diretorioDownloads $DiretorioPacotes
    $diretorioPhp = Join-Path $diretorioRuntime 'php'
    $diretorioMysql = Join-Path $diretorioRuntime "mysql-$($pacotes.mysql.versao)-winx64"
    if (!(Test-Path -LiteralPath (Join-Path $diretorioPhp 'php.exe'))) {
        $pacotePhp = Baixar-Pacote $pacotes.php $diretorioDownloads $DiretorioPacotes
        Write-Host 'Extraindo PHP...'
        Expand-Archive -LiteralPath $pacotePhp -DestinationPath $diretorioPhp -Force
    }
    if (!(Test-Path -LiteralPath (Join-Path $diretorioMysql 'bin\mysqld.exe'))) {
        $pacoteMysql = Baixar-Pacote $pacotes.mysql $diretorioDownloads $DiretorioPacotes
        Write-Host 'Extraindo MySQL...'
        Expand-Archive -LiteralPath $pacoteMysql -DestinationPath $diretorioRuntime -Force
    }
    $caminhoInstalacao = Join-Path $diretorioConfiguracao 'instalacao.json'
    if (Test-Path -LiteralPath $caminhoInstalacao) {
        $configuracaoAnterior = Obter-ConfiguracaoInstalada $DiretorioDestino
        Parar-Aplicacao $configuracaoAnterior $DiretorioDestino
        if (!$PSBoundParameters.ContainsKey('PortaAplicacao')) {
            $PortaAplicacao = [int]$configuracaoAnterior.portaAplicacao
        }
        if (!$PSBoundParameters.ContainsKey('PortaBanco')) {
            $PortaBanco = [int]$configuracaoAnterior.portaBanco
        }
    }
    Write-Host 'Copiando a aplicacao e preservando os dados existentes...'
    Copiar-Aplicacao $diretorioOrigem $diretorioAplicacao
    New-Item -ItemType Directory -Path (Join-Path $diretorioAplicacao 'public\uploads') -Force | Out-Null
    $configuracao = @{ diretorioAplicacao=$diretorioAplicacao;diretorioPhp=$diretorioPhp;diretorioMysql=$diretorioMysql;portaBanco=$PortaBanco;portaAplicacao=$PortaAplicacao;versaoPhp=$pacotes.php.versao;versaoMysql=$pacotes.mysql.versao }
    Salvar-TextoUtf8 $caminhoInstalacao ($configuracao | ConvertTo-Json)
    $caminhoAmbiente = Join-Path $diretorioAplicacao '.env'
    $caminhoCliente = Join-Path $diretorioConfiguracao 'cliente.ini'
    $primeiraConfiguracao = !(Test-Path -LiteralPath $caminhoAmbiente)
    $arquivoInicializacao = ''
    if ($primeiraConfiguracao) {
        if (Test-Path -LiteralPath (Join-Path $diretorioDados 'mysql')) {
            throw 'Dados de banco existentes sem configuracao de acesso. A instalacao foi preservada; recupere o .env anterior.'
        }
        $senhaAplicacao = Criar-SenhaAleatoria
        $senhaAdministracao = Criar-SenhaAleatoria
        Salvar-TextoUtf8 $caminhoAmbiente "AMBIENTE=desenvolvimento`nURL_APLICACAO=http://127.0.0.1:$PortaAplicacao`nBANCO_HOST=127.0.0.1`nBANCO_PORTA=$PortaBanco`nBANCO_NOME=ruralshop`nBANCO_USUARIO=ruralshop`nBANCO_SENHA=$senhaAplicacao`nPROXIES_CONFIAVEIS=`n"
        Proteger-Arquivo $caminhoAmbiente
        Salvar-TextoUtf8 $caminhoCliente "[client]`nhost=127.0.0.1`nport=$PortaBanco`nuser=root`npassword=$senhaAdministracao`nprotocol=TCP`n"
        Proteger-Arquivo $caminhoCliente
        $arquivoInicializacao = Join-Path $diretorioConfiguracao 'inicializar.sql'
        Salvar-TextoUtf8 $arquivoInicializacao "ALTER USER 'root'@'localhost' IDENTIFIED BY '$senhaAdministracao';`nCREATE DATABASE IF NOT EXISTS ruralshop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`nCREATE USER IF NOT EXISTS 'ruralshop'@'127.0.0.1' IDENTIFIED BY '$senhaAplicacao';`nCREATE USER IF NOT EXISTS 'ruralshop'@'localhost' IDENTIFIED BY '$senhaAplicacao';`nGRANT ALL PRIVILEGES ON ruralshop.* TO 'ruralshop'@'127.0.0.1';`nGRANT ALL PRIVILEGES ON ruralshop.* TO 'ruralshop'@'localhost';`n"
        $conteudoInicializacao = [IO.File]::ReadAllText($arquivoInicializacao)
        $conteudoInicializacao += "CREATE USER IF NOT EXISTS 'root'@'127.0.0.1' IDENTIFIED BY '$senhaAdministracao';`nGRANT ALL PRIVILEGES ON *.* TO 'root'@'127.0.0.1' WITH GRANT OPTION;`n"
        Salvar-TextoUtf8 $arquivoInicializacao $conteudoInicializacao
        Proteger-Arquivo $arquivoInicializacao
    }
    elseif (!(Test-Path -LiteralPath $caminhoCliente)) {
        throw 'Configuracao administrativa ausente. Seus dados foram preservados; restaure configuracao\cliente.ini da instalacao anterior.'
    }
    else {
        $conteudoAmbiente = [IO.File]::ReadAllText($caminhoAmbiente)
        $conteudoAmbiente = $conteudoAmbiente -replace '(?m)^URL_APLICACAO=.*$', "URL_APLICACAO=http://127.0.0.1:$PortaAplicacao"
        $conteudoAmbiente = $conteudoAmbiente -replace '(?m)^BANCO_PORTA=.*$', "BANCO_PORTA=$PortaBanco"
        Salvar-TextoUtf8 $caminhoAmbiente $conteudoAmbiente
        $conteudoCliente = [IO.File]::ReadAllText($caminhoCliente) -replace '(?m)^port=.*$', "port=$PortaBanco"
        Salvar-TextoUtf8 $caminhoCliente $conteudoCliente
    }
    $caminhoPhpIni = Join-Path $diretorioConfiguracao 'php.ini'
    $diretorioExtensoes = (Join-Path $diretorioPhp 'ext').Replace('\','/')
    $caminhoRegistroPhp = (Join-Path $DiretorioDestino 'registros\php.log').Replace('\','/')
    Salvar-TextoUtf8 $caminhoPhpIni "extension_dir=`"$diretorioExtensoes`"`nextension=pdo_mysql`nextension=mbstring`nextension=fileinfo`ndate.timezone=America/Sao_Paulo`ndisplay_errors=Off`nlog_errors=On`nerror_log=`"$caminhoRegistroPhp`"`nupload_max_filesize=5M`npost_max_size=6M`nmax_file_uploads=1`nsession.use_strict_mode=1`nsession.use_only_cookies=1`nsession.cookie_httponly=1`nsession.cookie_samesite=Lax`n"
    $caminhoBaseMysql = $diretorioMysql.Replace('\','/')
    $caminhoDadosMysql = $diretorioDados.Replace('\','/')
    $caminhoRegistroMysql = (Join-Path $DiretorioDestino 'registros\mysql.log').Replace('\','/')
    Salvar-TextoUtf8 (Join-Path $diretorioConfiguracao 'mysql.ini') "[mysqld]`nbasedir=`"$caminhoBaseMysql`"`ndatadir=`"$caminhoDadosMysql`"`nbind-address=127.0.0.1`nport=$PortaBanco`nmysqlx=0`nskip-name-resolve=1`ncharacter-set-server=utf8mb4`ncollation-server=utf8mb4_unicode_ci`nlog-error=`"$caminhoRegistroMysql`"`nmax-connections=50`n"
    if (!(Test-Path -LiteralPath (Join-Path $diretorioDados 'mysql'))) {
        Write-Host 'Preparando os arquivos do banco de dados...'
        New-Item -ItemType Directory -Path $diretorioDados -Force | Out-Null
        $executavelBanco = Join-Path $diretorioMysql 'bin\mysqld.exe'
        & $executavelBanco '--no-defaults' '--initialize-insecure' "--basedir=$diretorioMysql" "--datadir=$diretorioDados" "--log-error=$caminhoRegistroMysql"
        if ($LASTEXITCODE -ne 0) {
            throw "Falha ao preparar MySQL. Consulte $caminhoRegistroMysql"
        }
    }
    if (!$arquivoInicializacao -and (Test-Path -LiteralPath (Join-Path $diretorioConfiguracao 'inicializar.sql'))) {
        $arquivoInicializacao = Join-Path $diretorioConfiguracao 'inicializar.sql'
    }
    Iniciar-Banco $configuracao $DiretorioDestino $arquivoInicializacao
    if ($arquivoInicializacao) {
        Remove-Item -LiteralPath $arquivoInicializacao
    }
    Importar-AmbienteLocal $diretorioAplicacao
    Write-Host 'Preparando a estrutura da aplicacao...'
    $executavelPhp = Join-Path $diretorioPhp 'php.exe'
    $preparacaoBanco = Join-Path $diretorioAplicacao 'scripts\preparar-banco.php'
    $caminhoMarcador = Join-Path $diretorioConfiguracao 'preparado.json'
    if (Test-Path -LiteralPath $caminhoMarcador) {
        & $executavelPhp '-c' $caminhoPhpIni $preparacaoBanco
    }
    else {
        & $executavelPhp '-c' $caminhoPhpIni $preparacaoBanco '--demonstracao'
    }
    if ($LASTEXITCODE -ne 0) {
        throw 'A preparacao da aplicacao falhou. Consulte os registros e execute novamente.'
    }
    Salvar-TextoUtf8 $caminhoMarcador (@{ preparadoEm=[DateTime]::UtcNow.ToString('o') } | ConvertTo-Json)
    if ($destinoPadrao -and !$SemAtalhos) {
        Criar-Atalhos $diretorioAplicacao
    }
    Iniciar-Aplicacao $configuracao $DiretorioDestino -SemAbrirNavegador:$SemAbrirNavegador
    Write-Host 'Instalacao concluida. Comprador: comprar@ruralshop.local | Produtor: produtor@ruralshop.local | Senha: RuralShop@2026'
}
catch {
    Write-Host "Nao foi possivel concluir: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
