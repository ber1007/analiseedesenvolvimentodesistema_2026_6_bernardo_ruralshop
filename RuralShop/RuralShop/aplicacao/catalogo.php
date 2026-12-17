<?php
declare(strict_types=1);

function consultaProdutos(): string
{
    return "SELECT p.*,c.nome_categoria AS categoria,u.nome AS produtor,u.propriedade,u.cidade,u.estado,
    COALESCE((SELECT ROUND(AVG(a.nota),1) FROM avaliacoes a JOIN itens i ON i.id_item=a.id_item WHERE i.id_produto=p.id_produto),0) AS nota_media,
    (SELECT COUNT(*) FROM avaliacoes a JOIN itens i ON i.id_item=a.id_item WHERE i.id_produto=p.id_produto) AS total_avaliacoes,
    COALESCE((SELECT SUM(i.quantidade) FROM itens i WHERE i.id_produto=p.id_produto AND i.status_item<>'Cancelado'),0) AS quantidade_vendida
    FROM produtos p JOIN categorias c ON c.id_categoria=p.id_categoria JOIN usuarios u ON u.id_usuario=p.id_produtor";
}

function normalizarProduto(array $produto): array
{
    foreach (['id_produto','id_produtor','id_categoria','quantidade_estoque','quantidade_vendida','total_avaliacoes'] as $campo) {
        $produto[$campo] = (int) $produto[$campo];
    }
    $produto['preco'] = (float) $produto['preco'];
    $produto['nota_media'] = (float) $produto['nota_media'];
    $produto['organico'] = (bool) $produto['organico'];
    $produto['ativo'] = (bool) $produto['ativo'];
    return $produto;
}

function obterCatalogo(): array
{
    $produtos = consultar(consultaProdutos() . ' WHERE p.ativo=1 ORDER BY p.id_produto')->fetchAll();
    $produtores = consultar("SELECT u.id_usuario AS id_produtor,u.nome,u.propriedade,u.cidade,u.estado,
    COALESCE((SELECT ROUND(AVG(a.nota),1) FROM avaliacoes a JOIN itens i ON i.id_item=a.id_item JOIN produtos p ON p.id_produto=i.id_produto WHERE p.id_produtor=u.id_usuario),0) AS nota_media,
    (SELECT COUNT(*) FROM produtos p WHERE p.id_produtor=u.id_usuario AND p.ativo=1) AS total_produtos
    FROM usuarios u WHERE u.tipo_usuario='Produtor' AND EXISTS(SELECT 1 FROM produtos p WHERE p.id_produtor=u.id_usuario AND p.ativo=1) ORDER BY u.nome")->fetchAll();
    return ['produtos' => array_map('normalizarProduto', $produtos), 'categorias' => consultar('SELECT id_categoria,nome_categoria FROM categorias ORDER BY id_categoria')->fetchAll(), 'produtores' => $produtores];
}

function obterProduto(int $identificador): array
{
    $produto = consultar(consultaProdutos() . ' WHERE p.id_produto=? AND p.ativo=1', [$identificador])->fetch();
    exigir($produto !== false, 'Produto não encontrado.', 404);
    $avaliacoes = consultar("SELECT a.id_avaliacao,a.nota,a.comentario,a.avaliacao_entrega,a.data_hora,SUBSTRING_INDEX(u.nome,' ',1) AS comprador FROM avaliacoes a JOIN itens i ON i.id_item=a.id_item JOIN pedidos pe ON pe.id_pedido=i.id_pedido JOIN usuarios u ON u.id_usuario=pe.id_usuario WHERE i.id_produto=? ORDER BY a.data_hora DESC", [$identificador])->fetchAll();
    return ['produto' => normalizarProduto($produto), 'avaliacoes' => $avaliacoes];
}

function salvarProduto(array $dados, ?int $identificador): array
{
    $usuario = autenticar('Produtor');
    $produto = validarProduto($dados);
    exigir(consultar('SELECT id_categoria FROM categorias WHERE id_categoria=?', [$produto['id_categoria']])->fetch() !== false, 'Categoria não encontrada.');
    $identificador = emTransacao(function () use ($usuario, $produto, $identificador): int {
        if ($identificador !== null) {
            $atual = consultar('SELECT quantidade_estoque FROM produtos WHERE id_produto=? AND id_produtor=? FOR UPDATE', [$identificador, $usuario['id_usuario']])->fetch();
            exigir($atual !== false, 'Produto não encontrado.', 404);
            $produto['id_produto'] = $identificador;
            $produto['id_produtor'] = $usuario['id_usuario'];
            consultar('UPDATE produtos SET nome_produto=:nome_produto,descricao=:descricao,id_categoria=:id_categoria,preco=:preco,quantidade_estoque=:quantidade_estoque,unidade=:unidade,organico=:organico,ativo=:ativo,foto=:foto,data_colheita=:data_colheita WHERE id_produto=:id_produto AND id_produtor=:id_produtor', $produto);
            $diferenca = (int) $produto['quantidade_estoque'] - (int) $atual['quantidade_estoque'];
            if ($diferenca > 0) {
                registrarMovimentacao($identificador, (int) $usuario['id_usuario'], 'Entrada', 'Reposição', $diferenca);
            } elseif ($diferenca < 0) {
                registrarMovimentacao($identificador, (int) $usuario['id_usuario'], 'Saída', 'Ajuste', -$diferenca);
            }
            return $identificador;
        }
        $produto['id_produtor'] = $usuario['id_usuario'];
        consultar('INSERT INTO produtos (id_produtor,nome_produto,descricao,id_categoria,preco,quantidade_estoque,unidade,organico,ativo,foto,data_colheita) VALUES (:id_produtor,:nome_produto,:descricao,:id_categoria,:preco,:quantidade_estoque,:unidade,:organico,:ativo,:foto,:data_colheita)', $produto);
        $novo = (int) banco()->lastInsertId();
        registrarMovimentacao($novo, (int) $usuario['id_usuario'], 'Entrada', 'Cadastro inicial', (int) $produto['quantidade_estoque']);
        return $novo;
    });
    $produtoSalvo = consultar(consultaProdutos() . ' WHERE p.id_produto=?', [$identificador])->fetch();
    return ['produto' => normalizarProduto($produtoSalvo)];
}

function obterPainel(): array
{
    $usuario = autenticar('Produtor');
    $produtos = consultar(consultaProdutos() . ' WHERE p.id_produtor=? ORDER BY p.id_produto DESC', [$usuario['id_usuario']])->fetchAll();
    $indicadores = consultar("SELECT COALESCE(SUM(i.quantidade*i.preco_unitario),0) AS total_vendido,COUNT(DISTINCT i.id_pedido) AS total_pedidos FROM itens i JOIN produtos p ON p.id_produto=i.id_produto WHERE p.id_produtor=? AND i.status_item<>'Cancelado'", [$usuario['id_usuario']])->fetch();
    $indicadores['total_vendido'] = (float) $indicadores['total_vendido'];
    $indicadores['total_pedidos'] = (int) $indicadores['total_pedidos'];
    $indicadores['produtos_ativos'] = count(array_filter($produtos, fn(array $produto): bool => (bool) $produto['ativo'] && (int) $produto['quantidade_estoque'] > 0));
    return ['indicadores' => $indicadores, 'produtos' => array_map('normalizarProduto', $produtos)];
}

function salvarImagem(): array
{
    autenticar('Produtor');
    exigir(isset($_FILES['arquivo']) && $_FILES['arquivo']['error'] === UPLOAD_ERR_OK, 'Selecione uma imagem de até 5 MB.');
    $arquivo = $_FILES['arquivo'];
    exigir($arquivo['size'] > 0 && $arquivo['size'] <= 5 * 1024 * 1024, 'A imagem deve ter até 5 MB.');
    $informacoes = @getimagesize($arquivo['tmp_name']);
    $extensoes = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    $tipoArquivo = (new finfo(FILEINFO_MIME_TYPE))->file($arquivo['tmp_name']);
    exigir($informacoes !== false && isset($extensoes[$tipoArquivo]) && $informacoes[0] <= 12000 && $informacoes[1] <= 12000, 'Envie uma imagem JPG, PNG ou WebP válida.');
    $pastaImagens = dirname(__DIR__) . '/public/uploads';
    if (!is_dir($pastaImagens)) {
        mkdir($pastaImagens, 0755, true);
    }
    $nomeImagem = bin2hex(random_bytes(16)) . '.' . $extensoes[$tipoArquivo];
    exigir(move_uploaded_file($arquivo['tmp_name'], $pastaImagens . '/' . $nomeImagem), 'Não foi possível salvar a imagem.', 500);
    return ['foto' => '/uploads/' . $nomeImagem];
}
