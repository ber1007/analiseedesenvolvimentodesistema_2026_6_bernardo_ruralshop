<?php
declare(strict_types=1);

function emTransacao(callable $operacao): mixed
{
    $conexao = banco();
    $conexao->beginTransaction();
    try {
        $resultado = $operacao();
        $conexao->commit();
        return $resultado;
    } catch (Throwable $erro) {
        if ($conexao->inTransaction()) {
            $conexao->rollBack();
        }
        throw $erro;
    }
}

function centavos(string|float|int $valor): int
{
    return (int) round((float) $valor * 100);
}

function valorMonetario(int $valorCentavos): string
{
    return number_format($valorCentavos / 100, 2, '.', '');
}

function registrarMovimentacao(int $identificadorProduto, int $identificadorUsuario, string $tipo, string $motivo, int $quantidade, ?int $identificadorItem = null): void
{
    if ($quantidade <= 0) {
        return;
    }
    $saldo = (int) consultar('SELECT quantidade_estoque FROM produtos WHERE id_produto=?', [$identificadorProduto])->fetchColumn();
    consultar('INSERT INTO movimentacoes_estoque (id_produto,id_usuario,id_item,tipo,motivo,quantidade,saldo_apos) VALUES (?,?,?,?,?,?,?)', [$identificadorProduto, $identificadorUsuario, $identificadorItem, $tipo, $motivo, $quantidade, $saldo]);
}

function obterMovimentacoes(): array
{
    $usuario = autenticar('Produtor');
    $movimentacoes = consultar('SELECT m.id_movimentacao,m.id_produto,p.nome_produto,m.id_item,m.tipo,m.motivo,m.quantidade,m.saldo_apos,m.data_hora FROM movimentacoes_estoque m JOIN produtos p ON p.id_produto=m.id_produto WHERE p.id_produtor=? ORDER BY m.id_movimentacao DESC LIMIT 200', [$usuario['id_usuario']])->fetchAll();
    foreach ($movimentacoes as &$movimentacao) {
        foreach (['id_movimentacao','id_produto','quantidade','saldo_apos'] as $campo) {
            $movimentacao[$campo] = (int) $movimentacao[$campo];
        }
        $movimentacao['id_item'] = $movimentacao['id_item'] === null ? null : (int) $movimentacao['id_item'];
    }
    unset($movimentacao);
    return ['movimentacoes' => $movimentacoes];
}

function obterCarrinho(): array
{
    $usuario = autenticar('Comprador');
    $itens = consultar('SELECT p.id_produto,p.id_produtor,p.nome_produto,p.foto,p.preco,p.quantidade_estoque,p.unidade,p.ativo,u.nome AS produtor,u.propriedade,u.cidade,u.estado,ic.quantidade FROM itens_carrinho ic JOIN carrinhos c ON c.id_carrinho=ic.id_carrinho JOIN produtos p ON p.id_produto=ic.id_produto JOIN usuarios u ON u.id_usuario=p.id_produtor WHERE c.id_usuario=? ORDER BY ic.id_item_carrinho', [$usuario['id_usuario']])->fetchAll();
    $subtotalCentavos = 0;
    foreach ($itens as &$item) {
        $item['id_produto'] = (int) $item['id_produto'];
        $item['id_produtor'] = (int) $item['id_produtor'];
        $item['quantidade'] = (int) $item['quantidade'];
        $item['quantidade_estoque'] = (int) $item['quantidade_estoque'];
        $item['ativo'] = (bool) $item['ativo'];
        $subtotalItem = centavos($item['preco']) * $item['quantidade'];
        $subtotalCentavos += $subtotalItem;
        $item['preco'] = (float) $item['preco'];
        $item['subtotal'] = $subtotalItem / 100;
    }
    unset($item);
    $freteCentavos = $itens === [] ? 0 : 1200;
    return ['itens' => $itens, 'subtotal' => $subtotalCentavos / 100, 'frete' => $freteCentavos / 100, 'total' => ($subtotalCentavos + $freteCentavos) / 100];
}

function atualizarCarrinho(array $dados): array
{
    $usuario = autenticar('Comprador');
    $identificador = inteiro($dados['id_produto'] ?? null);
    $quantidade = inteiro($dados['quantidade'] ?? null, 0);
    emTransacao(function () use ($usuario, $identificador, $quantidade): void {
        consultar('SELECT id_usuario FROM usuarios WHERE id_usuario=? FOR UPDATE', [$usuario['id_usuario']]);
        consultar('INSERT IGNORE INTO carrinhos (id_usuario) VALUES (?)', [$usuario['id_usuario']]);
        $identificadorCarrinho = (int) consultar('SELECT id_carrinho FROM carrinhos WHERE id_usuario=?', [$usuario['id_usuario']])->fetchColumn();
        if ($quantidade === 0) {
            consultar('DELETE FROM itens_carrinho WHERE id_carrinho=? AND id_produto=?', [$identificadorCarrinho, $identificador]);
            return;
        }
        $produto = consultar('SELECT quantidade_estoque,ativo FROM produtos WHERE id_produto=? FOR UPDATE', [$identificador])->fetch();
        exigir($produto !== false && (bool) $produto['ativo'], 'Este produto não está disponível.', 404);
        exigir($quantidade <= (int) $produto['quantidade_estoque'], 'A quantidade solicitada excede o estoque disponível.', 409);
        consultar('INSERT INTO itens_carrinho (id_carrinho,id_produto,quantidade) VALUES (?,?,?) ON DUPLICATE KEY UPDATE quantidade=?', [$identificadorCarrinho, $identificador, $quantidade, $quantidade]);
    });
    return obterCarrinho();
}

function criarNotificacao(int $identificadorUsuario, int $identificadorPedido, string $mensagem): void
{
    consultar('INSERT INTO notificacoes (id_usuario,id_pedido,mensagem) VALUES (?,?,?)', [$identificadorUsuario, $identificadorPedido, $mensagem]);
}

function finalizarPedido(array $dados): array
{
    $usuario = autenticar('Comprador');
    $endereco = validarEndereco($dados);
    $endereco['destinatario'] = texto($dados, 'destinatario', 3, 100);
    $endereco['numero'] = texto($dados, 'numero', 1, 20);
    $endereco['complemento'] = isset($dados['complemento']) ? texto($dados, 'complemento', 0, 100) : '';
    $formaPagamento = texto($dados, 'forma_pagamento', 1, 50);
    exigir(in_array($formaPagamento, ['Pix', 'Cartão de crédito', 'Boleto bancário'], true), 'Escolha uma forma de pagamento válida.');
    $chaveIdempotencia = texto($dados, 'chave_idempotencia', 16, 80);
    exigir(preg_match('/^[a-zA-Z0-9-]+$/', $chaveIdempotencia) === 1, 'Identificador de confirmação inválido.');
    $identificadorPedido = emTransacao(function () use ($usuario, $endereco, $formaPagamento, $chaveIdempotencia): int {
        consultar('SELECT id_usuario FROM usuarios WHERE id_usuario=? FOR UPDATE', [$usuario['id_usuario']]);
        $existente = consultar('SELECT id_pedido FROM pedidos WHERE id_usuario=? AND chave_idempotencia=?', [$usuario['id_usuario'], $chaveIdempotencia])->fetch();
        if ($existente !== false) {
            return (int) $existente['id_pedido'];
        }
        $itens = consultar('SELECT ic.quantidade,p.* FROM itens_carrinho ic JOIN carrinhos c ON c.id_carrinho=ic.id_carrinho JOIN produtos p ON p.id_produto=ic.id_produto WHERE c.id_usuario=? ORDER BY p.id_produto FOR UPDATE', [$usuario['id_usuario']])->fetchAll();
        exigir($itens !== [], 'Adicione produtos ao carrinho antes de finalizar.');
        $subtotalCentavos = 0;
        $produtores = [];
        foreach ($itens as $item) {
            exigir((bool) $item['ativo'] && (int) $item['quantidade'] <= (int) $item['quantidade_estoque'], 'Estoque insuficiente para ' . $item['nome_produto'] . '. Ajuste o carrinho.', 409);
            $subtotalCentavos += centavos($item['preco']) * (int) $item['quantidade'];
            $produtores[(int) $item['id_produtor']] = true;
        }
        exigir($subtotalCentavos <= 99999999800, 'O valor do pedido ultrapassa o limite permitido.');
        $parametros = $endereco + ['id_usuario' => $usuario['id_usuario'], 'chave_idempotencia' => $chaveIdempotencia, 'forma_pagamento' => $formaPagamento, 'valor_total' => valorMonetario($subtotalCentavos + 1200)];
        consultar('INSERT INTO pedidos (id_usuario,chave_idempotencia,forma_pagamento,valor_total,frete,destinatario,cep,cidade,estado,endereco,numero,complemento) VALUES (:id_usuario,:chave_idempotencia,:forma_pagamento,:valor_total,12.00,:destinatario,:cep,:cidade,:estado,:endereco,:numero,:complemento)', $parametros);
        $identificadorPedido = (int) banco()->lastInsertId();
        foreach ($itens as $item) {
            consultar('INSERT INTO itens (id_pedido,id_produto,nome_produto,quantidade,preco_unitario) VALUES (?,?,?,?,?)', [$identificadorPedido, $item['id_produto'], $item['nome_produto'], $item['quantidade'], $item['preco']]);
            $identificadorItem = (int) banco()->lastInsertId();
            $alteracao = consultar('UPDATE produtos SET quantidade_estoque=quantidade_estoque-? WHERE id_produto=? AND quantidade_estoque>=?', [$item['quantidade'], $item['id_produto'], $item['quantidade']]);
            exigir($alteracao->rowCount() === 1, 'O estoque foi atualizado. Revise seu carrinho.', 409);
            registrarMovimentacao((int) $item['id_produto'], (int) $usuario['id_usuario'], 'Saída', 'Venda', (int) $item['quantidade'], $identificadorItem);
        }
        foreach (array_keys($produtores) as $identificadorProdutor) {
            criarNotificacao($identificadorProdutor, $identificadorPedido, 'Novo pedido #' . $identificadorPedido . ' recebido. Confira os produtos e prepare a entrega.');
        }
        criarNotificacao((int) $usuario['id_usuario'], $identificadorPedido, 'Pedido #' . $identificadorPedido . ' registrado e aguardando confirmação dos produtores.');
        consultar('DELETE ic FROM itens_carrinho ic JOIN carrinhos c ON c.id_carrinho=ic.id_carrinho WHERE c.id_usuario=?', [$usuario['id_usuario']]);
        return $identificadorPedido;
    });
    return ['pedido' => obterPedido($identificadorPedido, $usuario)];
}

function statusAgregado(array $situacoes): string
{
    $situacoesAtivas = array_values(array_filter($situacoes, fn(string $situacao): bool => $situacao !== 'Cancelado'));
    if ($situacoesAtivas === []) {
        return 'Cancelado';
    }
    foreach (['Pendente','Em Preparo','Enviado','Entregue'] as $situacao) {
        if (in_array($situacao, $situacoesAtivas, true)) {
            return $situacao;
        }
    }
    return 'Pendente';
}

function obterPedido(int $identificador, array $usuario): array
{
    $pedido = consultar('SELECT id_pedido,id_usuario,valor_total,frete,status,forma_pagamento,destinatario,cep,cidade,estado,endereco,numero,complemento,data_hora FROM pedidos WHERE id_pedido=?', [$identificador])->fetch();
    exigir($pedido !== false, 'Pedido não encontrado.', 404);
    $parametros = [$identificador];
    $restricao = '';
    if ($usuario['tipo_usuario'] === 'Comprador') {
        exigir((int) $pedido['id_usuario'] === (int) $usuario['id_usuario'], 'Pedido não encontrado.', 404);
    } else {
        $restricao = ' AND p.id_produtor=?';
        $parametros[] = $usuario['id_usuario'];
    }
    $itens = consultar('SELECT i.id_item,i.id_produto,i.nome_produto,i.quantidade,i.preco_unitario,i.status_item,p.foto,p.unidade,p.id_produtor,u.nome AS produtor,u.propriedade,u.telefone AS telefone_produtor,EXISTS(SELECT 1 FROM avaliacoes a WHERE a.id_item=i.id_item) AS avaliado FROM itens i JOIN produtos p ON p.id_produto=i.id_produto JOIN usuarios u ON u.id_usuario=p.id_produtor WHERE i.id_pedido=?' . $restricao . ' ORDER BY i.id_item', $parametros)->fetchAll();
    exigir($itens !== [], 'Pedido não encontrado.', 404);
    foreach ($itens as &$item) {
        $item['id_item'] = (int) $item['id_item'];
        $item['id_produto'] = (int) $item['id_produto'];
        $item['quantidade'] = (int) $item['quantidade'];
        $item['preco_unitario'] = (float) $item['preco_unitario'];
        $item['avaliado'] = (bool) $item['avaliado'];
        $item['subtotal'] = $item['quantidade'] * $item['preco_unitario'];
    }
    unset($item);
    $pedido['id_pedido'] = (int) $pedido['id_pedido'];
    $pedido['valor_total'] = (float) $pedido['valor_total'];
    $pedido['frete'] = (float) $pedido['frete'];
    $pedido['itens'] = $itens;
    if ($usuario['tipo_usuario'] === 'Produtor') {
        $comprador = consultar('SELECT nome,telefone FROM usuarios WHERE id_usuario=?', [$pedido['id_usuario']])->fetch();
        $pedido['comprador'] = $comprador['nome'];
        $pedido['telefone_comprador'] = $comprador['telefone'];
        $pedido['status_geral'] = $pedido['status'];
        $pedido['status'] = statusAgregado(array_column($itens, 'status_item'));
        $pedido['frete'] = 0;
        $pedido['valor_total'] = array_sum(array_column($itens, 'subtotal'));
    }
    unset($pedido['id_usuario']);
    return $pedido;
}

function obterPedidos(): array
{
    $usuario = autenticar();
    if ($usuario['tipo_usuario'] === 'Comprador') {
        $identificadores = consultar('SELECT id_pedido FROM pedidos WHERE id_usuario=? ORDER BY data_hora DESC,id_pedido DESC', [$usuario['id_usuario']])->fetchAll(PDO::FETCH_COLUMN);
    } else {
        $identificadores = consultar('SELECT DISTINCT pe.id_pedido,pe.data_hora FROM pedidos pe JOIN itens i ON i.id_pedido=pe.id_pedido JOIN produtos p ON p.id_produto=i.id_produto WHERE p.id_produtor=? ORDER BY pe.data_hora DESC,pe.id_pedido DESC', [$usuario['id_usuario']])->fetchAll(PDO::FETCH_COLUMN);
    }
    $pedidos = array_map(fn(mixed $identificador): array => obterPedido((int) $identificador, $usuario), $identificadores);
    $status = $_GET['status'] ?? '';
    $dataInicio = $_GET['data_inicio'] ?? '';
    $dataFim = $_GET['data_fim'] ?? '';
    foreach ([$dataInicio, $dataFim] as $data) {
        exigir(is_string($data) && ($data === '' || preg_match('/^\d{4}-\d{2}-\d{2}$/', $data)), 'Informe datas válidas para o filtro.');
    }
    exigir(is_string($status) && ($status === '' || in_array($status, ['Pendente','Em Preparo','Enviado','Entregue','Cancelado'], true)), 'Status inválido.');
    $pedidos = array_values(array_filter($pedidos, fn(array $pedido): bool => ($status === '' || $pedido['status'] === $status) && ($dataInicio === '' || substr($pedido['data_hora'], 0, 10) >= $dataInicio) && ($dataFim === '' || substr($pedido['data_hora'], 0, 10) <= $dataFim)));
    return ['pedidos' => $pedidos];
}

function atualizarStatusPedido(int $identificador, array $dados): array
{
    $usuario = autenticar('Produtor');
    $novoStatus = texto($dados, 'status', 1, 20);
    exigir(in_array($novoStatus, ['Pendente','Em Preparo','Enviado','Entregue','Cancelado'], true), 'Status inválido.');
    emTransacao(function () use ($identificador, $usuario, $novoStatus): void {
        $pedido = consultar('SELECT id_usuario FROM pedidos WHERE id_pedido=? FOR UPDATE', [$identificador])->fetch();
        exigir($pedido !== false, 'Pedido não encontrado.', 404);
        $itens = consultar('SELECT i.* FROM itens i JOIN produtos p ON p.id_produto=i.id_produto WHERE i.id_pedido=? AND p.id_produtor=? ORDER BY i.id_produto FOR UPDATE', [$identificador, $usuario['id_usuario']])->fetchAll();
        exigir($itens !== [], 'Pedido não encontrado.', 404);
        $transicoes = ['Pendente' => ['Em Preparo','Cancelado'], 'Em Preparo' => ['Enviado','Cancelado'], 'Enviado' => ['Entregue'], 'Entregue' => [], 'Cancelado' => []];
        $houveAlteracao = false;
        foreach ($itens as $item) {
            if ($item['status_item'] === $novoStatus) {
                continue;
            }
            exigir(in_array($novoStatus, $transicoes[$item['status_item']], true), 'A mudança de status solicitada não é permitida.', 409);
            if ($novoStatus === 'Cancelado') {
                consultar('UPDATE produtos SET quantidade_estoque=quantidade_estoque+? WHERE id_produto=?', [$item['quantidade'], $item['id_produto']]);
                registrarMovimentacao((int) $item['id_produto'], (int) $usuario['id_usuario'], 'Entrada', 'Cancelamento', (int) $item['quantidade'], (int) $item['id_item']);
            }
            consultar('UPDATE itens SET status_item=? WHERE id_item=?', [$novoStatus, $item['id_item']]);
            $houveAlteracao = true;
        }
        $situacoes = consultar('SELECT status_item FROM itens WHERE id_pedido=?', [$identificador])->fetchAll(PDO::FETCH_COLUMN);
        consultar('UPDATE pedidos SET status=? WHERE id_pedido=?', [statusAgregado($situacoes), $identificador]);
        if ($houveAlteracao) {
            $nomeProdutor = $usuario['propriedade'] !== '' ? $usuario['propriedade'] : $usuario['nome'];
            criarNotificacao((int) $pedido['id_usuario'], $identificador, 'Pedido #' . $identificador . ': ' . $nomeProdutor . ' atualizou seus produtos para ' . $novoStatus . '.');
        }
    });
    return ['pedido' => obterPedido($identificador, $usuario)];
}

function registrarAvaliacao(array $dados): array
{
    $usuario = autenticar('Comprador');
    $identificadorPedido = inteiro($dados['id_pedido'] ?? null);
    $identificadorProduto = inteiro($dados['id_produto'] ?? null);
    $nota = inteiro($dados['nota'] ?? null, 1, 5);
    $comentario = isset($dados['comentario']) ? texto($dados, 'comentario', 0, 2000) : '';
    $avaliacaoEntrega = texto($dados, 'avaliacao_entrega', 1, 20);
    exigir(in_array($avaliacaoEntrega, ['No prazo', 'Atrasou', 'Adiantou'], true), 'Informe como foi a entrega.');
    $item = consultar("SELECT i.id_item FROM itens i JOIN pedidos pe ON pe.id_pedido=i.id_pedido WHERE pe.id_pedido=? AND pe.id_usuario=? AND pe.status='Entregue' AND i.id_produto=? AND i.status_item='Entregue'", [$identificadorPedido, $usuario['id_usuario'], $identificadorProduto])->fetch();
    exigir($item !== false, 'A avaliação está disponível somente para produtos de pedidos entregues.', 403);
    exigir(!consultar('SELECT id_avaliacao FROM avaliacoes WHERE id_item=?', [$item['id_item']])->fetch(), 'Este produto já foi avaliado nesta compra.', 409);
    consultar('INSERT INTO avaliacoes (id_item,nota,comentario,avaliacao_entrega) VALUES (?,?,?,?)', [$item['id_item'], $nota, $comentario, $avaliacaoEntrega]);
    return ['mensagem' => 'Avaliação registrada. Obrigado por compartilhar sua experiência.'];
}

function obterNotificacoes(): array
{
    $usuario = autenticar();
    return ['notificacoes' => consultar('SELECT id_notificacao,id_pedido,mensagem,lida,data_hora FROM notificacoes WHERE id_usuario=? ORDER BY data_hora DESC,id_notificacao DESC LIMIT 100', [$usuario['id_usuario']])->fetchAll()];
}

function lerNotificacoes(): array
{
    $usuario = autenticar();
    consultar('UPDATE notificacoes SET lida=1 WHERE id_usuario=? AND lida=0', [$usuario['id_usuario']]);
    return obterNotificacoes();
}
