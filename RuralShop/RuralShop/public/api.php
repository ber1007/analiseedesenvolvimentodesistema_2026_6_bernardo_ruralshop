<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/aplicacao/configuracao.php';
require_once dirname(__DIR__) . '/aplicacao/validacao.php';
require_once dirname(__DIR__) . '/aplicacao/seguranca.php';
require_once dirname(__DIR__) . '/aplicacao/catalogo.php';
require_once dirname(__DIR__) . '/aplicacao/pedidos.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');

function responder(array $dados, int $codigoHttp = 200): never
{
    http_response_code($codigoHttp);
    echo json_encode($dados, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    exit;
}

try {
    $caminho = preg_replace('#^/api/?#', '', rtrim(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/', '/'));
    $metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($caminho === 'saude' && $metodo === 'GET') {
        consultar('SELECT 1');
        responder(['status' => 'disponivel']);
    }
    exigir(ambiente('AMBIENTE', 'desenvolvimento') !== 'producao' || conexaoSegura(), 'O acesso em produção exige uma conexão HTTPS.', 400);
    if ($caminho === 'catalogo' && $metodo === 'GET') {
        responder(obterCatalogo());
    }
    if ($metodo === 'GET' && preg_match('#^produtos/(\d+)$#', $caminho, $partesPublicas)) {
        responder(obterProduto(inteiro($partesPublicas[1])));
    }
    iniciarSessao();
    if (!in_array($metodo, ['GET','HEAD'], true)) {
        validarCsrf();
    }
    $dados = [];
    if (in_array($metodo, ['POST','PUT','PATCH','DELETE'], true) && !str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data')) {
        $corpo = file_get_contents('php://input');
        exigir(strlen($corpo) <= 100000, 'Solicitação muito grande.', 413);
        if ($corpo !== '') {
            try {
                $dados = json_decode($corpo, true, 64, JSON_THROW_ON_ERROR);
            } catch (JsonException) {
                throw new ErroAplicacao('Envie dados JSON válidos.', 400);
            }
            exigir(is_array($dados) && str_starts_with(ltrim($corpo), '{'), 'Envie um objeto JSON válido.', 400);
        }
    }
    $identificador = null;
    if (preg_match('#^(produtos|pedidos)/(\d+)(/status)?$#', $caminho, $partes)) {
        $identificador = inteiro($partes[2]);
        $caminho = $partes[1] . '/id' . ($partes[3] ?? '');
    }
    $resultado = match ($metodo . ' ' . $caminho) {
        'GET sessao' => ['usuario' => usuarioAtual(), 'csrf' => $_SESSION['csrf']],
        'POST cadastro' => registrarUsuario($dados),
        'POST entrar' => registrarEntrada($dados),
        'POST sair' => (function (): array {
            $_SESSION = ['csrf' => bin2hex(random_bytes(32)), 'ultima_atividade' => time()];
            session_regenerate_id(true);
            return ['usuario' => null, 'csrf' => $_SESSION['csrf']];
        })(),
        'GET perfil' => ['usuario' => autenticar()],
        'PATCH perfil' => atualizarPerfil($dados),
        'GET carrinho' => obterCarrinho(),
        'PUT carrinho' => atualizarCarrinho($dados),
        'POST pedidos' => finalizarPedido($dados),
        'GET pedidos' => obterPedidos(),
        'GET pedidos/id' => ['pedido' => obterPedido($identificador, autenticar())],
        'PATCH pedidos/id/status' => atualizarStatusPedido($identificador, $dados),
        'POST avaliacoes' => registrarAvaliacao($dados),
        'GET painel' => obterPainel(),
        'GET estoque/movimentacoes' => obterMovimentacoes(),
        'POST produtos' => salvarProduto($dados, null),
        'PATCH produtos/id' => salvarProduto($dados, $identificador),
        'POST imagens' => salvarImagem(),
        'GET notificacoes' => obterNotificacoes(),
        'PATCH notificacoes' => lerNotificacoes(),
        default => throw new ErroAplicacao('Recurso não encontrado.', 404)
    };
    responder($resultado, $metodo === 'POST' && in_array($caminho, ['cadastro','pedidos','produtos','avaliacoes','imagens'], true) ? 201 : 200);
} catch (ErroAplicacao $erro) {
    $respostaErro = ['mensagem' => $erro->getMessage()];
    if (in_array($erro->codigoHttp, [401,403], true) && isset($_SESSION['csrf'])) {
        $respostaErro['csrf'] = $_SESSION['csrf'];
    }
    responder($respostaErro, $erro->codigoHttp);
} catch (PDOException $erro) {
    error_log('RuralShop: erro de banco ' . $erro->getCode());
    if ($erro->getCode() === '23000') {
        responder(['mensagem' => 'Este registro já existe ou possui um vínculo inválido. Confira os dados.'], 409);
    }
    responder(['mensagem' => 'Não foi possível acessar os dados agora. Tente novamente em instantes.'], 503);
} catch (Throwable $erro) {
    error_log('RuralShop: ' . $erro::class . ': ' . $erro->getMessage());
    responder(['mensagem' => 'Não foi possível concluir a solicitação. Tente novamente.'], 500);
}
