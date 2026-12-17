param(
    [string]$DiretorioPacotes = '',
    [string]$DiretorioEntrega = ''
)

$ErrorActionPreference = 'Stop'
$diretorioProjeto = [IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot))
$diretorioTrabalho = Split-Path -Parent $diretorioProjeto
if (!$DiretorioPacotes) {
    $DiretorioPacotes = Join-Path $diretorioTrabalho '.analise\pacotes'
}
if (!$DiretorioEntrega) {
    $DiretorioEntrega = Join-Path $diretorioTrabalho 'entrega'
}
$DiretorioEntrega = [IO.Path]::GetFullPath($DiretorioEntrega)
$DiretorioPacotes = [IO.Path]::GetFullPath($DiretorioPacotes)
if (!$DiretorioEntrega.StartsWith($diretorioTrabalho + '\', [StringComparison]::OrdinalIgnoreCase)) {
    throw 'O diretorio de entrega deve estar dentro da pasta de trabalho.'
}
$metadadosPacotes = Get-Content -LiteralPath (Join-Path $diretorioProjeto 'instalador\pacotes.json') -Raw | ConvertFrom-Json
foreach ($pacote in @($metadadosPacotes.php, $metadadosPacotes.mysql)) {
    $caminhoPacote = Join-Path $DiretorioPacotes $pacote.arquivo
    if (!(Test-Path -LiteralPath $caminhoPacote) -or (Get-FileHash -LiteralPath $caminhoPacote -Algorithm SHA256).Hash -ne $pacote.sha256) {
        throw "Pacote oficial ausente ou invalido: $($pacote.arquivo)"
    }
}
$caminhoVisualCpp = Join-Path $DiretorioPacotes 'vc_redist.x64.exe'
if (!(Test-Path -LiteralPath $caminhoVisualCpp)) {
    throw 'O pacote completo precisa do Visual C++ Runtime oficial.'
}
$assinaturaVisualCpp = Get-AuthenticodeSignature -LiteralPath $caminhoVisualCpp
if ($assinaturaVisualCpp.Status -ne 'Valid' -or $assinaturaVisualCpp.SignerCertificate.Subject -notmatch 'O=Microsoft Corporation') {
    throw 'A assinatura do Visual C++ Runtime nao foi validada.'
}
$identificadorEntrega = [Guid]::NewGuid().ToString('N')
$diretorioPreparacao = Join-Path $DiretorioEntrega ('.preparacao-' + $identificadorEntrega)
$diretorioPacoteFinal = Join-Path $diretorioPreparacao 'RuralShop'
New-Item -ItemType Directory -Path $diretorioPacoteFinal -Force | Out-Null
foreach ($nomeDiretorio in @('aplicacao','banco','public','scripts','instalador','infra','docs','testes')) {
    $origemDiretorio = Join-Path $diretorioProjeto $nomeDiretorio
    foreach ($arquivo in Get-ChildItem -LiteralPath $origemDiretorio -File -Recurse) {
        $nomeRelativo = $arquivo.FullName.Substring($diretorioProjeto.Length + 1)
        if ($nomeRelativo -match '^public[\\/]uploads[\\/]') {
            continue
        }
        $destinoArquivo = Join-Path $diretorioPacoteFinal $nomeRelativo
        New-Item -ItemType Directory -Path (Split-Path -Parent $destinoArquivo) -Force | Out-Null
        Copy-Item -LiteralPath $arquivo.FullName -Destination $destinoArquivo
    }
}
foreach ($nomeArquivo in @('Instalar RuralShop.cmd','Iniciar RuralShop.cmd','Parar RuralShop.cmd','Fazer backup RuralShop.cmd','README.md','.env.exemplo','.gitignore','.dockerignore','Dockerfile','compose.yaml','compose.producao.yaml')) {
    Copy-Item -LiteralPath (Join-Path $diretorioProjeto $nomeArquivo) -Destination (Join-Path $diretorioPacoteFinal $nomeArquivo)
}
$conteudoTutorial = [IO.File]::ReadAllText((Join-Path $diretorioProjeto 'instalador\Tutorial.html')).Replace('href="../README.md"', 'href="README.md"')
[IO.File]::WriteAllText((Join-Path $diretorioPacoteFinal 'Tutorial.html'), $conteudoTutorial, [Text.UTF8Encoding]::new($false))
$diretorioBinarios = Join-Path $diretorioPacoteFinal 'pacotes'
New-Item -ItemType Directory -Path $diretorioBinarios -Force | Out-Null
foreach ($nomePacote in @($metadadosPacotes.php.arquivo,$metadadosPacotes.mysql.arquivo,'vc_redist.x64.exe')) {
    Copy-Item -LiteralPath (Join-Path $DiretorioPacotes $nomePacote) -Destination (Join-Path $diretorioBinarios $nomePacote)
}
$listaIntegridade = foreach ($arquivo in Get-ChildItem -LiteralPath $diretorioPacoteFinal -File -Recurse | Sort-Object FullName) {
    $nomeRelativo = $arquivo.FullName.Substring($diretorioPacoteFinal.Length + 1).Replace('\','/')
    '{0}  {1}' -f (Get-FileHash -LiteralPath $arquivo.FullName -Algorithm SHA256).Hash.ToLowerInvariant(), $nomeRelativo
}
[IO.File]::WriteAllLines((Join-Path $diretorioPacoteFinal 'INTEGRIDADE-SHA256.txt'), $listaIntegridade, [Text.UTF8Encoding]::new($false))
$caminhoZip = Join-Path $DiretorioEntrega 'RuralShop-Windows.zip'
$caminhoZipTemporario = Join-Path $DiretorioEntrega ('RuralShop-' + $identificadorEntrega + '.zip')
Compress-Archive -LiteralPath $diretorioPacoteFinal -DestinationPath $caminhoZipTemporario -CompressionLevel Fastest
Move-Item -LiteralPath $caminhoZipTemporario -Destination $caminhoZip -Force
$resumoZip = (Get-FileHash -LiteralPath $caminhoZip -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::WriteAllText((Join-Path $DiretorioEntrega 'RuralShop-Windows.sha256'), "$resumoZip  RuralShop-Windows.zip`n", [Text.UTF8Encoding]::new($false))
$preparacaoResolvida = [IO.Path]::GetFullPath($diretorioPreparacao)
if ($preparacaoResolvida.StartsWith($DiretorioEntrega + '\.preparacao-', [StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath (Join-Path $preparacaoResolvida 'RuralShop\INTEGRIDADE-SHA256.txt'))) {
    Remove-Item -LiteralPath $preparacaoResolvida -Recurse -Force
}
Write-Output "Pacote completo criado: $caminhoZip"
Write-Output ('Tamanho: {0:N1} MiB' -f ((Get-Item -LiteralPath $caminhoZip).Length / 1MB))
