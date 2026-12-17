# RuralShop

Marketplace de produtos agrícolas que conecta compradores a pequenos produtores. Implementação em PHP 8.3, MySQL 8.4, HTML, CSS e JavaScript, conforme o documento fornecido.

## Instalação no Windows com dois cliques

1. Extraia todo o pacote ZIP para uma pasta.
2. Abra **Instalar RuralShop.cmd**. O pacote completo inclui os arquivos oficiais do PHP, MySQL e Visual C++ em `pacotes`; aguarde sua extração. Se o Windows solicitar o Visual C++ Runtime, confirme a instalação da Microsoft.
3. O instalador prepara o banco e abre o site em **http://127.0.0.1:8080**. Nas próximas vezes, use **Iniciar RuralShop.cmd** ou o atalho RuralShop.
4. Para encerrar os processos, abra **Parar RuralShop.cmd**. Para uma cópia de segurança, use **Fazer backup RuralShop.cmd**.

O tutorial visual está em [instalador/Tutorial.html](instalador/Tutorial.html). A instalação portátil usa `%LOCALAPPDATA%\RuralShop`, preserva os dados entre execuções e não exige Docker. Requer Windows x64, PowerShell 5.1 ou superior e pelo menos 3 GB livres. A pasta `pacotes` permite instalar sem novos downloads; se algum pacote estiver ausente, o instalador tenta obtê-lo da fonte oficial pela internet. O banco escuta somente em `127.0.0.1:33077`. A aplicação local é destinada a uso individual e demonstração; a configuração de produção usa HTTPS.

Contas de demonstração criadas somente no ambiente de desenvolvimento:

| Perfil | E-mail | Senha |
|---|---|---|
| Comprador | comprar@ruralshop.local | RuralShop@2026 |
| Produtor | produtor@ruralshop.local | RuralShop@2026 |

O instalador fixa as versões em `instalador/pacotes.json`, verifica SHA256 antes de extrair e reutiliza os runtimes nas próximas execuções. O SHA256 do PHP foi publicado nos [metadados oficiais](https://downloads.php.net/~windows/releases/releases.json). O portal MySQL publica MD5 e assinatura GPG; o SHA256 fixado no pacote foi calculado a partir do ZIP oficial depois de conferir seu MD5 com a [página oficial](https://dev.mysql.com/downloads/mysql/8.4.html?os=3). Downloads usam HTTPS, com URL alternativa para os arquivos oficiais de versões anteriores. O Visual C++ tem sua assinatura Microsoft validada antes da execução.

Para testes isolados ou portas alternativas, o instalador aceita parâmetros:

```powershell
.\instalador\instalar.ps1 -DiretorioDestino 'D:\RuralShop-teste' -PortaAplicacao 8090 -PortaBanco 33078 -SemAtalhos -SemAbrirNavegador
.\instalador\gerenciar.ps1 -DiretorioDestino 'D:\RuralShop-teste' -Acao parar
```

## Restaurar um backup da instalação portátil

Extraia o ZIP de backup em uma pasta separada. A importação substitui os registros do banco de destino. Crie um backup atual antes de continuar e ajuste `$pastaBackup` no exemplo abaixo. Execute os comandos no PowerShell com o mesmo usuário que instalou o RuralShop:

```powershell
$pastaInstalacao = Join-Path $env:LOCALAPPDATA 'RuralShop'
$pastaBackup = 'C:\MeuBackup\RuralShop-extraido'
. (Join-Path $pastaInstalacao 'aplicacao\instalador\comum.ps1')
$configuracao = Obter-ConfiguracaoInstalada $pastaInstalacao
Parar-Aplicacao $configuracao $pastaInstalacao
Iniciar-Banco $configuracao $pastaInstalacao
$clienteMysql = Join-Path $configuracao.diretorioMysql 'bin\mysql.exe'
$arquivoCliente = Join-Path $pastaInstalacao 'configuracao\cliente.ini'
$importacao = Start-Process -FilePath $clienteMysql -ArgumentList "--defaults-extra-file=`"$arquivoCliente`" ruralshop" -RedirectStandardInput (Join-Path $pastaBackup 'banco.sql') -WindowStyle Hidden -Wait -PassThru
if ($importacao.ExitCode -ne 0) { throw 'A importacao falhou. Verifique o backup antes de continuar.' }
Copy-Item -LiteralPath (Join-Path $pastaBackup 'uploads') -Destination (Join-Path $configuracao.diretorioAplicacao 'public') -Recurse -Force
Iniciar-Aplicacao $configuracao $pastaInstalacao
```

Os arquivos de configuração administrativa não fazem parte do ZIP gerado pelo backup. Preserve-os de forma privada para manter acesso à instalação original. Em uma instalação nova, use suas novas credenciais administrativas para importar os dados da aplicação.

## Executar com Docker

Requer Docker Engine com contêineres Linux e Docker Compose v2. A configuração não instala o Docker no computador.

No PowerShell, dentro desta pasta:

```powershell
.\infra\configurar-ambiente.ps1
docker compose config --quiet
docker compose build
docker compose up -d banco
docker compose run --rm aplicacao php scripts/preparar-banco.php --demonstracao
docker compose up -d
```

Abra **http://localhost:8080**. O script de ambiente gera duas senhas criptograficamente aleatórias, sem mostrá-las na tela. O Compose recusa senhas ausentes. Em Linux, copie `.env.exemplo` para `.env` e preencha `BANCO_SENHA` e `SENHA_RAIZ_BANCO` com senhas distintas antes de iniciar.

`scripts/preparar-banco.php` é uma operação CLI separada, idempotente. Sem `--demonstracao`, cria somente a estrutura e as categorias. Não há criação de tabelas ou migrações em cada requisição. Execute a preparação explicitamente ao instalar ou atualizar o esquema. O carregamento demonstrativo é bloqueado em produção.

```powershell
docker compose ps
docker compose logs --tail 100 aplicacao
docker compose logs --tail 100 banco
Invoke-RestMethod http://localhost:8080/api/saude
docker compose down
```

`docker compose down` preserva os volumes. A opção `-v` elimina os volumes e os dados; utilize-a somente quando desejar descartar a instalação.

## Produção com HTTPS

Use um servidor Linux com Docker, DNS apontando para ele e portas 80 e 443 liberadas. A configuração de produção é independente: use **somente** `-f compose.producao.yaml`, sem mesclar com o arquivo de desenvolvimento.

Gere o `.env`, preencha `DOMINIO` com o hostname sem protocolo ou caminho e `EMAIL_CERTIFICADO` com o contato operacional. Mantenha senhas distintas e proteja o arquivo. A URL da aplicação será `https://DOMINIO`. Não carregue contas demonstrativas.

```powershell
docker compose -f compose.producao.yaml config --quiet
docker compose -f compose.producao.yaml build
docker compose -f compose.producao.yaml up -d banco
docker compose -f compose.producao.yaml run --rm aplicacao php scripts/preparar-banco.php
docker compose -f compose.producao.yaml up -d
```

O Caddy emite e renova os certificados, redireciona HTTP para HTTPS e admite TLS 1.2 e 1.3. Somente ele publica portas. Apache e MySQL permanecem nas redes Docker. A aplicação aceita `X-Forwarded-Proto` apenas do `IP_PROXY` configurado. Caddy sobrescreve os cabeçalhos de protocolo e host; não publique a porta do Apache ou conecte contêineres não confiáveis à rede do proxy. Se a sub-rede `172.30.0.0/24` conflitar com a infraestrutura existente, altere `SUBREDE_PROXY`, `IP_PROXY` e `IP_APLICACAO` de forma consistente.

As sessões PHP são locais ao contêiner; recriá-lo encerra as sessões e exige novo login. Para múltiplas réplicas, configure armazenamento compartilhado de sessões e de uploads, banco gerenciado ou replicado e balanceamento. Este pacote usa uma instância de aplicação e uma de banco, sem alegar alta disponibilidade já atingida.

## Backup e restauração com Docker

Faça backups do banco, de `public/uploads` e do `.env` em local restrito. O `.env` contém segredos; não o publique ou envie para repositórios. Execute o procedimento em uma janela sem alterações para manter banco e imagens coerentes. Em produção, acrescente `-f compose.producao.yaml` a todos os comandos.

```powershell
New-Item -ItemType Directory -Path backups -Force
docker compose exec -T banco sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysqldump --single-transaction --no-tablespaces -u"$MYSQL_USER" "$MYSQL_DATABASE" > /tmp/ruralshop.sql'
docker compose cp banco:/tmp/ruralshop.sql backups/ruralshop.sql
docker compose exec -T banco rm /tmp/ruralshop.sql
docker compose exec -T aplicacao tar -czf /tmp/ruralshop-imagens.tar.gz -C /var/www/html/public/uploads .
docker compose cp aplicacao:/tmp/ruralshop-imagens.tar.gz backups/ruralshop-imagens.tar.gz
docker compose exec -T aplicacao rm /tmp/ruralshop-imagens.tar.gz
```

Para restaurar, prepare uma instalação com o banco inicializado e pare o proxy durante a operação em produção. A restauração substitui registros existentes; confirme o destino e preserve um backup anterior.

```powershell
docker compose cp backups/ruralshop.sql banco:/tmp/restauracao.sql
docker compose exec -T banco sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u"$MYSQL_USER" "$MYSQL_DATABASE" < /tmp/restauracao.sql'
docker compose exec -T banco rm /tmp/restauracao.sql
docker compose cp backups/ruralshop-imagens.tar.gz aplicacao:/tmp/restauracao-imagens.tar.gz
docker compose exec -T aplicacao tar -xzf /tmp/restauracao-imagens.tar.gz -C /var/www/html/public/uploads
docker compose exec -T aplicacao chown -R www-data:www-data /var/www/html/public/uploads
docker compose exec -T aplicacao rm /tmp/restauracao-imagens.tar.gz
```

Teste restaurações regularmente em uma instalação separada. Alterar senhas no `.env` não altera automaticamente usuários em um volume MySQL já existente; faça a rotação no banco e na configuração de forma coordenada.

## Regras implementadas

O catálogo é público. Carrinho e compras exigem comprador autenticado. O produtor gerencia somente seus produtos e os itens de pedido associados a ele. O checkout usa preços do servidor, revalida o estoque e registra as alterações em transação. Compras com vários produtores mantêm o acompanhamento por item. Cancelamentos antes do envio devolvem o estoque uma única vez.

O frete estimado desta versão é fixo em **R$ 12,00 por pedido**. Pix, cartão e boleto são opções registradas no pedido, sem gateway ou cobrança. Nenhum dado de cartão é solicitado. Avaliações de uma a cinco estrelas exigem compra entregue. Notificações são internas ao painel; envio por e-mail não está configurado.

Consulte [docs/REQUISITOS.md](docs/REQUISITOS.md) para a matriz funcional, decisões e limites operacionais.

## Segurança e operação

Senhas usam hash; consultas são preparadas; operações protegidas validam sessão, perfil, propriedade dos registros e token CSRF. Dados pessoais ficam restritos ao proprietário e aos dados de entrega necessários para o atendimento do pedido. Uploads têm validação de tipo/tamanho e não executam scripts. O diretório público contém somente os arquivos destinados à web.

A meta de disponibilidade é **99,5%**, a ser medida por monitoramento externo de `/api/saude`, alertas, testes de carga e restauração. Healthchecks e reinicialização automática ajudam na operação, mas uma única máquina é um ponto de falha. Configure retenção de backups fora do servidor, atualizações das imagens e política de acesso e retenção de dados antes de receber usuários reais.

Referências oficiais utilizadas na infraestrutura: [imagem PHP](https://hub.docker.com/_/php), [imagem MySQL](https://hub.docker.com/_/mysql), [ordem de inicialização Compose](https://docs.docker.com/compose/how-tos/startup-order/), [proxy Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) e [TLS Caddy](https://caddyserver.com/docs/caddyfile/directives/tls).
