# Modelo de domínio e regras de negócio do RuralShop

Este documento atende às considerações gerais da Profa. Micheli Chichinelli sobre o trabalho. O diagrama de classes abaixo mostra **somente associações e multiplicidades**: chaves estrangeiras (`id_pedido`, `id_produto` etc.) aparecem apenas no banco (`banco/estrutura.sql`), nunca como atributos de classe.

## Diagrama de classes UML

```mermaid
classDiagram
    direction LR
    class Usuario {
        nome
        email
        tipoUsuario
        cpfCnpj
        propriedade
        endereco
    }
    class Categoria {
        nomeCategoria
    }
    class Produto {
        nomeProduto
        descricao
        preco
        unidade
        quantidadeEstoque
        organico
        ativo
        dataColheita
    }
    class Carrinho {
        dataHora
        subtotal()
        total()
    }
    class ItemCarrinho {
        quantidade
        subtotal()
    }
    class Pedido {
        status
        formaPagamento
        frete
        valorTotal
        enderecoEntrega
    }
    class ItemPedido {
        nomeProduto
        quantidade
        precoUnitario
        statusItem
        subtotal()
    }
    class Avaliacao {
        nota
        comentario
        avaliacaoEntrega
    }
    class MovimentacaoEstoque {
        tipo
        motivo
        quantidade
        saldoApos
        dataHora
    }
    class Notificacao {
        mensagem
        lida
    }

    Usuario "1" --> "0..1" Carrinho : possui (Comprador)
    Carrinho "1" *-- "0..*" ItemCarrinho : contém
    ItemCarrinho "0..*" --> "1" Produto : refere-se a
    Usuario "1" --> "0..*" Pedido : realiza (Comprador)
    Pedido "1" *-- "1..*" ItemPedido : é composto por
    ItemPedido "0..*" --> "1" Produto : registra a compra de
    ItemPedido "1" --> "0..1" Avaliacao : é avaliado por
    Usuario "1" --> "0..*" Produto : cadastra (Produtor)
    Categoria "1" --> "0..*" Produto : classifica
    Produto "1" --> "0..*" MovimentacaoEstoque : tem histórico de
    ItemPedido "0..1" --> "0..*" MovimentacaoEstoque : origina
    Usuario "1" --> "0..*" MovimentacaoEstoque : é responsável por
    Usuario "1" --> "0..*" Notificacao : recebe
    Pedido "0..1" --> "0..*" Notificacao : gera
```

## Decisões por consideração

| Consideração | Decisão no projeto |
|---|---|
| Revisar associações e evitar atributos de chave estrangeira no diagrama | O diagrama acima usa apenas associações e multiplicidades. As colunas de chave estrangeira existem somente no esquema físico. |
| Terá cadastro de categorias? | **Sim.** `Categoria` é uma entidade (tabela `categorias`) que classifica `Produto` (1 para 0..\*). Todo produto exige categoria e o catálogo filtra por ela. |
| Avaliação ligada ao item do pedido | `Avaliacao` agora se associa a `ItemPedido` (0..1 por item) e não possui mais `id_pedido`, `id_produto` ou `id_usuario`. Produto, pedido e comprador são obtidos pelo item. Isso garante uma avaliação por item comprado e entregue. |
| Pedidos com produtos de diferentes produtores | **É permitido.** Veja a regra abaixo. |
| Carrinho de compras | `Carrinho` (um por comprador) contém vários `ItemCarrinho`, cada um com produto e quantidade. Preço unitário e subtotal são calculados no servidor a partir do produto. O subtotal do carrinho é a soma dos subtotais dos itens. |
| Controle de estoque | `MovimentacaoEstoque` registra cada entrada e saída. Veja as regras abaixo. |

### Pedido com produtos de produtores diferentes

- O comprador faz **um único pedido** com itens de vários produtores. O pedido **não é dividido**. Cada `ItemPedido` tem `statusItem` próprio.
- **Frete:** valor fixo estimado de R$ 12,00 por pedido, sem transportadora e sem cálculo por produtor.
- **Disponibilidade:** o checkout revalida o estoque de todos os itens em uma única transação. Se um item faltar, **nenhum** item é vendido (sem compra parcial).
- **Acompanhamento:** cada produtor vê e atualiza somente os itens dos seus produtos (`Pendente`, `Em Preparo`, `Enviado`, `Entregue`, `Cancelado`). O status geral do pedido é derivado dos status dos itens.
- **Notificações:** cada produtor envolvido recebe aviso de novo pedido. O comprador é avisado a cada alteração de status.

### Controle de estoque

**Entrada de produtos**

- **Quem:** somente o `Produtor` dono do produto.
- **Como:** no cadastro do produto (motivo `Cadastro inicial`) ou ao editar o produto aumentando a quantidade (motivo `Reposição`).
- **Registro:** cada operação grava uma `MovimentacaoEstoque` do tipo `Entrada`, com a quantidade recebida e o saldo após a operação, e atualiza `quantidadeEstoque`.

**Saída de produtos**

- **Quando reduz:** no momento da **confirmação do pedido** (checkout), por item (motivo `Venda`). O carrinho **não reserva** estoque.
- **Verificação:** antes de finalizar, o sistema confere se `quantidade <= quantidadeEstoque` com bloqueio de linha. Se outra compra levou a última unidade, a venda é recusada.
- **Redução manual:** o produtor pode diminuir o estoque pela edição do produto (motivo `Ajuste`, tipo `Saída`).
- **Cancelamento:** cancelar um item antes do envio gera uma `Entrada` com motivo `Cancelamento`, **uma única vez** por item.
- **Devolução após entrega:** não há fluxo de devolução nesta versão. Itens `Enviado` ou `Entregue` não podem ser cancelados, e o retorno ao estoque nesse caso fica como evolução futura.

O saldo do histórico é verificado por `scripts/verificar.php` contra o estoque atual de cada produto. O produtor consulta o histórico em `GET /api.php?...estoque/movimentacoes`, restrito aos próprios produtos.

## Fundamentação: Agricultura 4.0

A Agricultura 4.0 (Agro 4.0) integra sensores, Internet das Coisas (IoT), automação e sistemas de informação capazes de coletar e processar dados em tempo real, apoiando decisões mais eficientes no campo. Esta plataforma é uma aplicação web (SGBD MySQL, PHP e HTML) que aproxima produtores e compradores. Ela não integra sensores e é um passo da transformação digital do setor, no elo de comercialização.

**Referência:**

MASSRUHÁ, S. M. F. S.; LEITE, M. A. de A.; LUCHIARI JUNIOR, A.; EVANGELISTA, S. R. M. A transformação digital no campo rumo à agricultura sustentável e inteligente. In: MASSRUHÁ, S. M. F. S.; LEITE, M. A. de A.; OLIVEIRA, S. R. de M.; MEIRA, C. A. A.; LUCHIARI JUNIOR, A.; BOLFE, E. L. (Ed.). **Agricultura digital: pesquisa, desenvolvimento e inovação nas cadeias produtivas.** Brasília, DF: Embrapa, 2020. cap. 1, p. 20-45. ISBN 978-65-86056-37-2. Disponível em: <http://www.alice.cnptia.embrapa.br/alice/handle/doc/1126214>.
