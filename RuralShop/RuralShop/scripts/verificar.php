<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/aplicacao/configuracao.php';
require_once dirname(__DIR__) . '/aplicacao/validacao.php';
require_once dirname(__DIR__) . '/aplicacao/pedidos.php';

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

try {
    $tabelasEsperadas = ['usuarios','categorias','produtos','carrinhos','itens_carrinho','pedidos','itens','avaliacoes','movimentacoes_estoque','notificacoes','tentativas_acesso'];
    $tabelasExistentes = consultar('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    exigir(array_diff($tabelasEsperadas, $tabelasExistentes) === [], 'A estrutura do banco está incompleta.');
    exigir(documentoValido('52998224725') && documentoValido('11222333000181'), 'Falha na validação de documentos válidos.');
    exigir(!documentoValido('11111111111') && !documentoValido('52998224724'), 'Falha na rejeição de documentos inválidos.');
    exigir(statusAgregado(['Cancelado','Enviado','Entregue']) === 'Enviado', 'Falha no andamento de pedidos com múltiplos produtores.');
    exigir(statusAgregado(['Cancelado','Cancelado']) === 'Cancelado', 'Falha no cancelamento do pedido.');
    exigir(centavos('6.90') * 3 === 2070, 'Falha no cálculo monetário.');
    $estoquesInvalidos = consultar('SELECT COUNT(*) FROM produtos WHERE quantidade_estoque<0 OR preco<=0')->fetchColumn();
    exigir((int) $estoquesInvalidos === 0, 'Há produtos com estoque ou preço inválido.');
    $saldosDivergentes = consultar('SELECT COUNT(*) FROM produtos p WHERE EXISTS(SELECT 1 FROM movimentacoes_estoque m WHERE m.id_produto=p.id_produto) AND p.quantidade_estoque<>(SELECT m.saldo_apos FROM movimentacoes_estoque m WHERE m.id_produto=p.id_produto ORDER BY m.id_movimentacao DESC LIMIT 1)')->fetchColumn();
    exigir((int) $saldosDivergentes === 0, 'O histórico de movimentações diverge do estoque dos produtos.');
    fwrite(STDOUT, "Conexão, estrutura e verificações de integridade concluídas.\n");
} catch (Throwable $erro) {
    fwrite(STDERR, $erro->getMessage() . "\n");
    exit(1);
}
