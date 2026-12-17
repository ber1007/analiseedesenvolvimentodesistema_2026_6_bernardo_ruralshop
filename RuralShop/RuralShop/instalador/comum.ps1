$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

function Obter-DiretorioPadrao {
    return Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'RuralShop'
}

function Salvar-TextoUtf8([string]$Caminho, [string]$Conteudo) {
    [IO.File]::WriteAllText($Caminho, $Conteudo, [Text.UTF8Encoding]::new($false))
}

function Criar-SenhaAleatoria {
    $gerador = [Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $bytesSenha = New-Object byte[] 32
        $gerador.GetBytes($bytesSenha)
        return [Convert]::ToBase64String($bytesSenha)
    }
    finally {
        $gerador.Dispose()
    }
}

function Proteger-Arquivo([string]$Caminho) {
    $identificadorUsuario = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    & icacls.exe $Caminho '/inheritance:r' '/grant:r' "*$($identificadorUsuario):F" '*S-1-5-18:F' | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "Nao foi possivel proteger o arquivo de credenciais: $Caminho"
    }
}

function Obter-ConfiguracaoInstalada([string]$DiretorioDestino) {
    $caminhoConfiguracao = Join-Path $DiretorioDestino 'configuracao\instalacao.json'
    if (!(Test-Path -LiteralPath $caminhoConfiguracao)) {
        throw 'Instalacao nao encontrada. Abra Instalar RuralShop.cmd primeiro.'
    }
    return Get-Content -LiteralPath $caminhoConfiguracao -Raw | ConvertFrom-Json
}

function Importar-AmbienteLocal([string]$DiretorioAplicacao) {
    foreach ($linha in [IO.File]::ReadAllLines((Join-Path $DiretorioAplicacao '.env'))) {
        if ($linha -match '^([A-Z][A-Z0-9_]*)=(.*)$') {
            [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], 'Process')
        }
    }
}

function Obter-EstadoProcessos([string]$DiretorioDestino) {
    $caminhoEstado = Join-Path $DiretorioDestino 'configuracao\processos.json'
    $estado = @{}
    if (Test-Path -LiteralPath $caminhoEstado) {
        $dadosEstado = Get-Content -LiteralPath $caminhoEstado -Raw | ConvertFrom-Json
        foreach ($propriedade in $dadosEstado.PSObject.Properties) {
            $estado[$propriedade.Name] = $propriedade.Value
        }
    }
    return $estado
}

function Registrar-Processo([string]$DiretorioDestino, [string]$Nome, $Processo, [string]$Executavel) {
    $estado = Obter-EstadoProcessos $DiretorioDestino
    $Processo.Refresh()
    $estado[$Nome] = @{ identificador = $Processo.Id; caminho = [IO.Path]::GetFullPath($Executavel); inicio = $Processo.StartTime.ToUniversalTime().Ticks.ToString() }
    Salvar-TextoUtf8 (Join-Path $DiretorioDestino 'configuracao\processos.json') ($estado | ConvertTo-Json -Depth 4)
}

function Obter-ProcessoGerenciado([string]$DiretorioDestino, [string]$Nome) {
    $estado = Obter-EstadoProcessos $DiretorioDestino
    if (!$estado.ContainsKey($Nome)) {
        return $null
    }
    $registro = $estado[$Nome]
    $processo = Get-Process -Id ([int]$registro.identificador) -ErrorAction SilentlyContinue
    if ($processo -and $processo.Path -eq $registro.caminho -and $processo.StartTime.ToUniversalTime().Ticks.ToString() -eq $registro.inicio) {
        return $processo
    }
    return $null
}

function Verificar-PortaLivre([int]$Porta) {
    $escuta = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $Porta)
    try {
        $escuta.Start()
    }
    catch {
        throw "A porta local $Porta esta em uso por outro programa. Feche esse programa e tente novamente."
    }
    finally {
        $escuta.Stop()
    }
}

function Esperar-Banco($Configuracao, [string]$DiretorioDestino) {
    $executavelCliente = Join-Path $Configuracao.diretorioMysql 'bin\mysql.exe'
    $caminhoCliente = Join-Path $DiretorioDestino 'configuracao\cliente.ini'
    $limite = [DateTime]::UtcNow.AddSeconds(90)
    while ([DateTime]::UtcNow -lt $limite) {
        $preferenciaErros = $ErrorActionPreference
        try {
            $ErrorActionPreference = 'Continue'
            & $executavelCliente "--defaults-extra-file=$caminhoCliente" '--connect-timeout=2' '--batch' '--execute=SELECT 1' 2>$null | Out-Null
        }
        finally {
            $ErrorActionPreference = $preferenciaErros
        }
        if ($LASTEXITCODE -eq 0) {
            return
        }
        if (!(Obter-ProcessoGerenciado $DiretorioDestino 'banco')) {
            throw "O banco encerrou durante a inicializacao. Consulte $DiretorioDestino\registros\mysql.log"
        }
        Start-Sleep -Milliseconds 500
    }
    throw "O banco nao ficou pronto no prazo. Consulte $DiretorioDestino\registros\mysql.log"
}

function Iniciar-Banco($Configuracao, [string]$DiretorioDestino, [string]$ArquivoInicializacao = '') {
    if (Obter-ProcessoGerenciado $DiretorioDestino 'banco') {
        Esperar-Banco $Configuracao $DiretorioDestino
        return
    }
    Verificar-PortaLivre ([int]$Configuracao.portaBanco)
    $executavelBanco = Join-Path $Configuracao.diretorioMysql 'bin\mysqld.exe'
    $arquivoConfiguracao = Join-Path $DiretorioDestino 'configuracao\mysql.ini'
    $argumentosBanco = "--defaults-file=`"$arquivoConfiguracao`" --no-monitor"
    if ($ArquivoInicializacao) {
        $argumentosBanco += " --init-file=`"$ArquivoInicializacao`""
    }
    $processoBanco = Start-Process -FilePath $executavelBanco -ArgumentList $argumentosBanco -WorkingDirectory $Configuracao.diretorioMysql -WindowStyle Hidden -PassThru
    Registrar-Processo $DiretorioDestino 'banco' $processoBanco $executavelBanco
    Esperar-Banco $Configuracao $DiretorioDestino
}

function Iniciar-Aplicacao($Configuracao, [string]$DiretorioDestino, [switch]$SemAbrirNavegador) {
    Importar-AmbienteLocal $Configuracao.diretorioAplicacao
    Iniciar-Banco $Configuracao $DiretorioDestino
    if (!(Obter-ProcessoGerenciado $DiretorioDestino 'aplicacao')) {
        Verificar-PortaLivre ([int]$Configuracao.portaAplicacao)
        $executavelPhp = Join-Path $Configuracao.diretorioPhp 'php.exe'
        $arquivoConfiguracao = Join-Path $DiretorioDestino 'configuracao\php.ini'
        $diretorioPublico = Join-Path $Configuracao.diretorioAplicacao 'public'
        $arquivoRoteador = Join-Path $Configuracao.diretorioAplicacao 'public\roteador.php'
        $argumentosPhp = "-c `"$arquivoConfiguracao`" -S 127.0.0.1:$($Configuracao.portaAplicacao) -t `"$diretorioPublico`" `"$arquivoRoteador`""
        $processoPhp = Start-Process -FilePath $executavelPhp -ArgumentList $argumentosPhp -WorkingDirectory $Configuracao.diretorioAplicacao -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $DiretorioDestino 'registros\php-saida.log') -RedirectStandardError (Join-Path $DiretorioDestino 'registros\php-servidor.log')
        Registrar-Processo $DiretorioDestino 'aplicacao' $processoPhp $executavelPhp
    }
    $enderecoAplicacao = "http://127.0.0.1:$($Configuracao.portaAplicacao)"
    $limite = [DateTime]::UtcNow.AddSeconds(45)
    $pronta = $false
    while ([DateTime]::UtcNow -lt $limite) {
        try {
            $resposta = Invoke-WebRequest -Uri "$enderecoAplicacao/api/saude" -UseBasicParsing -TimeoutSec 3
            if ($resposta.StatusCode -eq 200) {
                $pronta = $true
                break
            }
        }
        catch {
            if (!(Obter-ProcessoGerenciado $DiretorioDestino 'aplicacao')) {
                throw "A aplicacao encerrou. Consulte $DiretorioDestino\registros\php-servidor.log"
            }
        }
        Start-Sleep -Milliseconds 500
    }
    if (!$pronta) {
        throw "A aplicacao nao respondeu. Consulte os registros em $DiretorioDestino\registros"
    }
    Write-Host "RuralShop disponivel em $enderecoAplicacao"
    if (!$SemAbrirNavegador) {
        Start-Process $enderecoAplicacao
    }
}

function Parar-Aplicacao($Configuracao, [string]$DiretorioDestino) {
    $processoPhp = Obter-ProcessoGerenciado $DiretorioDestino 'aplicacao'
    if ($processoPhp) {
        Stop-Process -Id $processoPhp.Id
        $processoPhp.WaitForExit(10000) | Out-Null
    }
    $processoBanco = Obter-ProcessoGerenciado $DiretorioDestino 'banco'
    if ($processoBanco) {
        $executavelCliente = Join-Path $Configuracao.diretorioMysql 'bin\mysqladmin.exe'
        $caminhoCliente = Join-Path $DiretorioDestino 'configuracao\cliente.ini'
        & $executavelCliente "--defaults-extra-file=$caminhoCliente" '--connect-timeout=5' 'shutdown'
        if ($LASTEXITCODE -ne 0) {
            throw 'Nao foi possivel encerrar o banco de forma segura. Verifique os registros antes de tentar novamente.'
        }
        if (!$processoBanco.WaitForExit(30000)) {
            throw 'O banco ainda esta encerrando. Aguarde e tente novamente.'
        }
    }
    Salvar-TextoUtf8 (Join-Path $DiretorioDestino 'configuracao\processos.json') '{}'
    Write-Host 'RuralShop encerrado. Seus dados foram preservados.'
}
