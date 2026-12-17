<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/aplicacao/configuracao.php';

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

function cpfDemonstracao(string $base): string
{
    for ($posicao = 9; $posicao < 11; $posicao++) {
        $soma = 0;
        for ($indice = 0; $indice < $posicao; $indice++) {
            $soma += (int) $base[$indice] * ($posicao + 1 - $indice);
        }
        $digito = ($soma * 10) % 11;
        $base .= (string) ($digito === 10 ? 0 : $digito);
    }
    return $base;
}

try {
    $colunaExiste = fn(string $tabela, string $coluna): bool => consultar('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?', [$tabela, $coluna])->fetchColumn() > 0;
    $avaliacoesAntigas = $colunaExiste('avaliacoes', 'id_pedido');
    if ($avaliacoesAntigas) {
        banco()->exec('RENAME TABLE avaliacoes TO avaliacoes_antigas');
    }
    banco()->exec(file_get_contents(dirname(__DIR__) . '/banco/estrutura.sql'));
    if ($avaliacoesAntigas) {
        banco()->exec('INSERT INTO avaliacoes (id_item,nota,comentario,avaliacao_entrega,data_hora) SELECT i.id_item,a.nota,a.comentario,a.avaliacao_entrega,a.data_hora FROM avaliacoes_antigas a JOIN itens i ON i.id_pedido=a.id_pedido AND i.id_produto=a.id_produto');
        banco()->exec('DROP TABLE avaliacoes_antigas');
    }
    if ($colunaExiste('carrinho', 'id_usuario')) {
        banco()->exec('INSERT IGNORE INTO carrinhos (id_usuario) SELECT DISTINCT id_usuario FROM carrinho');
        banco()->exec('INSERT INTO itens_carrinho (id_carrinho,id_produto,quantidade) SELECT c.id_carrinho,o.id_produto,o.quantidade FROM carrinho o JOIN carrinhos c ON c.id_usuario=o.id_usuario');
        banco()->exec('DROP TABLE carrinho');
    }
    banco()->exec("INSERT INTO movimentacoes_estoque (id_produto,id_usuario,tipo,motivo,quantidade,saldo_apos) SELECT p.id_produto,p.id_produtor,'Entrada','Cadastro inicial',p.quantidade_estoque,p.quantidade_estoque FROM produtos p WHERE p.quantidade_estoque>0 AND NOT EXISTS(SELECT 1 FROM movimentacoes_estoque m WHERE m.id_produto=p.id_produto)");
    foreach (['Grãos e cereais', 'Frutas', 'Verduras', 'Tubérculos', 'Insumos'] as $categoria) {
        consultar('INSERT IGNORE INTO categorias (nome_categoria) VALUES (?)', [$categoria]);
    }
    fwrite(STDOUT, "Estrutura do banco pronta.\n");
    if (!in_array('--demonstracao', $argv, true)) {
        exit(0);
    }
    if (ambiente('AMBIENTE', 'desenvolvimento') === 'producao') {
        throw new RuntimeException('Dados de demonstração são permitidos apenas no desenvolvimento.');
    }
    if (consultar('SELECT id_usuario FROM usuarios LIMIT 1')->fetch()) {
        fwrite(STDOUT, "Banco com usuários: demonstração não inserida para preservar os dados.\n");
        exit(0);
    }
    banco()->beginTransaction();
    $usuarios = [
        ['Ana Oliveira','comprar@ruralshop.local','Comprador','','529982247','11987654321','16015000','Araçatuba','SP','Rua dos Ipês, 120'],
        ['João Ferreira','produtor@ruralshop.local','Produtor','Sítio Boa Esperança','111444777','18991234567','16055000','Araçatuba','SP','Estrada Municipal do Campo, km 12'],
        ['Maria Aparecida','maria@ruralshop.local','Produtor','Fazenda Santa Clara','123456789','17998765432','15035000','São José do Rio Preto','SP','Estrada das Palmeiras, km 8'],
        ['Pedro Almeida','pedro@ruralshop.local','Produtor','Horta Raízes da Terra','987654321','34998765432','38010000','Uberaba','MG','Estrada da Serra, km 4']
    ];
    $identificadoresUsuarios = [];
    foreach ($usuarios as $usuario) {
        consultar('INSERT INTO usuarios (nome,email,senha,tipo_usuario,propriedade,cpf_cnpj,telefone,cep,cidade,estado,endereco) VALUES (?,?,?,?,?,?,?,?,?,?,?)', [$usuario[0],$usuario[1],password_hash('RuralShop@2026', PASSWORD_DEFAULT),$usuario[2],$usuario[3],cpfDemonstracao($usuario[4]),$usuario[5],$usuario[6],$usuario[7],$usuario[8],$usuario[9]]);
        $identificadoresUsuarios[] = (int) banco()->lastInsertId();
    }
    $categorias = [];
    foreach (consultar('SELECT id_categoria,nome_categoria FROM categorias')->fetchAll() as $categoria) {
        $categorias[$categoria['nome_categoria']] = (int) $categoria['id_categoria'];
    }
    $produtos = [
        ['Milho verde orgânico','Espigas frescas, colhidas no ponto certo. Cultivo orgânico no Sítio Boa Esperança, com cuidado em cada etapa.',6.90,120,'unidade',1,'milho','Grãos e cereais',1],
        ['Tomate italiano','Tomates firmes e saborosos, ideais para molhos e saladas. Colheita selecionada diretamente da nossa fazenda.',8.50,85,'kg',1,'tomate','Frutas',2],
        ['Alface crespa orgânica','Folhas crocantes e fresquinhas, cultivadas sem agrotóxicos. Da horta para a sua mesa.',3.50,64,'unidade',1,'alface','Verduras',3],
        ['Cenoura fresca','Cenouras selecionadas, ricas em cor e sabor. Uma escolha versátil para a alimentação de toda a família.',5.90,92,'kg',0,'cenoura','Tubérculos',1],
        ['Laranja pera','Laranjas doces e suculentas, perfeitas para um suco natural ou para consumir ao longo do dia.',4.80,150,'kg',0,'laranja','Frutas',2],
        ['Arroz integral','Arroz integral de produção familiar, com grãos selecionados e origem conhecida.',9.90,48,'kg',1,'arroz','Grãos e cereais',3],
        ['Mandioca de mesa','Mandioca macia e de cozimento rápido. Colhida com cuidado e pronta para as suas receitas favoritas.',6.50,78,'kg',0,'mandioca','Tubérculos',1],
        ['Café especial da fazenda','Café de torra média, com aroma marcante e notas de chocolate. Produzido em pequenos lotes.',24.90,36,'pacote',0,'cafe','Grãos e cereais',2]
    ];
    $vendidos = [];
    foreach ([[0,[[0,4],[1,2]]],[1,[[3,3],[6,2]]],[2,[[2,2],[5,1]]]] as [, $linhas]) {
        foreach ($linhas as [$indiceProduto,$quantidade]) {
            $vendidos[$indiceProduto] = ($vendidos[$indiceProduto] ?? 0) + $quantidade;
        }
    }
    $saldos = [];
    $identificadoresProdutos = [];
    foreach ($produtos as $indice => $produto) {
        consultar('INSERT INTO produtos (id_produtor,id_categoria,nome_produto,descricao,preco,quantidade_estoque,unidade,organico,foto,data_colheita) VALUES (?,?,?,?,?,?,?,?,?,?)', [$identificadoresUsuarios[$produto[8]],$categorias[$produto[7]],$produto[0],$produto[1],$produto[2],$produto[3],$produto[4],$produto[5],'/imagens/' . $produto[6] . '.svg',date('Y-m-d', strtotime('-1 day'))]);
        $identificadoresProdutos[] = (int) banco()->lastInsertId();
        $saldos[$indice] = $produto[3] + ($vendidos[$indice] ?? 0);
        consultar("INSERT INTO movimentacoes_estoque (id_produto,id_usuario,tipo,motivo,quantidade,saldo_apos) VALUES (?,?,'Entrada','Cadastro inicial',?,?)", [$identificadoresProdutos[$indice], $identificadoresUsuarios[$produto[8]], $saldos[$indice], $saldos[$indice]]);
    }
    $comprador = $identificadoresUsuarios[0];
    $pedidos = [
        ['Entregue','Pix',[[0,4],[1,2]],'-7 days'],
        ['Em Preparo','Cartão de crédito',[[3,3],[6,2]],'-1 day'],
        ['Pendente','Boleto bancário',[[2,2],[5,1]],'-2 hours']
    ];
    foreach ($pedidos as $indicePedido => $pedido) {
        $subtotal = 0;
        foreach ($pedido[2] as [$indiceProduto,$quantidade]) {
            $subtotal += (int) round($produtos[$indiceProduto][2] * 100) * $quantidade;
        }
        consultar('INSERT INTO pedidos (id_usuario,chave_idempotencia,valor_total,frete,status,forma_pagamento,destinatario,cep,cidade,estado,endereco,numero,complemento,data_hora) VALUES (?,?,?,12,?,?,?,?,?,?,?,?,?,?)', [$comprador,'demonstracao-pedido-' . $indicePedido,number_format(($subtotal + 1200) / 100,2,'.',''),$pedido[0],$pedido[1],'Ana Oliveira','16015000','Araçatuba','SP','Rua dos Ipês','120','Casa',date('Y-m-d H:i:s',strtotime($pedido[3]))]);
        $identificadorPedido = (int) banco()->lastInsertId();
        foreach ($pedido[2] as [$indiceProduto,$quantidade]) {
            consultar('INSERT INTO itens (id_pedido,id_produto,nome_produto,quantidade,preco_unitario,status_item) VALUES (?,?,?,?,?,?)', [$identificadorPedido,$identificadoresProdutos[$indiceProduto],$produtos[$indiceProduto][0],$quantidade,$produtos[$indiceProduto][2],$pedido[0]]);
            $identificadorItem = (int) banco()->lastInsertId();
            $saldos[$indiceProduto] -= $quantidade;
            consultar("INSERT INTO movimentacoes_estoque (id_produto,id_usuario,id_item,tipo,motivo,quantidade,saldo_apos) VALUES (?,?,?,'Saída','Venda',?,?)", [$identificadoresProdutos[$indiceProduto],$comprador,$identificadorItem,$quantidade,$saldos[$indiceProduto]]);
            if ($pedido[0] === 'Entregue') {
                consultar('INSERT INTO avaliacoes (id_item,nota,comentario,avaliacao_entrega) VALUES (?,?,?,?)', [$identificadorItem,5,'Produto fresquinho e de ótima qualidade. Recomendo!','No prazo']);
            }
        }
        consultar('INSERT INTO notificacoes (id_usuario,id_pedido,mensagem) VALUES (?,?,?)', [$comprador,$identificadorPedido,'Pedido #' . $identificadorPedido . ' está ' . $pedido[0] . '.']);
        $produtoresNotificados = [];
        foreach ($pedido[2] as [$indiceProduto,$quantidade]) {
            $identificadorProdutor = $identificadoresUsuarios[$produtos[$indiceProduto][8]];
            if (!isset($produtoresNotificados[$identificadorProdutor])) {
                consultar('INSERT INTO notificacoes (id_usuario,id_pedido,mensagem) VALUES (?,?,?)', [$identificadorProdutor,$identificadorPedido,'Pedido #' . $identificadorPedido . ' recebido. Acompanhe os produtos no seu painel.']);
                $produtoresNotificados[$identificadorProdutor] = true;
            }
        }
    }
    banco()->commit();
    fwrite(STDOUT, "Demonstração criada. Comprador: comprar@ruralshop.local. Produtor: produtor@ruralshop.local. Senha: RuralShop@2026\n");
} catch (Throwable $erro) {
    try {
        if (banco()->inTransaction()) {
            banco()->rollBack();
        }
    } catch (Throwable) {
    }
    fwrite(STDERR, 'Falha na preparação do banco: ' . $erro->getMessage() . "\n");
    exit(1);
}
