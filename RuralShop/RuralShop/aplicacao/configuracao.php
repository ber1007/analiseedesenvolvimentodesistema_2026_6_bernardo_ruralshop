<?php
declare(strict_types=1);

function carregarConfiguracao(): void
{
    $caminhoConfiguracao = dirname(__DIR__) . '/.env';
    if (!is_file($caminhoConfiguracao)) {
        return;
    }
    foreach (file($caminhoConfiguracao, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $linhaConfiguracao) {
        $linhaConfiguracao = trim($linhaConfiguracao);
        if ($linhaConfiguracao === '' || str_starts_with($linhaConfiguracao, '#') || !str_contains($linhaConfiguracao, '=')) {
            continue;
        }
        [$nomeConfiguracao, $valorConfiguracao] = explode('=', $linhaConfiguracao, 2);
        $nomeConfiguracao = trim($nomeConfiguracao);
        if (preg_match('/^[A-Z][A-Z0-9_]*$/', $nomeConfiguracao) && getenv($nomeConfiguracao) === false) {
            putenv($nomeConfiguracao . '=' . trim(trim($valorConfiguracao), "\"'"));
        }
    }
}

carregarConfiguracao();
date_default_timezone_set('America/Sao_Paulo');

function ambiente(string $nomeConfiguracao, string $padrao = ''): string
{
    $valorConfiguracao = getenv($nomeConfiguracao);
    return $valorConfiguracao === false ? $padrao : $valorConfiguracao;
}

function banco(): PDO
{
    static $conexao = null;
    if ($conexao === null) {
        $conexao = new PDO(
            'mysql:host=' . ambiente('BANCO_HOST', 'banco') . ';port=' . ambiente('BANCO_PORTA', '3306') . ';dbname=' . ambiente('BANCO_NOME', 'ruralshop') . ';charset=utf8mb4',
            ambiente('BANCO_USUARIO', 'ruralshop'),
            ambiente('BANCO_SENHA'),
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]
        );
        $conexao->exec("SET time_zone = '-03:00'");
    }
    return $conexao;
}

function consultar(string $consulta, array $parametros = []): PDOStatement
{
    $declaracao = banco()->prepare($consulta);
    $declaracao->execute($parametros);
    return $declaracao;
}
