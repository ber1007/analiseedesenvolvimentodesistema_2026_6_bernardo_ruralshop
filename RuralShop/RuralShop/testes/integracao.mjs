import { strict as verificar } from 'node:assert';
import { randomInt as inteiroAleatorio, randomUUID as identificadorAleatorio } from 'node:crypto';

const enderecoBase = process.env.URL_TESTE || 'http://localhost:8080';
const endereco = new URL(enderecoBase);
verificar.ok(['localhost', '127.0.0.1', '[::1]'].includes(endereco.hostname), 'Os testes de integração devem utilizar um ambiente local isolado.');
const execucao = process.env.IDENTIFICADOR_TESTE || Date.now().toString(36);
verificar.match(execucao, /^[a-zA-Z0-9-]+$/);
console.log('Execução: ' + execucao);
const senhaTeste = 'RuralShop@2026';
let totalVerificacoes = 0;

class ClienteHttp {
    constructor() {
        this.cookies = new Map();
        this.csrf = '';
    }

    async solicitar(caminho, metodo = 'GET', dados, opcoes = {}) {
        const cabecalhos = { Accept: 'application/json' };
        if (this.cookies.size) cabecalhos.Cookie = [...this.cookies].map(([nome, valor]) => `${nome}=${valor}`).join('; ');
        if (dados !== undefined) cabecalhos['Content-Type'] = 'application/json';
        if (this.csrf && opcoes.incluirCsrf !== false) cabecalhos['X-CSRF-Token'] = this.csrf;
        const resposta = await fetch(`${enderecoBase}/api/${caminho}`, {
            method: metodo,
            headers: cabecalhos,
            body: dados === undefined ? undefined : JSON.stringify(dados),
            redirect: 'manual'
        });
        const cookiesRecebidos = resposta.headers.getSetCookie?.() || [];
        for (const cookie of cookiesRecebidos) {
            const [par] = cookie.split(';');
            const posicao = par.indexOf('=');
            this.cookies.set(par.slice(0, posicao), par.slice(posicao + 1));
        }
        const conteudo = await resposta.text();
        let resultado;
        try {
            resultado = JSON.parse(conteudo);
        } catch {
            throw new Error(`${metodo} /api/${caminho}: resposta inválida (${resposta.status}): ${conteudo.slice(0, 180)}`);
        }
        if (resultado.csrf) this.csrf = resultado.csrf;
        return { codigo: resposta.status, dados: resultado, cabecalhos: resposta.headers };
    }

    async iniciar() {
        const resposta = await this.solicitar('sessao');
        sucesso(resposta);
        verificar.ok(this.csrf, 'A sessão deve fornecer um token CSRF.');
        return this;
    }
}

function sucesso(resposta) {
    verificar.ok(resposta.codigo >= 200 && resposta.codigo < 300, `Esperava sucesso, recebeu ${resposta.codigo}: ${JSON.stringify(resposta.dados)}`);
    return resposta.dados;
}

function recusa(resposta, codigos = [400, 401, 403, 404, 409, 422]) {
    verificar.ok(codigos.includes(resposta.codigo), `Esperava rejeição (${codigos}), recebeu ${resposta.codigo}: ${JSON.stringify(resposta.dados)}`);
    verificar.equal(typeof resposta.dados.mensagem, 'string');
}

function gerarCpf() {
    const digitos = Array.from({ length: 9 }, () => inteiroAleatorio(0, 10));
    if (digitos.every((digito) => digito === digitos[0])) digitos[0] = (digitos[0] + 1) % 10;
    for (let posicao = 9; posicao < 11; posicao++) {
        const soma = digitos.reduce((acumulado, digito, indice) => acumulado + digito * (posicao + 1 - indice), 0);
        const resto = (soma * 10) % 11;
        digitos.push(resto === 10 ? 0 : resto);
    }
    return digitos.join('');
}

function dadosUsuario(tipo, numero) {
    return {
        nome: `Pessoa Teste ${numero}`,
        email: `teste.${execucao}.${numero}@ruralshop.local`,
        senha: senhaTeste,
        cpf_cnpj: gerarCpf(),
        telefone: '18999998888',
        cep: '16010000',
        cidade: 'Araçatuba',
        estado: 'SP',
        endereco: 'Estrada de Testes, 100',
        propriedade: tipo === 'Produtor' ? `Sítio Teste ${numero}` : '',
        tipo_usuario: tipo
    };
}

function dadosProduto(categoria, nome, estoque, preco) {
    return {
        nome_produto: `${nome} ${execucao}`,
        descricao: 'Produto criado pela verificação de integração local.',
        id_categoria: Number(categoria.id_categoria),
        preco,
        quantidade_estoque: estoque,
        unidade: 'kg',
        organico: true,
        ativo: true,
        foto: '/imagens/tomate.svg',
        data_colheita: null
    };
}

function dadosEntrega(chave = identificadorAleatorio()) {
    return {
        destinatario: 'Pessoa Teste Compradora',
        cep: '16010000',
        cidade: 'Araçatuba',
        estado: 'SP',
        endereco: 'Rua da Verificação',
        numero: '100',
        complemento: 'Casa',
        forma_pagamento: 'Pix',
        chave_idempotencia: chave
    };
}

async function verificarCaso(nome, rotina) {
    await rotina();
    totalVerificacoes++;
    console.log(`OK ${nome}`);
}

const visitante = await new ClienteHttp().iniciar();
const comprador = await new ClienteHttp().iniciar();
const outroComprador = await new ClienteHttp().iniciar();
const produtor = await new ClienteHttp().iniciar();
const outroProdutor = await new ClienteHttp().iniciar();
const cadastroComprador = dadosUsuario('Comprador', 1);
const cadastroOutroComprador = dadosUsuario('Comprador', 2);
const cadastroProdutor = dadosUsuario('Produtor', 3);
const cadastroOutroProdutor = dadosUsuario('Produtor', 4);
let categoria;
let produto;
let outroProduto;
let pedido;

await verificarCaso('catálogo público sem exposição de dados pessoais', async () => {
    const respostaCatalogo = await visitante.solicitar('catalogo');
    verificar.equal(respostaCatalogo.cabecalhos.has('set-cookie'), false);
    const catalogo = sucesso(respostaCatalogo);
    verificar.ok(Array.isArray(catalogo.produtos));
    verificar.ok(catalogo.categorias.length > 0, 'Prepare as categorias do banco antes do teste.');
    categoria = catalogo.categorias[0];
    for (const produtorPublico of catalogo.produtores) {
        for (const campoPrivado of ['senha', 'cpf_cnpj', 'telefone', 'email', 'endereco', 'cep']) verificar.equal(produtorPublico[campoPrivado], undefined);
    }
});

await verificarCaso('sessão protege mutações com CSRF e exige autenticação', async () => {
    recusa(await visitante.solicitar('carrinho'), [401]);
    recusa(await visitante.solicitar('cadastro', 'POST', cadastroComprador, { incluirCsrf: false }), [403, 419]);
});

await verificarCaso('cadastro valida documento e impede duplicidade', async () => {
    recusa(await visitante.solicitar('cadastro', 'POST', { ...cadastroComprador, cpf_cnpj: '11111111111' }), [422]);
    for (const [cliente, dados] of [[comprador, cadastroComprador], [outroComprador, cadastroOutroComprador], [produtor, cadastroProdutor], [outroProdutor, cadastroOutroProdutor]]) {
        const cadastro = sucesso(await cliente.solicitar('cadastro', 'POST', dados));
        verificar.equal(cadastro.usuario.tipo_usuario, dados.tipo_usuario);
        await cliente.iniciar();
    }
    recusa(await visitante.solicitar('cadastro', 'POST', { ...cadastroComprador, cpf_cnpj: gerarCpf() }), [409, 422]);
    recusa(await visitante.solicitar('cadastro', 'POST', { ...cadastroComprador, email: `duplicado.${execucao}@ruralshop.local` }), [409, 422]);
});

await verificarCaso('login rejeita credenciais inválidas e autentica com sessão renovada', async () => {
    recusa(await visitante.solicitar('entrar', 'POST', { email: "' OR 1=1 --", senha: senhaTeste }), [401, 422]);
    const clienteLogin = await new ClienteHttp().iniciar();
    const entrada = sucesso(await clienteLogin.solicitar('entrar', 'POST', { email: cadastroComprador.email, senha: senhaTeste }));
    verificar.equal(entrada.usuario.email, cadastroComprador.email);
    await clienteLogin.iniciar();
    sucesso(await clienteLogin.solicitar('sair', 'POST', {}));
    recusa(await clienteLogin.solicitar('carrinho'), [401]);
});

await verificarCaso('perfis e propriedade restringem cadastro e edição de produtos', async () => {
    const dadosPrimeiro = dadosProduto(categoria, 'Tomate de teste', 4, 17.25);
    const dadosSegundo = dadosProduto(categoria, 'Milho de teste', 2, 8);
    recusa(await comprador.solicitar('produtos', 'POST', dadosPrimeiro), [403]);
    produto = sucesso(await produtor.solicitar('produtos', 'POST', dadosPrimeiro)).produto;
    outroProduto = sucesso(await outroProdutor.solicitar('produtos', 'POST', dadosSegundo)).produto;
    recusa(await outroProdutor.solicitar(`produtos/${produto.id_produto}`, 'PATCH', dadosPrimeiro), [403, 404]);
    recusa(await produtor.solicitar('carrinho', 'PUT', { id_produto: produto.id_produto, quantidade: 1 }), [403]);
});

await verificarCaso('carrinho valida estoque e calcula valores no servidor', async () => {
    recusa(await comprador.solicitar('carrinho', 'PUT', { id_produto: produto.id_produto, quantidade: 5 }), [409, 422]);
    recusa(await comprador.solicitar('carrinho', 'PUT', { id_produto: produto.id_produto, quantidade: -1 }), [422]);
    sucesso(await comprador.solicitar('carrinho', 'PUT', { id_produto: produto.id_produto, quantidade: 2 }));
    sucesso(await comprador.solicitar('carrinho', 'PUT', { id_produto: outroProduto.id_produto, quantidade: 1 }));
    const carrinho = sucesso(await comprador.solicitar('carrinho'));
    verificar.equal(Number(carrinho.subtotal), 42.5);
    verificar.equal(Number(carrinho.total), 54.5);
});

const entrega = dadosEntrega();
await verificarCaso('checkout é atômico, ignora total adulterado e mantém idempotência', async () => {
    pedido = sucesso(await comprador.solicitar('pedidos', 'POST', { ...entrega, valor_total: 0, frete: 0 })).pedido;
    verificar.equal(pedido.status, 'Pendente');
    verificar.equal(Number(pedido.valor_total), 54.5);
    const repeticao = sucesso(await comprador.solicitar('pedidos', 'POST', entrega)).pedido;
    verificar.equal(repeticao.id_pedido, pedido.id_pedido);
    verificar.equal(sucesso(await visitante.solicitar(`produtos/${produto.id_produto}`)).produto.quantidade_estoque, 2);
    verificar.equal(sucesso(await visitante.solicitar(`produtos/${outroProduto.id_produto}`)).produto.quantidade_estoque, 1);
    verificar.equal(sucesso(await comprador.solicitar('carrinho')).itens.length, 0);
});

await verificarCaso('histórico isola compradores e avaliações exigem entrega', async () => {
    const historico = sucesso(await comprador.solicitar('pedidos')).pedidos;
    verificar.ok(historico.some((registro) => registro.id_pedido === pedido.id_pedido));
    const historicoOutro = sucesso(await outroComprador.solicitar('pedidos')).pedidos;
    verificar.ok(!historicoOutro.some((registro) => registro.id_pedido === pedido.id_pedido));
    recusa(await comprador.solicitar('avaliacoes', 'POST', { id_produto: produto.id_produto, id_pedido: pedido.id_pedido, nota: 5, comentario: '', avaliacao_entrega: 'No prazo' }), [403, 409, 422]);
    recusa(await comprador.solicitar(`pedidos/${pedido.id_pedido}/status`, 'PATCH', { status: 'Entregue' }), [403]);
});

await verificarCaso('venda e alteração de andamento geram notificações', async () => {
    const avisosProdutor = sucesso(await produtor.solicitar('notificacoes')).notificacoes;
    verificar.ok(avisosProdutor.length > 0);
    sucesso(await produtor.solicitar(`pedidos/${pedido.id_pedido}/status`, 'PATCH', { status: 'Em Preparo' }));
    const avisosComprador = sucesso(await comprador.solicitar('notificacoes')).notificacoes;
    verificar.ok(avisosComprador.length > 0);
    sucesso(await comprador.solicitar('notificacoes', 'PATCH', {}));
});

await verificarCaso('produtores controlam apenas seus itens e cancelamento repõe uma única vez', async () => {
    sucesso(await produtor.solicitar(`pedidos/${pedido.id_pedido}/status`, 'PATCH', { status: 'Enviado' }));
    sucesso(await outroProdutor.solicitar(`pedidos/${pedido.id_pedido}/status`, 'PATCH', { status: 'Cancelado' }));
    verificar.equal(sucesso(await visitante.solicitar(`produtos/${outroProduto.id_produto}`)).produto.quantidade_estoque, 2);
    await outroProdutor.solicitar(`pedidos/${pedido.id_pedido}/status`, 'PATCH', { status: 'Cancelado' });
    verificar.equal(sucesso(await visitante.solicitar(`produtos/${outroProduto.id_produto}`)).produto.quantidade_estoque, 2);
    const historico = sucesso(await comprador.solicitar('pedidos')).pedidos;
    const pedidoAtual = historico.find((registro) => registro.id_pedido === pedido.id_pedido);
    verificar.equal(pedidoAtual.itens.find((item) => item.id_produto === produto.id_produto).status_item, 'Enviado');
    verificar.equal(pedidoAtual.itens.find((item) => item.id_produto === outroProduto.id_produto).status_item, 'Cancelado');
    recusa(await produtor.solicitar(`pedidos/${pedido.id_pedido}/status`, 'PATCH', { status: 'Cancelado' }), [409, 422]);
    sucesso(await produtor.solicitar(`pedidos/${pedido.id_pedido}/status`, 'PATCH', { status: 'Entregue' }));
});

await verificarCaso('avaliação é limitada a compra entregue e não pode ser duplicada', async () => {
    const avaliacao = { id_produto: produto.id_produto, id_pedido: pedido.id_pedido, nota: 5, comentario: 'Produto fresco e entrega pontual.', avaliacao_entrega: 'No prazo' };
    recusa(await outroComprador.solicitar('avaliacoes', 'POST', avaliacao), [403, 404, 422]);
    recusa(await comprador.solicitar('avaliacoes', 'POST', { ...avaliacao, nota: 6 }), [422]);
    sucesso(await comprador.solicitar('avaliacoes', 'POST', avaliacao));
    recusa(await comprador.solicitar('avaliacoes', 'POST', avaliacao), [409, 422]);
    recusa(await comprador.solicitar('avaliacoes', 'POST', { ...avaliacao, id_produto: outroProduto.id_produto }), [403, 409, 422]);
    const detalhe = sucesso(await visitante.solicitar(`produtos/${produto.id_produto}`));
    verificar.equal(Number(detalhe.produto.nota_media), 5);
    verificar.ok(detalhe.avaliacoes.some((registro) => registro.comentario === avaliacao.comentario));
});

await verificarCaso('movimentações registram entrada, saída e reposição de estoque', async () => {
    const movimentacoes = sucesso(await produtor.solicitar('estoque/movimentacoes')).movimentacoes;
    const doProduto = movimentacoes.filter((registro) => registro.id_produto === produto.id_produto);
    verificar.ok(doProduto.some((registro) => registro.tipo === 'Entrada' && registro.motivo === 'Cadastro inicial'));
    verificar.ok(doProduto.some((registro) => registro.tipo === 'Saída' && registro.motivo === 'Venda'));
    const doOutro = sucesso(await outroProdutor.solicitar('estoque/movimentacoes')).movimentacoes.filter((registro) => registro.id_produto === outroProduto.id_produto);
    verificar.ok(doOutro.some((registro) => registro.tipo === 'Entrada' && registro.motivo === 'Cancelamento'));
    recusa(await comprador.solicitar('estoque/movimentacoes'), [403]);
    recusa(await visitante.solicitar('estoque/movimentacoes'), [401]);
});

await verificarCaso('concorrência permite apenas uma compra da última unidade', async () => {
    const ultimaUnidade = sucesso(await produtor.solicitar('produtos', 'POST', dadosProduto(categoria, 'Última unidade', 1, 9.5))).produto;
    for (const cliente of [comprador, outroComprador]) sucesso(await cliente.solicitar('carrinho', 'PUT', { id_produto: ultimaUnidade.id_produto, quantidade: 1 }));
    const respostas = await Promise.all([comprador, outroComprador].map((cliente) => cliente.solicitar('pedidos', 'POST', dadosEntrega())));
    verificar.equal(respostas.filter((resposta) => resposta.codigo >= 200 && resposta.codigo < 300).length, 1);
    verificar.equal(respostas.filter((resposta) => [409, 422].includes(resposta.codigo)).length, 1);
    verificar.equal(sucesso(await visitante.solicitar(`produtos/${ultimaUnidade.id_produto}`)).produto.quantidade_estoque, 0);
    const clienteSemEstoque = [comprador, outroComprador][respostas.findIndex((resposta) => resposta.codigo >= 400)];
    verificar.equal(sucesso(await clienteSemEstoque.solicitar('carrinho')).itens.length, 1);
    sucesso(await clienteSemEstoque.solicitar('carrinho', 'PUT', { id_produto: produto.id_produto, quantidade: 1 }));
    recusa(await clienteSemEstoque.solicitar('pedidos', 'POST', dadosEntrega()), [409, 422]);
    verificar.equal(sucesso(await visitante.solicitar(`produtos/${produto.id_produto}`)).produto.quantidade_estoque, 2);
    verificar.equal(sucesso(await clienteSemEstoque.solicitar('carrinho')).itens.length, 2);
});

await verificarCaso('painel exclui vendas canceladas e mantém indicadores próprios', async () => {
    const painelOutro = sucesso(await outroProdutor.solicitar('painel'));
    verificar.equal(Number(painelOutro.indicadores.total_vendido), 0);
    verificar.ok(painelOutro.produtos.every((registro) => registro.id_produtor === outroProduto.id_produtor));
    const painel = sucesso(await produtor.solicitar('painel'));
    verificar.equal(Number(painel.indicadores.total_vendido), 44);
    verificar.ok(painel.produtos.every((registro) => registro.id_produtor === produto.id_produtor));
});

await verificarCaso('alteração de senha confirma a senha atual e preserva perfil em caso de falha', async () => {
    const novaSenha = 'RuralShopNova@2026';
    recusa(await comprador.solicitar('perfil', 'PATCH', { ...cadastroComprador, nome: 'Alteração indevida', senha_atual: 'SenhaIncorreta1', nova_senha: novaSenha }), [422]);
    verificar.equal(sucesso(await comprador.solicitar('perfil')).usuario.nome, cadastroComprador.nome);
    sucesso(await comprador.solicitar('perfil', 'PATCH', { ...cadastroComprador, nome: 'Pessoa Teste Atualizada', senha_atual: senhaTeste, nova_senha: novaSenha }));
    verificar.equal(sucesso(await comprador.solicitar('perfil')).usuario.nome, 'Pessoa Teste Atualizada');
    const clienteSenha = await new ClienteHttp().iniciar();
    recusa(await clienteSenha.solicitar('entrar', 'POST', { email: cadastroComprador.email, senha: senhaTeste }), [401]);
    sucesso(await clienteSenha.solicitar('entrar', 'POST', { email: cadastroComprador.email, senha: novaSenha }));
});

console.log(`${totalVerificacoes} cenários de integração passaram em ${enderecoBase}.`);
