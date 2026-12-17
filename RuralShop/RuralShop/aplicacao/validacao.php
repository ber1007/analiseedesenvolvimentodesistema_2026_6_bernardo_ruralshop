<?php
declare(strict_types=1);

final class ErroAplicacao extends RuntimeException
{
    public function __construct(string $mensagem, public readonly int $codigoHttp = 422)
    {
        parent::__construct($mensagem);
    }
}

function exigir(bool $condicao, string $mensagem, int $codigoHttp = 422): void
{
    if (!$condicao) {
        throw new ErroAplicacao($mensagem, $codigoHttp);
    }
}

function texto(array $dados, string $campo, int $minimo = 1, int $maximo = 255): string
{
    exigir(isset($dados[$campo]) && is_string($dados[$campo]), 'Informe o campo ' . str_replace('_', ' ', $campo) . '.');
    $valor = trim($dados[$campo]);
    exigir(mb_strlen($valor) >= $minimo && mb_strlen($valor) <= $maximo, 'Confira o campo ' . str_replace('_', ' ', $campo) . '.');
    return $valor;
}

function inteiro(mixed $valor, int $minimo = 1, int $maximo = 1000000): int
{
    $numero = filter_var($valor, FILTER_VALIDATE_INT);
    exigir($numero !== false && $numero >= $minimo && $numero <= $maximo, 'Informe uma quantidade ou identificador válido.');
    return $numero;
}

function documentoValido(string $documento): bool
{
    if (!preg_match('/^(\d{11}|\d{14})$/', $documento) || preg_match('/^(\d)\1+$/', $documento)) {
        return false;
    }
    if (strlen($documento) === 11) {
        for ($posicao = 9; $posicao < 11; $posicao++) {
            $soma = 0;
            for ($indice = 0; $indice < $posicao; $indice++) {
                $soma += (int) $documento[$indice] * ($posicao + 1 - $indice);
            }
            $digito = ($soma * 10) % 11;
            if ($digito === 10) {
                $digito = 0;
            }
            if ($digito !== (int) $documento[$posicao]) {
                return false;
            }
        }
        return true;
    }
    for ($posicao = 12; $posicao < 14; $posicao++) {
        $peso = $posicao - 7;
        $soma = 0;
        for ($indice = 0; $indice < $posicao; $indice++) {
            $soma += (int) $documento[$indice] * $peso;
            $peso = $peso === 2 ? 9 : $peso - 1;
        }
        $resto = $soma % 11;
        $digito = $resto < 2 ? 0 : 11 - $resto;
        if ($digito !== (int) $documento[$posicao]) {
            return false;
        }
    }
    return true;
}

function validarEndereco(array $dados): array
{
    $cep = preg_replace('/\D/', '', texto($dados, 'cep', 8, 9));
    exigir(strlen($cep) === 8, 'Informe um CEP válido.');
    $estado = strtoupper(texto($dados, 'estado', 2, 2));
    exigir(in_array($estado, ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'], true), 'Informe um estado válido.');
    return ['cep' => $cep, 'cidade' => texto($dados, 'cidade', 2, 100), 'estado' => $estado, 'endereco' => texto($dados, 'endereco', 3, 255)];
}

function validarUsuario(array $dados, bool $cadastro): array
{
    $usuario = validarEndereco($dados);
    $usuario['nome'] = texto($dados, 'nome', 3, 100);
    $usuario['email'] = mb_strtolower(texto($dados, 'email', 5, 100));
    exigir(filter_var($usuario['email'], FILTER_VALIDATE_EMAIL) !== false, 'Informe um e-mail válido.');
    $usuario['cpf_cnpj'] = preg_replace('/\D/', '', texto($dados, 'cpf_cnpj', 11, 20));
    exigir(documentoValido($usuario['cpf_cnpj']), 'Informe um CPF ou CNPJ válido.');
    $usuario['telefone'] = preg_replace('/\D/', '', texto($dados, 'telefone', 10, 20));
    exigir(in_array(strlen($usuario['telefone']), [10, 11, 12, 13], true), 'Informe um telefone válido com DDD.');
    $usuario['propriedade'] = isset($dados['propriedade']) ? texto($dados, 'propriedade', 0, 120) : '';
    if ($cadastro) {
        $usuario['tipo_usuario'] = texto($dados, 'tipo_usuario', 1, 20);
        exigir(in_array($usuario['tipo_usuario'], ['Produtor', 'Comprador'], true), 'Escolha comprador ou produtor.');
        $senha = validarSenha($dados, 'senha');
        $usuario['senha'] = password_hash($senha, PASSWORD_DEFAULT);
    }
    return $usuario;
}

function validarSenha(array $dados, string $campo): string
{
    $senha = texto($dados, $campo, 8, 72);
    exigir(strlen($senha) <= 72 && !str_contains($senha, "\0"), 'A senha deve ter de 8 a 72 caracteres e no máximo 72 bytes.');
    exigir(preg_match('/[A-Za-z]/', $senha) === 1 && preg_match('/\d/', $senha) === 1, 'A senha deve conter pelo menos uma letra e um número.');
    return $senha;
}

function validarProduto(array $dados): array
{
    $produto = [
        'nome_produto' => texto($dados, 'nome_produto', 2, 100),
        'descricao' => isset($dados['descricao']) ? texto($dados, 'descricao', 0, 2000) : '',
        'id_categoria' => inteiro($dados['id_categoria'] ?? null),
        'quantidade_estoque' => inteiro($dados['quantidade_estoque'] ?? null, 0),
        'unidade' => texto($dados, 'unidade', 1, 20),
        'organico' => !empty($dados['organico']) ? 1 : 0,
        'ativo' => !array_key_exists('ativo', $dados) || !empty($dados['ativo']) ? 1 : 0,
        'foto' => $dados['foto'] ?? '/imagens/milho.svg',
        'data_colheita' => empty($dados['data_colheita']) ? null : texto($dados, 'data_colheita', 10, 10)
    ];
    exigir(in_array($produto['unidade'], ['kg', 'unidade', 'maço', 'saca', 'litro', 'caixa', 'pacote'], true), 'Escolha uma unidade válida.');
    exigir(is_numeric($dados['preco'] ?? null), 'Informe um preço válido.');
    $produto['preco'] = round((float) $dados['preco'], 2);
    exigir($produto['preco'] > 0 && $produto['preco'] <= 99999999.99, 'O preço deve ser maior que zero.');
    exigir(is_string($produto['foto']) && preg_match('#^/(imagens/[a-z0-9-]+\.svg|uploads/[a-f0-9]{32}\.(jpg|png|webp))$#', $produto['foto']) === 1, 'Imagem inválida.');
    if ($produto['data_colheita'] !== null) {
        $dataColheita = DateTimeImmutable::createFromFormat('!Y-m-d', $produto['data_colheita']);
        exigir($dataColheita !== false && $dataColheita->format('Y-m-d') === $produto['data_colheita'], 'Informe uma data de colheita válida.');
    }
    return $produto;
}
