<?php
declare(strict_types=1);

$caminho = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if (str_starts_with($caminho, '/api/') || $caminho === '/api') {
    require __DIR__ . '/api.php';
    return true;
}
$arquivo = realpath(__DIR__ . rawurldecode($caminho));
if ($arquivo !== false && str_starts_with($arquivo, __DIR__ . DIRECTORY_SEPARATOR) && is_file($arquivo) && !str_ends_with($arquivo, '.php')) {
    return false;
}
if ($caminho === '/' || !str_contains(basename($caminho), '.')) {
    readfile(__DIR__ . '/index.html');
    return true;
}
http_response_code(404);
return true;
