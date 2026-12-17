<?php
declare(strict_types=1);

function conexaoSegura(): bool
{
    if (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        return true;
    }
    $proxiesConfiaveis = array_filter(array_map('trim', explode(',', ambiente('PROXIES_CONFIAVEIS'))));
    return in_array($_SERVER['REMOTE_ADDR'] ?? '', $proxiesConfiaveis, true) && ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}

function iniciarSessao(): void
{
    $segura = conexaoSegura();
    if (ambiente('AMBIENTE', 'desenvolvimento') === 'producao' && !$segura && parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) !== '/api/saude') {
        throw new ErroAplicacao('O acesso em produção exige uma conexão HTTPS.', 400);
    }
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', '7200');
    session_name('ruralshop_sessao');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $segura, 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
    if (isset($_SESSION['ultima_atividade']) && time() - $_SESSION['ultima_atividade'] > 7200) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    $_SESSION['ultima_atividade'] = time();
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}

function validarCsrf(): void
{
    exigir(isset($_SERVER['HTTP_X_CSRF_TOKEN']) && hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN']), 'Sua sessão expirou. Atualize a página e tente novamente.', 403);
    $origem = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origem !== '') {
        $origemEsperada = rtrim(ambiente('URL_APLICACAO'), '/');
        if ($origemEsperada !== '') {
            exigir($origem === $origemEsperada, 'Origem da solicitação inválida.', 403);
        }
    }
}

function usuarioAtual(): ?array
{
    if (empty($_SESSION['id_usuario'])) {
        return null;
    }
    $usuario = consultar('SELECT id_usuario,nome,email,tipo_usuario,propriedade,telefone,cpf_cnpj,cep,cidade,estado,endereco FROM usuarios WHERE id_usuario = ?', [$_SESSION['id_usuario']])->fetch();
    return $usuario ?: null;
}

function autenticar(?string $tipoUsuario = null): array
{
    $usuario = usuarioAtual();
    exigir($usuario !== null, 'Entre na sua conta para continuar.', 401);
    exigir($tipoUsuario === null || $usuario['tipo_usuario'] === $tipoUsuario, 'Seu perfil não permite esta operação.', 403);
    return $usuario;
}

function registrarEntrada(array $dados): array
{
    $email = mb_strtolower(texto($dados, 'email', 5, 100));
    $senha = texto($dados, 'senha', 1, 72);
    $identificador = hash('sha256', $email . '|' . ($_SERVER['REMOTE_ADDR'] ?? 'local'));
    consultar('INSERT IGNORE INTO tentativas_acesso (identificador,tentativas,inicio_janela) VALUES (?,0,NOW())', [$identificador]);
    consultar('UPDATE tentativas_acesso SET tentativas=0,inicio_janela=NOW() WHERE identificador=? AND inicio_janela < DATE_SUB(NOW(), INTERVAL 15 MINUTE)', [$identificador]);
    $tentativa = consultar('UPDATE tentativas_acesso SET tentativas=tentativas+1 WHERE identificador=? AND tentativas<5', [$identificador]);
    exigir($tentativa->rowCount() === 1, 'Muitas tentativas de acesso. Aguarde 15 minutos.', 429);
    $usuario = consultar('SELECT id_usuario,senha FROM usuarios WHERE email=?', [$email])->fetch();
    $senhaArmazenada = $usuario['senha'] ?? '$2y$10$aqKFcB7CZ0rKWgd.1AJbIeqo/5KeYgWfjNSu.BPudtPGckZXa73Vq';
    $senhaCorreta = password_verify($senha, $senhaArmazenada);
    exigir($usuario !== false && $senhaCorreta, 'E-mail ou senha incorretos.', 401);
    consultar('DELETE FROM tentativas_acesso WHERE identificador=?', [$identificador]);
    if (password_needs_rehash($usuario['senha'], PASSWORD_DEFAULT)) {
        consultar('UPDATE usuarios SET senha=? WHERE id_usuario=?', [password_hash($senha, PASSWORD_DEFAULT), $usuario['id_usuario']]);
    }
    session_regenerate_id(true);
    $_SESSION['id_usuario'] = (int) $usuario['id_usuario'];
    return ['usuario' => usuarioAtual(), 'csrf' => $_SESSION['csrf']];
}

function registrarUsuario(array $dados): array
{
    $usuario = validarUsuario($dados, true);
    exigir(!consultar('SELECT id_usuario FROM usuarios WHERE email=? OR cpf_cnpj=?', [$usuario['email'], $usuario['cpf_cnpj']])->fetch(), 'Já existe um cadastro com este e-mail ou CPF/CNPJ.', 409);
    consultar('INSERT INTO usuarios (nome,email,senha,tipo_usuario,propriedade,cpf_cnpj,telefone,cep,cidade,estado,endereco) VALUES (:nome,:email,:senha,:tipo_usuario,:propriedade,:cpf_cnpj,:telefone,:cep,:cidade,:estado,:endereco)', $usuario);
    session_regenerate_id(true);
    $_SESSION['id_usuario'] = (int) banco()->lastInsertId();
    return ['usuario' => usuarioAtual(), 'csrf' => $_SESSION['csrf']];
}

function atualizarPerfil(array $dados): array
{
    $atual = autenticar();
    $usuario = validarUsuario($dados, false);
    $novaSenha = isset($dados['nova_senha']) && $dados['nova_senha'] !== '' ? validarSenha($dados, 'nova_senha') : null;
    $senhaAtual = $novaSenha !== null ? texto($dados, 'senha_atual', 1, 72) : null;
    emTransacao(function () use ($atual, $usuario, $novaSenha, $senhaAtual): void {
        $registro = consultar('SELECT senha FROM usuarios WHERE id_usuario=? FOR UPDATE', [$atual['id_usuario']])->fetch();
        if ($novaSenha !== null) {
            exigir(password_verify($senhaAtual, $registro['senha']), 'A senha atual está incorreta. Confira e tente novamente.');
        }
        exigir(!consultar('SELECT id_usuario FROM usuarios WHERE (email=? OR cpf_cnpj=?) AND id_usuario<>?', [$usuario['email'], $usuario['cpf_cnpj'], $atual['id_usuario']])->fetch(), 'Já existe um cadastro com este e-mail ou CPF/CNPJ.', 409);
        $usuario['id_usuario'] = $atual['id_usuario'];
        consultar('UPDATE usuarios SET nome=:nome,email=:email,propriedade=:propriedade,cpf_cnpj=:cpf_cnpj,telefone=:telefone,cep=:cep,cidade=:cidade,estado=:estado,endereco=:endereco WHERE id_usuario=:id_usuario', $usuario);
        if ($novaSenha !== null) {
            consultar('UPDATE usuarios SET senha=? WHERE id_usuario=?', [password_hash($novaSenha, PASSWORD_DEFAULT), $atual['id_usuario']]);
        }
    });
    if ($novaSenha !== null) {
        session_regenerate_id(true);
    }
    return ['usuario' => usuarioAtual()];
}
