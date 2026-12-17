# Validação do RuralShop

Validação realizada em 25 de novembro de 2026 com PHP 8.3.37 e MySQL 8.4 reais. Os cenários usam contas e produtos próprios para teste, removidos após a execução. A demonstração original foi preservada.

## Servidor e regras de negócio

Os 14 cenários de `testes/integracao.mjs` passaram, incluindo catálogo público sem dados pessoais ou criação de sessão, proteção CSRF, cadastro e autenticação, bloqueio por perfil e propriedade do registro, preço calculado no servidor, checkout idempotente e transacional, disputa simultânea pela última unidade, cancelamento com reposição única, pedidos com múltiplos produtores, notificações, avaliação após entrega e alteração transacional da senha.

Os arquivos PHP passaram na verificação de sintaxe. A preparação do banco, a checagem de integridade em `scripts/verificar.php` e as duas configurações Docker Compose foram validadas.

## Interface

Revisão no navegador em larguras de 390, 755 e 1280 pixels. Foram conferidos página inicial, catálogo, busca, autenticação dos dois perfis, inclusão e remoção de item no carrinho, formulário de entrega e pagamento, histórico, painel e edição de produto. A edição foi salva com sucesso pelo formulário. Não houve imagens ausentes nem rolagem horizontal na página de checkout em 390 pixels.

As fontes e ilustrações são arquivos locais. A aplicação não depende de serviços de fontes ou imagens externos.

## Instalador portátil Windows

Testado em diretório isolado dentro da pasta de trabalho, com os ZIPs oficiais previamente armazenados em cache e verificados por SHA256. PHP 8.3.37, PDO MySQL, mbstring e fileinfo foram confirmados. O MySQL portátil utilizado foi o 8.4.13.1. O pacote MySQL teve seu MD5 comparado com o publicado pela Oracle; o executável mysqld apresentou assinatura Oracle válida. O instalador Visual C++ incluído apresentou assinatura Microsoft válida.

Os arquivos CMD de instalação, início, backup e parada foram executados. Foram confirmados início repetido sem duplicar processos, resposta de `/api/saude`, reinício dos serviços e reinstalação preservando 4 usuários, 8 produtos e 3 pedidos demonstrativos. O teste utilizou a porta 8090 para evitar conflito com o servidor Docker; o padrão entregue é 8080. Um conflito de porta também foi detectado e recusado sem encerrar o programa que a ocupava.

O backup gerou um ZIP real. Seu dump foi importado em um banco réplica temporário, conferindo novamente 4 usuários, 8 produtos e 3 pedidos. A estrutura de uploads foi copiada para um diretório de restauração separado. O banco réplica foi removido após a conferência, preservando a instalação original.

O executor precisou de execução fora do isolamento de rede para permitir acesso entre os processos de teste. Não foram criados atalhos na área de trabalho ou no menu Iniciar durante a validação. A instalação do Visual C++ com UAC não foi executada porque o computador já tinha uma versão superior à incluída; o instalador compara as versões das duas DLLs com a do pacote e verifica sua assinatura antes de uma instalação necessária.

A configuração Caddy passou em validação real dentro do contêiner, sem acesso à rede. Isso não representa emissão de certificado ou publicação em um domínio.

## Limites da validação

A configuração de produção com domínio público, emissão de certificado e operação contínua depende do ambiente de hospedagem. Não houve publicação nem teste de disponibilidade de longo prazo. A meta de 99,5% permanece um requisito operacional.

Esta versão registra a forma de pagamento e não processa cobranças, conforme a especificação. O instalador portátil atende ao computador local. Para múltiplos usuários pela internet, utilize a configuração de servidor documentada no README.
