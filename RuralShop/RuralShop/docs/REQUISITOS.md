# Matriz de requisitos RuralShop

Fonte: `Documento_RuralShop_corrigido.docx`, disponibilizado na pasta original. As decisões abaixo completam lacunas operacionais sem substituir PHP, MySQL, HTML, CSS ou JavaScript.

| Requisito | Implementação e critérios | Arquivos principais |
|---|---|---|
| RF1 Cadastrar usuário | Cadastro em três etapas; Produtor/Comprador; dados obrigatórios; e-mail/documento únicos; direcionamento por perfil; edição de perfil | `public/index.html`, `public/ativos/`, `aplicacao/seguranca.php`, `aplicacao/validacao.php`, `banco/estrutura.sql` |
| RF2 Login | Autenticação por e-mail/senha, sessão segura, permissões e encerramento de sessão | `aplicacao/seguranca.php`, `public/api.php` |
| RF3 Produtos | Produtor cadastra/edita produtos próprios; nome, categoria, estoque, preço e unidade; descrição, foto, colheita e orgânico | `aplicacao/`, `public/api.php`, `public/ativos/`, `banco/estrutura.sql` |
| RF4 Marketplace | Consulta pública; busca; categorias, estado e orgânicos; ordenação; detalhes, produtor e avaliações | `aplicacao/catalogo.php`, `public/ativos/`, `public/index.html` |
| RF5 Carrinho | Comprador autenticado; quantidade validada; incluir/alterar/remover e recalcular totais | `aplicacao/`, `public/api.php`, `public/ativos/`, `banco/estrutura.sql` |
| RF6 Finalizar compra | Entrega e pagamento obrigatórios; resumo; preços do servidor; transação; estoque; pedido Pendente; confirmação e notificações | `aplicacao/`, `public/api.php`, `public/ativos/`, `banco/estrutura.sql` |
| RF7 Pedidos produtor | Exibir somente itens dos próprios produtos; atualizar status permitido; notificar comprador | `aplicacao/`, `public/api.php`, `public/ativos/` |
| RF8 Histórico | Compras próprias, detalhes, filtros de data/status e acompanhamento | `aplicacao/`, `public/api.php`, `public/ativos/` |
| RF9 Avaliar | Avaliação vinculada ao item do pedido (comprador, produto e pedido derivados); entrega confirmada; nota 1–5; comentário opcional; avaliação da entrega | `aplicacao/`, `public/api.php`, `public/ativos/`, `banco/estrutura.sql` |
| RF10 Dashboard | Produtos ativos, pedidos recebidos e total vendido do produtor autenticado | `aplicacao/`, `public/api.php`, `public/ativos/` |
| RF11 Estoque | Lista própria com estoque disponível, quantidade vendida e ativo/esgotado; histórico de entradas e saídas (`MovimentacaoEstoque`) | `aplicacao/`, `public/api.php`, `public/ativos/`, `banco/estrutura.sql` |
| RF12 Notificações | Avisos persistidos para produtor após compra e comprador nas alterações de status; leitura no painel | `aplicacao/`, `public/api.php`, `public/ativos/`, `banco/estrutura.sql` |

| Não funcional | Tratamento | Limite operacional |
|---|---|---|
| RNF1 Segurança | Hash de senha, consultas preparadas, sessão, CSRF, permissões, validação, restrição de uploads, HTTPS TLS 1.2/1.3 no Caddy | A instalação portátil usa HTTP exclusivamente no computador local. HTTPS é obrigatório para produção. Conformidade de tratamento de dados exige também políticas e operação do responsável pelo sistema. |
| RNF2 Usabilidade | Interface em português, formulários, retorno de validação e layout responsivo | Homologação com usuários reais e matriz completa de navegadores permanecem necessárias. |
| RNF3 Disponibilidade | Healthchecks, reinicialização, volumes persistentes, rotação de logs e instruções de backup | Meta de 99,5% não foi certificada. Instância única, sem replicação ou failover. Exige monitoramento externo, capacidade dimensionada e testes de carga. |

## Decisões de negócio

O diagrama de classes UML, a regra para pedidos com vários produtores, as regras de entrada e saída de estoque e a fundamentação de Agricultura 4.0 estão em [MODELO.md](MODELO.md).

- O catálogo permanece público conforme RF4; o cadastro exigido em RF1 aplica-se às operações pessoais e compras.
- Os status dos itens permitem pedidos com vários produtores. Cada produtor pode avançar apenas seus itens; o comprador acompanha o conjunto e cada item.
- Cancelar antes do envio devolve estoque uma única vez. Pedidos enviados/entregues não são cancelados por essa ação.
- Estoque é inteiro por unidade de venda, conforme o dicionário de dados. Preços são armazenados com precisão decimal e o preço comprado é preservado no item.
- O carrinho (`Carrinho` com vários `ItemCarrinho`) não reserva estoque. O checkout verifica disponibilidade novamente em transação; falhas não geram compra parcial.
- O subtotal do carrinho é calculado no servidor, evitando redundância desatualizada. Nome e preço no item são preservados como retrato da compra; a chave de idempotência evita pedidos repetidos em reenvios.
- Frete estimado fixo de R$ 12,00 por pedido, sem transportadora integrada.
- Pix, cartão e boleto representam somente a forma escolhida. A versão não processa pagamentos nem solicita dados de cartão.
- Uma avaliação por comprador, produto e pedido; somente após entrega. Reputação deriva das avaliações recebidas nos produtos do produtor.
- CPF/CNPJ é validado pelos dígitos verificadores. Avaliações públicas exibem somente o primeiro nome do comprador; dados privados não são publicados no catálogo.
- Notificações são internas. E-mail é evolução opcional prevista no requisito.
- A propriedade do produtor é armazenada para atender os cards e protótipos, embora ausente como campo próprio no dicionário original.
- A edição de perfil foi incluída por constar no caso de uso e na descrição do cadastro, além dos 12 requisitos funcionais.
- Exportar PDF/CSV, gráficos por período, gateway, geolocalização e aplicativo móvel são evoluções futuras explicitadas no documento.

## Infraestrutura entregue

`Dockerfile` usa PHP 8.3 com Apache e PDO MySQL. `compose.yaml` fornece desenvolvimento local na porta 8080 e MySQL 8.4 sem porta pública. `compose.producao.yaml` é uma implantação autônoma com Caddy, HTTPS e rede do banco isolada. Banco e uploads usam volumes persistentes; o esquema é preparado por `scripts/preparar-banco.php`, sem executar migrações a cada requisição.

A alternativa portátil para Windows baixa runtimes oficiais, mantém arquivos e dados em `%LOCALAPPDATA%\RuralShop`, utiliza portas locais 8080/33077 e não configura serviço público. Ela atende à instalação de demonstração com poucos passos; a publicação com usuários reais deve usar a configuração de produção.

## Verificação

Os dois arquivos Compose foram aceitos por `docker compose config --quiet`. Além dessa validação declarativa, a aplicação foi executada com PHP e MySQL reais: os 14 cenários de integração passaram, o verificador de estrutura e a análise de sintaxe PHP passaram e os fluxos principais foram percorridos no navegador. Consulte [VALIDACAO.md](VALIDACAO.md) para as evidências e os limites observados.

A emissão de certificados em um domínio de produção, o objetivo de disponibilidade de 99,5% e a capacidade sob carga não foram homologados. Dependem da infraestrutura e da operação do ambiente publicado.
