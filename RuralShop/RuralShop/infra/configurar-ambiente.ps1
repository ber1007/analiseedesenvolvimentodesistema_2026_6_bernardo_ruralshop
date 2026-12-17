$ErrorActionPreference = 'Stop'

$caminhoProjeto = Split-Path -Parent $PSScriptRoot
$caminhoAmbiente = Join-Path $caminhoProjeto '.env'
$caminhoExemplo = Join-Path $caminhoProjeto '.env.exemplo'

if (Test-Path -LiteralPath $caminhoAmbiente) {
    throw 'O arquivo .env ja existe. Preserve suas credenciais ou edite-o manualmente.'
}

function Nova-SenhaAleatoria {
    $gerador = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $bytesSenha = New-Object byte[] 32
        $gerador.GetBytes($bytesSenha)
        return [Convert]::ToBase64String($bytesSenha)
    }
    finally {
        $gerador.Dispose()
    }
}

$senhaAplicacao = Nova-SenhaAleatoria
$senhaAdministracao = Nova-SenhaAleatoria
$conteudoAmbiente = [System.IO.File]::ReadAllText($caminhoExemplo)
$conteudoAmbiente = $conteudoAmbiente.Replace('BANCO_SENHA=', "BANCO_SENHA=$senhaAplicacao")
$conteudoAmbiente = $conteudoAmbiente.Replace('SENHA_RAIZ_BANCO=', "SENHA_RAIZ_BANCO=$senhaAdministracao")
[System.IO.File]::WriteAllText($caminhoAmbiente, $conteudoAmbiente, [System.Text.UTF8Encoding]::new($false))
Write-Output 'Arquivo .env criado com duas senhas aleatorias distintas. As senhas nao foram exibidas.'
