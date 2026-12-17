const icones = {
  folha: '<path d="M20 3C10 2 3 6 4 13c1 7 12 8 15-2 1-3 1-6 1-8Z"/><path d="M3 21 15 9M8 15v-5m1 4h5"/>',
  sacola: '<path d="M5 7h14l1 14H4L5 7Z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>',
  lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  local: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  fechar: '<path d="m6 6 12 12M6 18 18 6"/>',
  estrela: '<path d="m12 3 2.8 5.7 6.3.9-4.5 4.4 1 6.2-5.6-3-5.6 3 1-6.2L3 9.6l6.2-.9L12 3Z"/>',
  grade: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  pedido: '<path d="m12 3 9 5-9 5-9-5 9-5ZM3 8v9l9 5 9-5V8M12 13v9M7.5 5.5l9 5"/>',
  sino: '<path d="M5 16h14l-2-3V8A5 5 0 0 0 7 8v5l-2 3ZM10 20h4"/>',
  sair: '<path d="M9 3H4v18h5M9 12h12m-4-4 4 4-4 4"/>',
  grafico: '<path d="M4 3v18h17M8 16v-5m5 5V6m5 10V9"/>',
  verificar: '<path d="m5 12 4 4L19 6"/>',
  caminhao: '<path d="M2 5h13v11H2V5ZM15 9h4l3 4v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  escudo: '<path d="M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6l-9-4Z"/><path d="m8 12 3 3 5-6"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M4.2 19.8l1.5-1.5M18.3 5.7l1.5-1.5"/>',
  broto: '<path d="M12 22V11M12 15C4 16 1 9 2 5c8 0 12 4 10 10ZM12 10C12 3 16 1 22 2c1 7-4 10-10 8Z"/>',
  editar: '<path d="m15 4 5 5M3 21l6-1L21 8a3.5 3.5 0 0 0-5-5L4 15l-1 6Z"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  filtros: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  coracao: '<path d="M20 5c-3-3-7-1-8 2-1-3-5-5-8-2-5 5 8 15 8 15S25 10 20 5Z"/>',
  graos: '<path d="M12 21V4M12 17c-6 1-8-3-8-5 6-1 8 2 8 5Zm0-6C6 12 4 8 4 6c6-1 8 2 8 5Zm0 3c6 1 8-3 8-5-6-1-8 2-8 5Zm0-6c4 0 6-3 6-5-4 0-6 2-6 5Z"/>',
  frutas: '<path d="M12 7c-8-6-14 7-6 14 2 2 4-1 6-1s4 3 6 1c8-7 2-20-6-14ZM12 7c-1-5 1-5 4-6"/>',
  alerta: '<path d="m12 3 10 18H2L12 3ZM12 9v5m0 3v1"/>',
  pagamento: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20M6 15h4"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  cadeado: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
};

const estado = {
  usuario: null, csrf: '', produtos: [], categorias: [], produtores: [], carrinho: {itens: [], subtotal: 0, frete: 0, total: 0},
  erroConexao: false, pagina: 1, filtros: {busca: '', categoria: '', estado: '', organico: false, ordem: 'relevancia', produtor: ''},
  cadastro: {}, etapaCadastro: 1, retorno: '', detalhesAbertos: new Set(), chavePedido: '', pedidoConfirmado: null,
  filtrosPedidos: {status: '', data_inicio: '', data_fim: ''}, notaSelecionada: 5, rotaAtual: '', numeroRenderizacao: 0
};
const aplicacao = document.querySelector('#aplicacao');
const camadaModal = document.querySelector('#camada-modal');
const formatoMoeda = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
const formatoData = new Intl.DateTimeFormat('pt-BR', {day: '2-digit', month: 'short', year: 'numeric'});
const situacoes = ['Pendente', 'Em Preparo', 'Enviado', 'Entregue', 'Cancelado'];

function escapar(valor = '') {
  return String(valor ?? '').replace(/[&<>"']/g, caractere => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[caractere]));
}
function icone(nome, classe = '') {
  return `<svg class="${classe}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icones[nome] || icones.folha}</svg>`;
}
function moeda(valor) { return formatoMoeda.format(Number(valor) || 0); }
function dataFormatada(valor) {
  const data = new Date(String(valor).replace(' ', 'T'));
  return Number.isNaN(data.getTime()) ? '' : formatoData.format(data);
}
function iniciais(nome = '') { return nome.trim().split(/\s+/).slice(0, 2).map(parte => parte[0]).join('').toUpperCase(); }
function imagemProduto(produto) {
  const caminho = String(produto.foto || '/imagens/milho.svg');
  return /^\/(imagens|uploads)\/[a-zA-Z0-9_./-]+$/.test(caminho) ? escapar(caminho) : '/imagens/milho.svg';
}
function selecionar(valor, esperado) { return String(valor) === String(esperado) ? ' selected' : ''; }
function marcar(valor) { return valor ? ' checked' : ''; }
function perfilProdutor() { return estado.usuario?.tipo_usuario === 'Produtor'; }
function rota() { return location.hash.slice(1).split('?')[0] || '/'; }
function navegar(destino) {
  if (location.hash === `#${destino}`) renderizar();
  else location.hash = destino;
}
function tituloPagina(titulo, descricao = '', acao = '') {
  return `<div class="titulo-pagina${acao ? ' linha entre' : ''}"><div><h1>${titulo}</h1>${descricao ? `<p>${descricao}</p>` : ''}</div>${acao}</div>`;
}
function vazio(titulo, mensagem, acao = '', simbolo = 'broto') {
  return `<div class="vazio">${icone(simbolo)}<h2>${titulo}</h2><p>${mensagem}</p>${acao}</div>`;
}
function migalhas(titulo, anterior = '') {
  return `<div class="migalhas"><a href="#/">Início</a>${icone('chevron')}${anterior ? `<a href="#/produtos">Produtos</a>${icone('chevron')}` : ''}<span>${escapar(titulo)}</span></div>`;
}
function nota(produto) {
  return `<span class="nota">${icone('estrela')}${Number(produto.nota_media) > 0 ? Number(produto.nota_media).toFixed(1).replace('.', ',') : 'Novo'}${Number(produto.total_avaliacoes) > 0 ? ` <span>(${produto.total_avaliacoes})</span>` : ''}</span>`;
}
function etiquetaStatus(status) {
  const classe = {'Pendente': 'etiqueta-amarela', 'Em Preparo': 'etiqueta-azul', 'Enviado': 'etiqueta-azul', 'Entregue': '', 'Cancelado': 'etiqueta-vermelha'}[status] || 'etiqueta-cinza';
  return `<span class="etiqueta ${classe}">${escapar(status)}</span>`;
}
function contatoTelefone(telefone, nome) {
  const numero = String(telefone || '').replace(/\D/g, '');
  return numero ? `<p><strong>${escapar(nome)}:</strong> <a class="link-texto" href="tel:+${numero.length <= 11 ? '55' : ''}${numero}">${escapar(telefone)}</a></p>` : '';
}
function avisar(mensagem, erro = false) {
  const aviso = document.createElement('div');
  aviso.className = `aviso-flutuante${erro ? ' erro' : ''}`;
  aviso.innerHTML = `${icone(erro ? 'alerta' : 'verificar')}<span>${escapar(mensagem)}</span>`;
  document.querySelector('#avisos').append(aviso);
  setTimeout(() => aviso.remove(), erro ? 7500 : 4500);
}
async function requisicao(caminho, metodo = 'GET', dados) {
  const cabecalhos = {'Accept': 'application/json'};
  if (metodo !== 'GET') cabecalhos['X-CSRF-Token'] = estado.csrf;
  const envioArquivo = dados instanceof FormData;
  if (dados !== undefined && !envioArquivo) cabecalhos['Content-Type'] = 'application/json';
  let resposta;
  try {
    resposta = await fetch(`/api/${caminho}`, {method: metodo, credentials: 'same-origin', headers: cabecalhos, body: dados === undefined ? undefined : envioArquivo ? dados : JSON.stringify(dados)});
  } catch {
    throw new Error('Não foi possível conectar ao RuralShop. Confira se o sistema está iniciado.');
  }
  let resultado;
  try { resultado = await resposta.json(); } catch { throw new Error('O servidor não respondeu como esperado. Tente novamente em instantes.'); }
  if (resultado.csrf) estado.csrf = resultado.csrf;
  if (!resposta.ok) {
    if (resposta.status === 401) {
      estado.usuario = null;
      estado.carrinho = {itens: [], subtotal: 0, frete: 0, total: 0};
    }
    throw new Error(resultado.mensagem || 'Não foi possível concluir a solicitação.');
  }
  return resultado;
}
async function carregarCatalogo() {
  const catalogo = await requisicao('catalogo');
  estado.produtos = catalogo.produtos;
  estado.categorias = catalogo.categorias;
  estado.produtores = catalogo.produtores;
  estado.erroConexao = false;
}
async function atualizarSessao() {
  const sessao = await requisicao('sessao');
  estado.usuario = sessao.usuario;
  estado.csrf = sessao.csrf;
  if (estado.usuario?.tipo_usuario === 'Comprador') estado.carrinho = await requisicao('carrinho');
}
function cabecalho() {
  const pagina = rota();
  const quantidade = estado.carrinho.itens.reduce((total, item) => total + Number(item.quantidade), 0);
  return `<div class="faixa-topo"><div class="recipiente linha entre"><span class="linha">${icone('broto')}Da terra de quem cultiva para a mesa de quem valoriza.</span><span class="linha">${icone('local')}Feito para o campo. <strong>De todo o Brasil.</strong></span></div></div>
  <header class="cabecalho"><div class="recipiente barra-navegacao"><a class="marca" href="#/" aria-label="RuralShop, início"><img src="/imagens/marca.svg" alt="" width="39" height="39"><span>Rural<span>Shop</span></span></a>
  <nav class="navegacao" aria-label="Principal">${[['/', 'Início'], ['/produtos', 'Produtos'], ['/produtores', 'Produtores'], ['/sobre', 'Sobre']].map(([caminho, nome]) => `<a href="#${caminho}" class="${pagina === caminho || (caminho === '/produtos' && pagina.startsWith('/produto/')) ? 'ativo' : ''}">${nome}</a>`).join('')}</nav>
  <div class="acoes-cabecalho">${!perfilProdutor() ? `<a href="#/carrinho" class="icone-botao botao-carrinho" aria-label="Carrinho, ${quantidade} ${quantidade === 1 ? 'item' : 'itens'}">${icone('sacola')}${quantidade ? `<span class="contador">${quantidade > 99 ? '99+' : quantidade}</span>` : ''}</a><span class="separador"></span>` : ''}${estado.usuario ? `<a href="#/${perfilProdutor() ? 'painel' : 'pedidos'}" class="conta"><span class="avatar">${escapar(iniciais(estado.usuario.nome))}</span><span class="nome-conta">${escapar(estado.usuario.nome.split(' ')[0])}</span></a>` : `<a href="#/entrar" class="botao botao-pequeno">${icone('usuario')}Entrar</a>`}<button class="menu-movel" data-acao="menu" aria-label="Abrir navegação" aria-expanded="false">${icone('menu')}</button></div></div></header>`;
}
function rodape() {
  return `<footer class="rodape"><div class="recipiente"><div class="rodape-grade"><div><a class="marca" href="#/"><img src="/imagens/marca.svg" alt="" width="30" height="30"><span>Rural<span>Shop</span></span></a><p>Conectando quem cultiva com quem valoriza.<br>Mais perto do campo, mais perto de você.</p></div><nav class="rodape-links" aria-label="Rodapé"><a href="#/produtos">Produtos</a><a href="#/produtores">Produtores</a><a href="#/sobre">Sobre nós</a></nav><div class="rodape-selo">${icone('broto')}Pequenos produtores.<br>Grandes conexões.</div></div><div class="rodape-fim"><span>© ${new Date().getFullYear()} RuralShop. Cultivando um futuro mais próximo.</span><a href="#/privacidade">Privacidade e proteção de dados</a></div></div></footer>`;
}
function cartaoProduto(produto) {
  const fundo = {'Frutas': '#fbf1e0', 'Verduras': '#edf5e7', 'Tubérculos': '#faf2e7', 'Grãos e cereais': '#f3f4df', 'Insumos': '#ecf3ed'}[produto.categoria] || '#edf4e6';
  return `<article class="cartao-produto"><a href="#/produto/${produto.id_produto}" class="produto-imagem" style="background:${fundo}" tabindex="-1" aria-hidden="true">${produto.organico ? `<span class="etiqueta">${icone('folha')}Orgânico</span>` : ''}<img src="${imagemProduto(produto)}" alt="${escapar(produto.nome_produto)}" loading="lazy" width="300" height="200"><span class="categoria-etiqueta">${escapar(produto.categoria)}</span></a><div class="produto-dados"><h3><a href="#/produto/${produto.id_produto}">${escapar(produto.nome_produto)}</a></h3><p class="produto-produtor">${escapar(produto.propriedade || produto.produtor)}</p><div class="linha entre"><span class="produto-local">${icone('local')}${escapar(produto.cidade)} · ${escapar(produto.estado)}</span>${nota(produto)}</div><div class="produto-base"><span class="preco">${moeda(produto.preco)} <span class="unidade">/ ${escapar(produto.unidade)}</span></span>${produto.quantidade_estoque > 0 ? `<button class="adicionar-rapido" data-acao="adicionar" data-id="${produto.id_produto}" aria-label="Adicionar ${escapar(produto.nome_produto)} ao carrinho">${icone('sacola')}</button>` : '<span class="etiqueta etiqueta-cinza">Esgotado</span>'}</div></div></article>`;
}
function avisoConexao() {
  return estado.erroConexao ? '<div class="aviso-infra">O servidor está indisponível. Inicie o RuralShop pelo atalho da instalação e recarregue a página.</div>' : '';
}
function categoriaIcone(nome) { return /grãos/i.test(nome) ? 'graos' : /frutas/i.test(nome) ? 'frutas' : /insumos/i.test(nome) ? 'broto' : 'folha'; }
function inicio() {
  const produtos = estado.produtos.filter(produto => !estado.filtros.categoria || String(produto.id_categoria) === estado.filtros.categoria).slice(0, 4);
  return `<section class="inicio-hero"><div class="recipiente"><div class="hero-grade"><div class="hero-texto"><span class="selo-colheita">${icone('sol')}BOAS ESCOLHAS COMEÇAM NA ORIGEM</span><h1>Do campo até você,<br>com <em>tecnologia.</em></h1><p>Alimentos frescos, histórias de verdade. Compre direto de pequenos produtores e leve o melhor da terra para a sua mesa.</p><div class="hero-acoes"><a href="#/produtos" class="botao">${icone('sacola')}Explorar produtos</a><a href="#/cadastro?tipo=Produtor" class="botao botao-contorno">Sou produtor</a></div><div class="prova-origem"><div class="avatares"><span>JS</span><span>MA</span><span>AC</span></div><span>Gente que planta. Gente que se conecta.</span></div></div><div class="hero-arte"><div class="hero-circulo"></div><img class="hero-ilustracao" src="/imagens/hero.svg" width="530" height="370" alt="Colheita de milho, cenouras, tomates e folhas frescas"><div class="hero-flutuante origem">${icone('local')}<div><strong>Direto de quem cultiva</strong><small>Origem que você conhece</small></div></div><div class="hero-flutuante fresco">${icone('folha')}<div><strong>Mais frescor na sua mesa</strong><small>O melhor de cada colheita</small></div></div></div></div><div class="faixa-beneficios">${[['broto', 'Direto do produtor'], ['folha', 'Frescor e qualidade'], ['coracao', 'Valorize a produção local'], ['escudo', 'Origem transparente']].map(([simbolo, texto]) => `<div class="beneficio">${icone(simbolo)}${texto}</div>`).join('')}</div></div></section>
  <section class="secao recipiente">${avisoConexao()}<div class="titulo-secao"><div><p class="sobretitulo">ESCOLHIDOS PARA A SUA MESA</p><h2>Uma boa colheita por aqui</h2><p>Descubra o que nossos produtores têm de melhor.</p></div><a class="link-texto" href="#/produtos">Ver todos os produtos</a></div><div class="categorias-inicio"><button class="pildora ${!estado.filtros.categoria ? 'ativo' : ''}" data-acao="categoria-inicio" data-id="">${icone('grade')}Todos os produtos</button>${estado.categorias.map(categoria => `<button class="pildora${estado.filtros.categoria === String(categoria.id_categoria) ? ' ativo' : ''}" data-acao="categoria-inicio" data-id="${categoria.id_categoria}">${icone(categoriaIcone(categoria.nome_categoria))}${escapar(categoria.nome_categoria)}</button>`).join('')}</div><div class="grade-produtos">${produtos.map(cartaoProduto).join('') || vazio('A próxima colheita está chegando', 'Os produtos cadastrados pelos produtores aparecerão aqui.', '', 'broto')}</div></section>
  <section class="recipiente"><div class="chamada-produtor"><div><p class="sobretitulo" style="color:#a5c58d">QUEM CULTIVA MERECE CRESCER</p><h2>Sua produção pode ir mais longe.</h2><p>Abra as portas da sua propriedade para novos compradores. Cadastre seus produtos e faça parte dessa conexão.</p></div><div class="chamada-acao">${icone('broto')}<a class="botao botao-claro" href="#/cadastro?tipo=Produtor">Quero vender no RuralShop</a></div></div></section>`;
}
function produtosFiltrados() {
  const filtros = estado.filtros;
  const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const produtos = estado.produtos.filter(produto => (!filtros.busca || normalizar(`${produto.nome_produto} ${produto.propriedade} ${produto.produtor}`).includes(normalizar(filtros.busca))) && (!filtros.categoria || String(produto.id_categoria) === filtros.categoria) && (!filtros.estado || produto.estado === filtros.estado) && (!filtros.organico || produto.organico) && (!filtros.produtor || String(produto.id_produtor) === filtros.produtor));
  if (filtros.ordem === 'preco') produtos.sort((primeiro, segundo) => primeiro.preco - segundo.preco);
  if (filtros.ordem === 'avaliacao') produtos.sort((primeiro, segundo) => segundo.nota_media - primeiro.nota_media);
  if (filtros.ordem === 'nome') produtos.sort((primeiro, segundo) => primeiro.nome_produto.localeCompare(segundo.nome_produto, 'pt-BR'));
  return produtos;
}
function listaCatalogo() {
  const produtos = produtosFiltrados();
  const totalPaginas = Math.max(1, Math.ceil(produtos.length / 9));
  estado.pagina = Math.min(estado.pagina, totalPaginas);
  return `<div class="contagem-resultados"><span><strong>${produtos.length} ${produtos.length === 1 ? 'produto encontrado' : 'produtos encontrados'}</strong></span><span>Da origem para a sua mesa</span></div><div class="grade-produtos">${produtos.slice((estado.pagina - 1) * 9, estado.pagina * 9).map(cartaoProduto).join('') || vazio('Nenhum produto por aqui', 'Experimente outra busca ou remova alguns filtros.', '<button class="botao botao-contorno" data-acao="limpar-filtros">Limpar filtros</button>', 'lupa')}</div>${totalPaginas > 1 ? `<nav class="paginacao" aria-label="Páginas do catálogo">${Array.from({length: totalPaginas}, (_, indice) => `<button data-acao="pagina" data-id="${indice + 1}" class="${estado.pagina === indice + 1 ? 'ativo' : ''}" aria-label="Página ${indice + 1}" ${estado.pagina === indice + 1 ? 'aria-current="page"' : ''}>${indice + 1}</button>`).join('')}</nav>` : ''}`;
}
function atualizarListaCatalogo() {
  const lista = document.querySelector('#lista-catalogo');
  if (lista) lista.innerHTML = listaCatalogo();
}
function catalogo() {
  const parametros = new URLSearchParams(location.hash.split('?')[1] || '');
  if (parametros.has('produtor')) estado.filtros.produtor = parametros.get('produtor');
  const produtor = estado.produtores.find(produtor => String(produtor.id_produtor) === estado.filtros.produtor);
  const estados = [...new Set(estado.produtos.map(produto => produto.estado))].sort();
  return `<div class="recipiente">${migalhas('Produtos')}${tituloPagina('Frescor que vem de perto', 'Encontre bons produtos e conheça quem está por trás de cada colheita.')}${avisoConexao()}${produtor ? `<div class="perfil-vendedor"><div class="linha"><span class="avatar">${escapar(iniciais(produtor.nome))}</span><div><h2>${escapar(produtor.propriedade || produtor.nome)}</h2><p>${escapar(produtor.nome)} · ${escapar(produtor.cidade)} / ${escapar(produtor.estado)}</p>${nota(produtor)}</div></div><button class="link-texto" data-acao="limpar-produtor">Ver todos os produtores</button></div>` : ''}<div class="catalogo-layout"><aside class="painel-filtros" id="filtros"><div class="cabecalho-filtros linha entre"><span>Filtros</span><button data-acao="limpar-filtros">Limpar</button></div><div class="filtro-grupo"><h3>Categorias</h3><label class="opcao-filtro"><input type="radio" name="categoria" value=""${marcar(!estado.filtros.categoria)}>Todas as categorias</label>${estado.categorias.map(categoria => `<label class="opcao-filtro"><input type="radio" name="categoria" value="${categoria.id_categoria}"${marcar(estado.filtros.categoria === String(categoria.id_categoria))}>${escapar(categoria.nome_categoria)}<span class="quantidade-filtro">${estado.produtos.filter(produto => String(produto.id_categoria) === String(categoria.id_categoria)).length}</span></label>`).join('')}</div><div class="filtro-grupo"><h3>Origem do produto</h3><label for="filtro-estado" class="texto-pequeno texto-suave">Estado</label><select class="selecao botao-largo" id="filtro-estado"><option value="">Todos os estados</option>${estados.map(sigla => `<option${selecionar(estado.filtros.estado, sigla)}>${escapar(sigla)}</option>`).join('')}</select></div><div class="filtro-grupo"><h3>Uma escolha mais natural</h3><label class="opcao-filtro"><input type="checkbox" id="filtro-organico"${marcar(estado.filtros.organico)}>Apenas orgânicos</label></div><div class="filtro-grupo"><p class="texto-pequeno texto-suave">${icone('broto')} Cada compra fortalece quem vive do campo.</p></div></aside><section aria-label="Catálogo de produtos"><div class="barra-catalogo"><label class="busca">${icone('lupa')}<input type="search" id="busca-produtos" aria-label="Buscar produtos" placeholder="O que você quer levar para casa?" value="${escapar(estado.filtros.busca)}"></label><button class="botao botao-contorno botao-filtros" data-acao="filtros" aria-controls="filtros" aria-expanded="false">${icone('filtros')}Filtros</button><select id="ordem-produtos" class="selecao" aria-label="Ordenar produtos"><option value="relevancia"${selecionar(estado.filtros.ordem, 'relevancia')}>Mais relevantes</option><option value="preco"${selecionar(estado.filtros.ordem, 'preco')}>Menor preço</option><option value="avaliacao"${selecionar(estado.filtros.ordem, 'avaliacao')}>Melhor avaliação</option><option value="nome"${selecionar(estado.filtros.ordem, 'nome')}>Nome do produto</option></select></div><div id="lista-catalogo">${listaCatalogo()}</div></section></div></div>`;
}
async function detalheProduto(identificador) {
  const {produto, avaliacoes} = await requisicao(`produtos/${identificador}`);
  return `<div class="recipiente">${migalhas(produto.nome_produto, 'Produtos')}<div class="produto-detalhe"><div class="produto-foto-grande">${produto.organico ? `<span class="etiqueta">${icone('folha')}Produto orgânico</span>` : ''}<img src="${imagemProduto(produto)}" alt="${escapar(produto.nome_produto)}" width="500" height="430"></div><div class="produto-informacao"><span class="sobretitulo">${escapar(produto.categoria)}</span><h1>${escapar(produto.nome_produto)}</h1>${nota(produto)}<p class="descricao-produto">${escapar(produto.descricao || 'Produzido com cuidado, direto de quem cultiva para a sua mesa.')}</p><div class="preco">${moeda(produto.preco)} <span class="unidade">por ${escapar(produto.unidade)}</span></div><div class="ficha-produto"><div><span>Disponibilidade</span>${produto.quantidade_estoque > 0 ? `${produto.quantidade_estoque} ${escapar(produto.unidade)} em estoque` : 'Produto esgotado'}</div><div><span>Origem</span>${escapar(produto.cidade)} / ${escapar(produto.estado)}</div><div><span>Categoria</span>${escapar(produto.categoria)}</div><div><span>Colheita</span>${produto.data_colheita ? dataFormatada(produto.data_colheita) : 'Consulte o produtor'}</div></div>${produto.quantidade_estoque > 0 ? `<div class="linha"><div class="quantidade"><button data-acao="quantidade-detalhe" data-valor="-1" aria-label="Diminuir quantidade">${icone('menos')}</button><input id="quantidade-produto" aria-label="Quantidade" type="number" min="1" max="${produto.quantidade_estoque}" value="1"><button data-acao="quantidade-detalhe" data-valor="1" aria-label="Aumentar quantidade">${icone('mais')}</button></div><button class="botao" data-acao="adicionar-detalhe" data-id="${produto.id_produto}">${icone('sacola')}Adicionar ao carrinho</button></div>` : '<div class="aviso-pagamento">Esta colheita esgotou. Confira outros produtos do produtor.</div>'}<div class="caixa-produtor"><span class="avatar">${escapar(iniciais(produto.produtor))}</span><div><strong>${escapar(produto.propriedade || produto.produtor)}</strong><p>Produzido por ${escapar(produto.produtor)}</p><a href="#/produtos?produtor=${produto.id_produtor}" class="link-texto">Conhecer a produção</a></div></div></div></div><section class="avaliacoes"><div class="titulo-secao"><h2>Quem comprou, conta</h2>${nota(produto)}</div>${avaliacoes.length ? avaliacoes.map(avaliacao => `<article class="avaliacao"><div class="avaliacao-cabecalho"><span class="linha"><span class="avatar">${escapar(iniciais(avaliacao.comprador))}</span><strong>${escapar(avaliacao.comprador)}</strong></span><span class="texto-suave texto-pequeno">${dataFormatada(avaliacao.data_hora)}</span></div><div class="linha" style="margin-top:10px"><span class="estrelas" aria-label="${avaliacao.nota} de 5 estrelas">${'★'.repeat(Number(avaliacao.nota))}${'☆'.repeat(5 - Number(avaliacao.nota))}</span><span class="etiqueta etiqueta-cinza">Entrega: ${escapar(avaliacao.avaliacao_entrega)}</span></div>${avaliacao.comentario ? `<p>${escapar(avaliacao.comentario)}</p>` : ''}</article>`).join('') : '<p class="texto-suave texto-pequeno">Este produto ainda não recebeu avaliações. As avaliações ficam disponíveis após a entrega de uma compra.</p>'}</section></div>`;
}
function campo(nome, titulo, tipo = 'text', valor = '', atributos = '', classe = '') {
  return `<div class="campo ${classe}"><label for="campo-${nome}">${titulo}</label><input id="campo-${nome}" name="${nome}" type="${tipo}" value="${escapar(valor)}" ${atributos}></div>`;
}
function campoEstado(valor = '') {
  return `<div class="campo"><label for="campo-estado">Estado</label><select class="selecao" id="campo-estado" name="estado" required><option value="">Selecione</option>${['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'].map(sigla => `<option${selecionar(valor, sigla)}>${sigla}</option>`).join('')}</select></div>`;
}
function etapas(nomes, atual) {
  return `<div class="etapas">${nomes.map((nome, indice) => `<div class="etapa${indice + 1 === atual ? ' ativa' : indice + 1 < atual ? ' concluida' : ''}"><span>${indice + 1 < atual ? '✓' : indice + 1}</span>${nome}</div>`).join('')}</div>`;
}
function entrar() {
  return `<section class="pagina-acesso"><div class="recipiente acesso-layout"><div class="acesso-apresentacao"><span class="sobretitulo">QUE BOM TER VOCÊ AQUI</span><h1>Uma conexão que<br>dá bons frutos.</h1><p>Entre para comprar direto do campo ou acompanhar a sua produção.</p><img src="/imagens/hero.svg" alt="Colheita de produtos frescos" width="400" height="220"></div><div class="cartao-acesso"><h2>Acesse sua conta</h2><p>Seu próximo encontro com o campo começa aqui.</p><form id="formulario-entrar" class="formulario"><div class="erro-formulario" role="alert" hidden></div>${campo('email', 'E-mail', 'email', '', 'required autocomplete="username" maxlength="100" placeholder="voce@exemplo.com"')}${campo('senha', 'Senha', 'password', '', 'required autocomplete="current-password" maxlength="72" placeholder="Sua senha"')}<button class="botao botao-largo" type="submit">Entrar na minha conta</button></form><div class="separacao">Ainda não faz parte? <a href="#/cadastro" class="link-texto">Crie sua conta</a></div></div></div></section>`;
}
function cadastro() {
  const parametros = new URLSearchParams(location.hash.split('?')[1] || '');
  if (!estado.cadastro.tipo_usuario) estado.cadastro.tipo_usuario = parametros.get('tipo') === 'Produtor' ? 'Produtor' : 'Comprador';
  const dados = estado.cadastro;
  let conteudo = '';
  if (estado.etapaCadastro === 1) conteudo = `${campo('email', 'Seu e-mail', 'email', dados.email, 'required autocomplete="username" maxlength="100" placeholder="voce@exemplo.com"')}${campo('senha', 'Crie uma senha', 'password', dados.senha, 'required minlength="8" maxlength="72" autocomplete="new-password" placeholder="Pelo menos 8 caracteres"')}${campo('confirmar_senha', 'Confirme a senha', 'password', dados.confirmar_senha, 'required minlength="8" maxlength="72" autocomplete="new-password" placeholder="Repita a sua senha"')}<p class="texto-pequeno texto-suave">Use letras maiúsculas, minúsculas e números para proteger sua conta.</p>`;
  if (estado.etapaCadastro === 2) conteudo = `<label>Como você quer fazer parte?</label><div class="opcoes-perfil"><label class="opcao-perfil"><input type="radio" name="tipo_usuario" value="Comprador"${marcar(dados.tipo_usuario === 'Comprador')}><span>Sou comprador<small>Quero comprar do campo</small></span></label><label class="opcao-perfil"><input type="radio" name="tipo_usuario" value="Produtor"${marcar(dados.tipo_usuario === 'Produtor')}><span>Sou produtor<small>Quero vender minha produção</small></span></label></div><div class="grade-campos">${campo('nome', 'Nome completo', 'text', dados.nome, 'required minlength="3" maxlength="100" autocomplete="name"', 'campo-inteiro')}${campo('cpf_cnpj', 'CPF ou CNPJ', 'text', dados.cpf_cnpj, 'required inputmode="numeric" maxlength="18" placeholder="Somente números"')}${campo('telefone', 'Telefone', 'tel', dados.telefone, 'required inputmode="tel" maxlength="20" autocomplete="tel" placeholder="(18) 99999-9999"')}${campo('propriedade', 'Nome da propriedade (para produtores)', 'text', dados.propriedade, 'maxlength="120" placeholder="Ex.: Sítio Boa Esperança"', 'campo-inteiro')}${campo('cep', 'CEP', 'text', dados.cep, 'required inputmode="numeric" pattern="[0-9]{5}-?[0-9]{3}" maxlength="9" autocomplete="postal-code" placeholder="00000-000"')}${campoEstado(dados.estado)}${campo('cidade', 'Cidade', 'text', dados.cidade, 'required minlength="2" maxlength="80" autocomplete="address-level2"', 'campo-inteiro')}${campo('endereco', 'Endereço completo', 'text', dados.endereco, 'required minlength="5" maxlength="255" autocomplete="street-address" placeholder="Rua, número, bairro ou endereço da propriedade"', 'campo-inteiro')}</div>`;
  if (estado.etapaCadastro === 3) conteudo = `<p class="texto-pequeno texto-suave">Confira suas informações antes de criar a conta.</p><div class="confirmacao-dados"><dl>${[['Perfil', dados.tipo_usuario === 'Produtor' ? 'Produtor rural' : 'Comprador'], ['Nome', dados.nome], ['E-mail', dados.email], ['CPF/CNPJ', dados.cpf_cnpj], ['Telefone', dados.telefone], ['Propriedade', dados.propriedade], ['CEP', dados.cep], ['Cidade / UF', `${dados.cidade} / ${dados.estado}`], ['Endereço', dados.endereco]].filter(([, valor]) => valor).map(([rotulo, valor]) => `<dt>${rotulo}</dt><dd>${escapar(valor)}</dd>`).join('')}</dl></div><label class="termo-cadastro"><input type="checkbox" name="ciente_privacidade" required>Li as <a class="link-texto" href="#/privacidade">informações de privacidade</a> e estou ciente do uso dos meus dados para cadastro, compras e entregas na plataforma.</label>`;
  return `<section class="pagina-acesso"><div class="recipiente cadastro-recipiente"><div class="cartao-acesso"><h2>Vamos cultivar essa conexão?</h2><p>Crie sua conta no RuralShop.</p>${etapas(['Acesso', 'Dados básicos', 'Confirmação'], estado.etapaCadastro)}<form id="formulario-cadastro" class="formulario"><div class="erro-formulario" role="alert" hidden></div>${conteudo}<div class="linha entre" style="margin-top:24px">${estado.etapaCadastro > 1 ? '<button class="botao botao-contorno" type="button" data-acao="cadastro-voltar">Voltar</button>' : '<a href="#/entrar" class="link-texto">Já tenho uma conta</a>'}<button class="botao" type="submit">${estado.etapaCadastro === 3 ? 'Criar minha conta' : 'Continuar'}</button></div></form></div></div></section>`;
}
function resumoCarrinho(finalizar = false) {
  const carrinho = estado.carrinho;
  return `<aside class="resumo"><h2>Resumo do pedido</h2>${finalizar ? `<div class="revisao-itens">${carrinho.itens.map(item => `<div class="revisao-item"><img src="${imagemProduto(item)}" alt="" width="35" height="35"><span>${item.quantidade} × ${escapar(item.nome_produto)}</span><strong>${moeda(item.subtotal)}</strong></div>`).join('')}</div>` : ''}<div class="linha-resumo"><span>Subtotal</span><strong>${moeda(carrinho.subtotal)}</strong></div><div class="linha-resumo"><span>Frete estimado</span><strong>${moeda(carrinho.frete)}</strong></div><span class="nota-frete">Tarifa de entrega de R$ 12,00 por pedido. A entrega será organizada com o produtor.</span><div class="linha-resumo total"><span>Total</span><strong>${moeda(carrinho.total)}</strong></div>${finalizar ? '<button class="botao botao-largo" type="submit" form="formulario-checkout">Confirmar pedido</button>' : '<a href="#/finalizar" class="botao botao-largo">Finalizar pedido</a>'}<a href="#/produtos" class="continuar-comprando">Continuar comprando</a><p class="texto-seguranca">${icone('cadeado')}Seus dados protegidos em cada etapa</p></aside>`;
}
async function carrinho() {
  estado.carrinho = await requisicao('carrinho');
  const itens = estado.carrinho.itens;
  return `<div class="recipiente">${migalhas('Meu carrinho')}${tituloPagina('Seu carrinho, boas escolhas', `${itens.length} ${itens.length === 1 ? 'produto selecionado' : 'produtos selecionados'} para levar o campo até você.`)}${itens.length ? `<div class="carrinho-layout"><div class="lista-carrinho">${itens.map(item => `<article class="item-carrinho"><img src="${imagemProduto(item)}" alt="${escapar(item.nome_produto)}" width="90" height="82"><div><h3><a href="#/produto/${item.id_produto}">${escapar(item.nome_produto)}</a></h3><p>${escapar(item.propriedade || item.produtor)}</p><span class="texto-pequeno texto-suave">${moeda(item.preco)} / ${escapar(item.unidade)}</span>${!item.ativo || item.quantidade > item.quantidade_estoque ? '<p class="verde">Estoque alterado. Ajuste a quantidade.</p>' : ''}</div><div class="quantidade"><button data-acao="carrinho-quantidade" data-id="${item.id_produto}" data-quantidade="${item.quantidade - 1}" aria-label="Diminuir ${escapar(item.nome_produto)}">${icone('menos')}</button><input type="number" aria-label="Quantidade de ${escapar(item.nome_produto)}" min="1" max="${item.quantidade_estoque}" value="${item.quantidade}" data-carrinho-id="${item.id_produto}"><button data-acao="carrinho-quantidade" data-id="${item.id_produto}" data-quantidade="${item.quantidade + 1}" aria-label="Aumentar ${escapar(item.nome_produto)}">${icone('mais')}</button></div><span class="preco">${moeda(item.subtotal)}</span><button class="remover" data-acao="carrinho-quantidade" data-id="${item.id_produto}" data-quantidade="0" aria-label="Remover ${escapar(item.nome_produto)}">${icone('fechar')}</button></article>`).join('')}</div>${resumoCarrinho()}</div>` : `<div style="padding-bottom:55px">${vazio('Seu carrinho está esperando uma boa colheita', 'Explore os produtos dos nossos produtores e escolha o que vai fazer parte da sua mesa.', '<a class="botao" href="#/produtos">Explorar produtos</a>', 'sacola')}</div>`}</div>`;
}
async function finalizar() {
  estado.carrinho = await requisicao('carrinho');
  if (!estado.carrinho.itens.length) return carrinho();
  if (!estado.chavePedido) estado.chavePedido = crypto.randomUUID();
  const usuario = estado.usuario;
  return `<div class="recipiente">${migalhas('Finalizar pedido')}${tituloPagina('Falta pouco para chegar à sua mesa', 'Confira a entrega e escolha como pretende pagar.')}<div class="checkout-layout"><form id="formulario-checkout" class="formulario">${etapas(['Carrinho', 'Entrega e pagamento', 'Confirmação'], 2)}<div class="erro-formulario" role="alert" hidden></div><section class="caixa-secao"><h2>${icone('local')}Onde vamos entregar?</h2><div class="grade-campos">${campo('destinatario', 'Nome do destinatário', 'text', usuario.nome, 'required minlength="3" maxlength="100" autocomplete="name"', 'campo-inteiro')}${campo('cep', 'CEP', 'text', usuario.cep, 'required pattern="[0-9]{5}-?[0-9]{3}" maxlength="9" inputmode="numeric" autocomplete="postal-code"')}${campoEstado(usuario.estado)}${campo('cidade', 'Cidade', 'text', usuario.cidade, 'required minlength="2" maxlength="80" autocomplete="address-level2"', 'campo-inteiro')}${campo('endereco', 'Endereço', 'text', usuario.endereco, 'required minlength="5" maxlength="255" autocomplete="street-address"', 'campo-inteiro')}${campo('numero', 'Número', 'text', '', 'required maxlength="20" placeholder="Número ou s/n"')}${campo('complemento', 'Complemento (opcional)', 'text', '', 'maxlength="100" placeholder="Casa, apartamento, referência"')}</div></section><section class="caixa-secao"><h2>${icone('pagamento')}Como você prefere pagar?</h2>${[['Pix', 'Uma opção simples para combinar com o produtor.'], ['Cartão de crédito', 'O pagamento será combinado após a confirmação.'], ['Boleto bancário', 'A disponibilidade será confirmada com o produtor.']].map(([forma, descricao], indice) => `<label class="opcao-pagamento"><input type="radio" name="forma_pagamento" value="${forma}"${indice === 0 ? ' checked' : ''} required><span>${forma}<small>${descricao}</small></span></label>`).join('')}<p class="aviso-pagamento">Sua preferência será registrada no pedido. Esta versão não realiza cobranças nem emite Pix ou boletos. Combine o pagamento e a entrega diretamente com o produtor.</p></section></form>${resumoCarrinho(true)}</div></div>`;
}
function confirmacao() {
  const pedido = estado.pedidoConfirmado;
  if (!pedido) return `<div class="recipiente">${vazio('Acompanhe suas compras', 'Todos os seus pedidos ficam disponíveis no histórico.', '<a href="#/pedidos" class="botao">Ver meus pedidos</a>')}</div>`;
  return `<div class="recipiente"><section class="caixa-confirmacao"><div class="selo-sucesso">${icone('verificar')}</div><span class="sobretitulo">UMA BOA CONEXÃO ACABOU DE ACONTECER</span><h1>Pedido recebido!</h1><p>O produtor já foi avisado e vai preparar seus produtos com cuidado.</p><div class="numero-pedido">Pedido <strong>#${String(pedido.id_pedido).padStart(5, '0')}</strong> · ${moeda(pedido.valor_total)}<br>${etiquetaStatus(pedido.status)}</div><p>Forma de pagamento: <strong>${escapar(pedido.forma_pagamento)}</strong><br>O pagamento será combinado diretamente com o produtor.</p><div class="linha quebrar" style="justify-content:center"><a href="#/pedidos" class="botao">Acompanhar pedido</a><a href="#/produtos" class="botao botao-contorno">Continuar comprando</a></div></section></div>`;
}
function menuConta() {
  const produtor = perfilProdutor();
  const caminhos = produtor ? [['painel', 'grade', 'Meu painel'], ['estoque', 'broto', 'Meus produtos'], ['vendas', 'pedido', 'Pedidos recebidos'], ['notificacoes', 'sino', 'Notificações'], ['perfil', 'usuario', 'Meu perfil']] : [['pedidos', 'pedido', 'Meus pedidos'], ['carrinho', 'sacola', 'Meu carrinho'], ['notificacoes', 'sino', 'Notificações'], ['perfil', 'usuario', 'Meu perfil']];
  return `<aside class="menu-conta"><div class="identidade-conta"><span class="avatar">${escapar(iniciais(estado.usuario.nome))}</span><strong>${escapar(estado.usuario.nome)}</strong><small>${produtor ? 'Produtor rural' : 'Comprador'}</small></div><nav aria-label="Minha conta">${caminhos.map(([caminho, simbolo, nome]) => `<a href="#/${caminho}" class="${rota() === `/${caminho}` ? 'ativo' : ''}">${icone(simbolo)}${nome}</a>`).join('')}<button data-acao="sair">${icone('sair')}Sair da conta</button></nav></aside>`;
}
function areaConta(conteudo) { return `<div class="recipiente area-conta">${menuConta()}<section class="conta-conteudo">${conteudo}</section></div>`; }
function tabelaEstoque(produtos, completa = true) {
  return `<div class="tabela-caixa"><div class="tabela-titulo"><h2>${completa ? 'Minha produção' : 'Seus produtos'}</h2>${completa ? '<button class="botao botao-pequeno" data-acao="novo-produto">Novo produto</button>' : '<a href="#/estoque" class="link-texto">Gerenciar produtos</a>'}</div>${produtos.length ? `<div class="tabela-rolagem"><table><thead><tr><th>Produto</th><th>Preço</th><th>Estoque</th><th>Vendidos</th><th>Status</th><th>Ações</th></tr></thead><tbody>${produtos.map(produto => `<tr><td><div class="celula-produto"><img src="${imagemProduto(produto)}" alt="" width="43" height="43"><div><strong>${escapar(produto.nome_produto)}</strong><small>${escapar(produto.categoria)}</small></div></div></td><td>${moeda(produto.preco)} / ${escapar(produto.unidade)}</td><td>${produto.quantidade_estoque} ${escapar(produto.unidade)}</td><td>${produto.quantidade_vendida} ${escapar(produto.unidade)}</td><td>${!produto.ativo ? '<span class="etiqueta etiqueta-cinza">Inativo</span>' : produto.quantidade_estoque > 0 ? '<span class="etiqueta">Ativo</span>' : '<span class="etiqueta etiqueta-vermelha">Esgotado</span>'}</td><td><div class="acoes-tabela"><button data-acao="editar-produto" data-id="${produto.id_produto}" aria-label="Editar ${escapar(produto.nome_produto)}">Editar</button></div></td></tr>`).join('')}</tbody></table></div>` : vazio('Tudo começa com um produto', 'Cadastre sua produção para que os compradores possam conhecer seu trabalho.', '<button class="botao" data-acao="novo-produto">Cadastrar primeiro produto</button>')}</div>`;
}
async function painel(apenasEstoque = false) {
  const dados = await requisicao('painel');
  estado.painel = dados;
  return areaConta(`${tituloPagina(apenasEstoque ? 'Minha produção' : `Olá, ${escapar(estado.usuario.nome.split(' ')[0])}.`, apenasEstoque ? 'Produtos, disponibilidade e estoque em um só lugar.' : 'Cuide da sua produção. Acompanhe cada nova conexão.', !apenasEstoque ? `<button class="botao botao-pequeno" data-acao="novo-produto">${icone('mais')}Novo produto</button>` : '')}${!apenasEstoque ? `<div class="indicadores"><div class="indicador"><div class="linha"><span>Total em vendas</span>${icone('grafico')}</div><strong>${moeda(dados.indicadores.total_vendido)}</strong><small>Pedidos não cancelados</small></div><div class="indicador"><div class="linha"><span>Pedidos recebidos</span>${icone('pedido')}</div><strong>${dados.indicadores.total_pedidos}</strong><small>Conexões com compradores</small></div><div class="indicador"><div class="linha"><span>Produtos ativos</span>${icone('broto')}</div><strong>${dados.indicadores.produtos_ativos}</strong><small>Disponíveis na sua vitrine</small></div></div>` : ''}${tabelaEstoque(apenasEstoque ? dados.produtos : dados.produtos.slice(0, 5), apenasEstoque)}`);
}
function linhaTempo(status) {
  const etapasPedido = ['Pendente', 'Em Preparo', 'Enviado', 'Entregue'];
  return status === 'Cancelado' ? '<p class="texto-pequeno texto-suave">Este pedido foi cancelado.</p>' : `<div class="linha-tempo" aria-label="Andamento: ${escapar(status)}">${etapasPedido.map((etapa, indice) => `<div class="marco${indice <= etapasPedido.indexOf(status) ? ' concluido' : ''}">${etapa}</div>`).join('')}</div>`;
}
function proximoStatus(itens) {
  const estados = [...new Set(itens.map(item => item.status_item))];
  if (estados.length !== 1) return '';
  return {'Pendente': 'Em Preparo', 'Em Preparo': 'Enviado', 'Enviado': 'Entregue'}[estados[0]] || '';
}
function cartaoPedido(pedido) {
  const produtor = perfilProdutor();
  const status = produtor ? pedido.itens[0]?.status_item || pedido.status : pedido.status;
  const proximo = proximoStatus(pedido.itens);
  const detalheAberto = estado.detalhesAbertos.has(Number(pedido.id_pedido));
  const podeCancelar = pedido.itens.length && pedido.itens.every(item => ['Pendente', 'Em Preparo'].includes(item.status_item));
  return `<article class="cartao-pedido"><div class="pedido-topo"><div><strong>Pedido #${String(pedido.id_pedido).padStart(5, '0')}</strong><small>${dataFormatada(pedido.data_hora)}${produtor && pedido.comprador ? ` · ${escapar(pedido.comprador)}` : ''}</small></div>${etiquetaStatus(status)}</div><div class="pedido-corpo">${pedido.itens.map(item => `<div class="pedido-produtos"><img src="${imagemProduto(item)}" alt="" width="55" height="55"><div><strong>${escapar(item.nome_produto)}</strong><p>${item.quantidade} × ${moeda(item.preco_unitario)} · ${escapar(item.propriedade || item.produtor || '')}</p>${!produtor && item.status_item !== pedido.status ? `<p>Entrega do produtor: ${escapar(item.status_item)}</p>` : ''}</div>${!produtor && pedido.status === 'Entregue' && item.status_item === 'Entregue' ? item.avaliado ? '<span class="etiqueta" style="margin-left:auto">Avaliado</span>' : `<button class="link-texto" style="margin-left:auto" data-acao="avaliar" data-pedido="${pedido.id_pedido}" data-id="${item.id_produto}">Avaliar</button>` : ''}</div>`).join('')}${linhaTempo(status)}<div class="pedido-fim"><span class="preco">${moeda(produtor ? pedido.itens.reduce((total, item) => total + Number(item.quantidade) * Number(item.preco_unitario), 0) : pedido.valor_total)}</span><div class="linha quebrar"><button class="link-texto" data-acao="detalhes-pedido" data-id="${pedido.id_pedido}" aria-expanded="${detalheAberto}">${detalheAberto ? 'Ocultar detalhes' : 'Ver detalhes'}</button>${produtor && podeCancelar ? `<button class="botao botao-pequeno botao-perigo" data-acao="confirmar-cancelamento" data-id="${pedido.id_pedido}">Cancelar</button>` : ''}${produtor && proximo ? `<button class="botao botao-pequeno" data-acao="status-pedido" data-id="${pedido.id_pedido}" data-status="${proximo}">${{'Em Preparo': 'Iniciar preparo', 'Enviado': 'Marcar como enviado', 'Entregue': 'Confirmar entrega'}[proximo]}</button>` : ''}</div></div>${detalheAberto ? `<div class="detalhes-pedido"><p><strong>Destinatário:</strong> ${escapar(pedido.destinatario)}</p><p><strong>Entrega:</strong> ${escapar(pedido.endereco)}, ${escapar(pedido.numero)} ${escapar(pedido.complemento || '')} · ${escapar(pedido.cidade)} / ${escapar(pedido.estado)} · CEP ${escapar(pedido.cep)}</p><p><strong>Forma de pagamento:</strong> ${escapar(pedido.forma_pagamento)}</p>${!produtor ? `<p><strong>Frete:</strong> ${moeda(pedido.frete)}</p>` : ''}${produtor ? contatoTelefone(pedido.telefone_comprador, 'Telefone do comprador') : [...new Map(pedido.itens.map(item => [item.id_produtor, item])).values()].map(item => contatoTelefone(item.telefone_produtor, item.propriedade || item.produtor)).join('')}<p>Pagamento e entrega devem ser combinados diretamente com o produtor.</p></div>` : ''}</div></article>`;
}
async function pedidos() {
  const filtros = estado.filtrosPedidos;
  const parametros = new URLSearchParams(Object.entries(filtros).filter(([, valor]) => valor));
  const dados = await requisicao(`pedidos?${parametros}`);
  estado.pedidos = dados.pedidos;
  const produtor = perfilProdutor();
  return areaConta(`${tituloPagina(produtor ? 'Pedidos recebidos' : 'Minhas compras', produtor ? 'Cada pedido é uma nova conexão. Acompanhe a preparação e a entrega.' : 'Acompanhe o caminho dos produtos do campo até a sua casa.')}<form id="formulario-filtros-pedidos" class="filtros-pedidos"><div><label for="status-pedidos">Status</label><select class="selecao" id="status-pedidos" name="status"><option value="">Todos os status</option>${situacoes.map(status => `<option${selecionar(filtros.status, status)}>${status}</option>`).join('')}</select></div><div><label for="data-inicio">De</label><input type="date" name="data_inicio" id="data-inicio" value="${escapar(filtros.data_inicio)}"></div><div><label for="data-fim">Até</label><input type="date" name="data_fim" id="data-fim" value="${escapar(filtros.data_fim)}"></div><button class="botao botao-contorno botao-pequeno" type="submit">Filtrar</button>${Object.values(filtros).some(Boolean) ? '<button class="link-texto" type="button" data-acao="limpar-pedidos">Limpar</button>' : ''}</form>${dados.pedidos.length ? dados.pedidos.map(cartaoPedido).join('') : vazio('Ainda sem pedidos por aqui', produtor ? 'Quando alguém comprar seus produtos, você vai acompanhar tudo por aqui.' : 'Escolha os produtos da sua próxima compra e acompanhe cada etapa por aqui.', produtor ? '<a href="#/estoque" class="botao">Ver meus produtos</a>' : '<a href="#/produtos" class="botao">Explorar produtos</a>', 'pedido')}`);
}
async function notificacoes() {
  const {notificacoes} = await requisicao('notificacoes');
  return areaConta(`${tituloPagina('Suas notificações', 'Novidades sobre os seus pedidos e a sua produção.', '<button class="botao botao-contorno botao-pequeno" data-acao="ler-notificacoes">Marcar como lidas</button>')}${notificacoes.length ? notificacoes.map(notificacao => `<article class="notificacao">${icone('sino')}<div><p>${escapar(notificacao.mensagem)}</p><small>${dataFormatada(notificacao.data_hora)} · ${notificacao.lida ? 'Lida' : 'Nova'}</small>${notificacao.id_pedido ? `<p style="margin-top:8px"><a href="#/${perfilProdutor() ? 'vendas' : 'pedidos'}" class="link-texto">Acompanhar pedido</a></p>` : ''}</div></article>`).join('') : vazio('Tudo em dia', 'As novidades dos seus pedidos aparecerão aqui.', '', 'sino')}`);
}
async function perfil() {
  const {usuario} = await requisicao('perfil');
  return areaConta(`${tituloPagina('Meu perfil', 'Mantenha seus dados atualizados para facilitar cada conexão.')}<form id="formulario-perfil" class="formulario perfil-formulario"><div class="erro-formulario" role="alert" hidden></div><div class="caixa-secao"><h2>${icone('usuario')}Suas informações</h2><div class="grade-campos">${campo('nome', 'Nome completo', 'text', usuario.nome, 'required minlength="3" maxlength="100" autocomplete="name"', 'campo-inteiro')}${campo('email', 'E-mail', 'email', usuario.email, 'required maxlength="100" autocomplete="email"')}${campo('telefone', 'Telefone', 'tel', usuario.telefone, 'required maxlength="20" autocomplete="tel"')}${campo('cpf_cnpj', 'CPF ou CNPJ', 'text', usuario.cpf_cnpj, 'required maxlength="18" inputmode="numeric"')}${perfilProdutor() ? campo('propriedade', 'Nome da propriedade', 'text', usuario.propriedade, 'maxlength="120"') : ''}</div></div><div class="caixa-secao"><h2>${icone('local')}Seu endereço</h2><div class="grade-campos">${campo('cep', 'CEP', 'text', usuario.cep, 'required maxlength="9" pattern="[0-9]{5}-?[0-9]{3}" inputmode="numeric"')}${campoEstado(usuario.estado)}${campo('cidade', 'Cidade', 'text', usuario.cidade, 'required minlength="2" maxlength="80"', 'campo-inteiro')}${campo('endereco', 'Endereço completo', 'text', usuario.endereco, 'required minlength="5" maxlength="255"', 'campo-inteiro')}</div></div><div class="caixa-secao"><h2>${icone('cadeado')}Alterar senha</h2><p class="texto-pequeno texto-suave">Preencha somente se quiser criar uma nova senha.</p><div class="grade-campos">${campo('senha_atual', 'Senha atual', 'password', '', 'autocomplete="current-password" maxlength="72"')}${campo('nova_senha', 'Nova senha', 'password', '', 'autocomplete="new-password" minlength="8" maxlength="72"')}</div></div><button class="botao" type="submit">Salvar alterações</button></form>`);
}
function produtores() {
  return `<div class="recipiente">${migalhas('Produtores')}${tituloPagina('Conheça quem cultiva', 'Por trás de cada produto, tem uma história e gente que cuida.')}<div class="grade-produtores">${estado.produtores.map(produtor => `<article class="cartao-produtor"><div class="avatar">${escapar(iniciais(produtor.nome))}</div><h2>${escapar(produtor.propriedade || produtor.nome)}</h2><p>${escapar(produtor.nome)}</p><p>${icone('local')} ${escapar(produtor.cidade)} / ${escapar(produtor.estado)}</p>${nota(produtor)}<a href="#/produtos?produtor=${produtor.id_produtor}" class="botao botao-contorno botao-pequeno">Conhecer os produtos</a></article>`).join('') || vazio('Novas histórias estão sendo plantadas', 'Os produtores com produtos disponíveis vão aparecer aqui.', '<a href="#/cadastro?tipo=Produtor" class="botao">Quero ser produtor</a>')}</div></div>`;
}
function sobre() {
  return `<section class="sobre-hero"><div class="recipiente"><span class="selo-colheita">${icone('broto')}NOSSA ORIGEM É A CONEXÃO</span><h1>Mais perto de quem planta.<br>Mais valor para quem compra.</h1><p>O RuralShop nasceu para conectar pequenos produtores rurais a pessoas que valorizam alimentos frescos e uma origem conhecida.</p></div></section><div class="recipiente"><div class="sobre-grade">${[['broto', 'O campo tem muito a oferecer', 'Criamos um espaço para os pequenos produtores apresentarem seus produtos e ampliarem suas oportunidades de venda.'], ['coracao', 'Relações mais próximas', 'A compra acontece direto de quem cultiva, com informações sobre a propriedade, a localidade e a experiência de outros compradores.'], ['folha', 'Tecnologia que aproxima', 'Uma plataforma simples para escolher produtos, acompanhar pedidos e cuidar do estoque, no computador ou no celular.']].map(([simbolo, titulo, texto]) => `<section class="sobre-item">${icone(simbolo)}<h2>${titulo}</h2><p>${texto}</p></section>`).join('')}</div><section class="conteudo-editorial"><h2>Uma boa colheita começa com uma oportunidade.</h2><p>A agricultura familiar faz parte da nossa mesa e das nossas comunidades. Queremos facilitar a presença dos pequenos produtores no ambiente digital e dar aos compradores mais transparência sobre o que consomem.</p><p>No RuralShop, produtores cadastram seus produtos e acompanham as vendas. Compradores conhecem a produção, escolhem seus alimentos e acompanham cada etapa até a entrega. Os pagamentos são combinados diretamente entre as partes.</p><a class="botao" href="#/produtos">Conhecer os produtos</a></section></div>`;
}
function privacidade() {
  return `<div class="recipiente">${migalhas('Privacidade')}${tituloPagina('Privacidade e proteção de dados', 'Transparência para uma relação de confiança.')}<article class="conteudo-editorial"><h2>Quais dados são usados</h2><p>Usamos nome, e-mail, CPF ou CNPJ, telefone e endereço para identificar sua conta, evitar cadastros duplicados e organizar pedidos e entregas. Produtores também podem informar o nome da propriedade. As senhas são armazenadas como hash e não ficam disponíveis para consulta.</p><h2>O que fica visível</h2><p>Nome público, propriedade, cidade e estado dos produtores aparecem no catálogo. Avaliações publicadas mostram o nome do comprador, a nota e o comentário. Documentos pessoais e dados de acesso não fazem parte do catálogo público. Produtores envolvidos em uma compra têm acesso aos dados de entrega necessários para atender ao pedido.</p><h2>Como a sua conta funciona</h2><p>Um cookie de sessão mantém você conectado com segurança. O sistema não utiliza cookies de publicidade. Você pode consultar e corrigir seus dados em Meu perfil e encerrar a sessão em Sair da conta.</p><h2>Pagamento e seus direitos</h2><p>Esta versão registra apenas a forma de pagamento escolhida. Não solicitamos nem armazenamos números de cartão, código de segurança ou dados bancários. Para solicitar acesso, correção ou exclusão dos seus dados, entre em contato com o responsável pela instalação do RuralShop. A exclusão de registros deve considerar os pedidos existentes e os prazos aplicáveis.</p></article></div>`;
}
async function renderizar() {
  const numero = ++estado.numeroRenderizacao;
  const pagina = rota();
  const mudou = estado.rotaAtual !== pagina;
  estado.rotaAtual = pagina;
  fecharModal();
  const rotasPrivadas = ['/carrinho', '/finalizar', '/pedidos', '/painel', '/estoque', '/vendas', '/notificacoes', '/perfil'];
  if (rotasPrivadas.includes(pagina) && !estado.usuario) {
    estado.retorno = pagina;
    navegar('/entrar');
    return;
  }
  if (['/painel', '/estoque', '/vendas'].includes(pagina) && !perfilProdutor()) { navegar('/pedidos'); return; }
  if (['/carrinho', '/finalizar', '/pedidos'].includes(pagina) && perfilProdutor()) { navegar('/painel'); avisar('A conta de produtor é destinada ao gerenciamento das vendas.'); return; }
  if (['/entrar', '/cadastro'].includes(pagina) && estado.usuario) { navegar(perfilProdutor() ? '/painel' : '/produtos'); return; }
  if (mudou) window.scrollTo({top: 0, behavior: 'instant'});
  aplicacao.innerHTML = `${cabecalho()}<main id="conteudo" tabindex="-1"><div class="carregando">Preparando tudo para você…<div class="barra-carregamento"></div></div></main>${rodape()}`;
  let conteudo;
  try {
    if (pagina === '/') conteudo = inicio();
    else if (pagina === '/produtos') conteudo = catalogo();
    else if (/^\/produto\/\d+$/.test(pagina)) conteudo = await detalheProduto(Number(pagina.split('/')[2]));
    else if (pagina === '/produtores') conteudo = produtores();
    else if (pagina === '/sobre') conteudo = sobre();
    else if (pagina === '/privacidade') conteudo = privacidade();
    else if (pagina === '/entrar') conteudo = entrar();
    else if (pagina === '/cadastro') conteudo = cadastro();
    else if (pagina === '/carrinho') conteudo = await carrinho();
    else if (pagina === '/finalizar') conteudo = await finalizar();
    else if (pagina === '/confirmacao') conteudo = confirmacao();
    else if (pagina === '/painel') conteudo = await painel();
    else if (pagina === '/estoque') conteudo = await painel(true);
    else if (pagina === '/pedidos' || pagina === '/vendas') conteudo = await pedidos();
    else if (pagina === '/notificacoes') conteudo = await notificacoes();
    else if (pagina === '/perfil') conteudo = await perfil();
    else conteudo = `<section class="recipiente secao">${vazio('Este caminho ainda não foi plantado', 'A página que você procurou não existe.', '<a class="botao" href="#/">Voltar para o início</a>', 'local')}</section>`;
  } catch (erro) {
    conteudo = `<section class="recipiente secao">${vazio('Não foi possível carregar esta página', escapar(erro.message), '<button class="botao" data-acao="tentar-novamente">Tentar novamente</button>', 'alerta')}</section>`;
  }
  if (numero !== estado.numeroRenderizacao) return;
  document.querySelector('#conteudo').innerHTML = conteudo;
  atualizarCabecalho();
  document.title = `${{'/': 'Do campo até você', '/produtos': 'Produtos', '/produtores': 'Produtores', '/sobre': 'Nossa história', '/entrar': 'Entrar', '/cadastro': 'Criar conta', '/painel': 'Meu painel', '/estoque': 'Minha produção', '/pedidos': 'Minhas compras', '/vendas': 'Pedidos recebidos', '/carrinho': 'Meu carrinho', '/finalizar': 'Finalizar pedido', '/perfil': 'Meu perfil', '/notificacoes': 'Notificações', '/privacidade': 'Privacidade', '/confirmacao': 'Pedido recebido'}[pagina] || 'Produtos do campo'} · RuralShop`;
}
function atualizarCabecalho() {
  const temporario = document.createElement('div');
  temporario.innerHTML = cabecalho();
  const atual = document.querySelector('.cabecalho');
  if (atual) atual.replaceWith(temporario.querySelector('.cabecalho'));
}
let focoAnterior;
function abrirModal(titulo, conteudo) {
  focoAnterior = document.activeElement;
  camadaModal.innerHTML = `<div class="modal-fundo"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-modal"><div class="modal-topo"><h2 id="titulo-modal">${titulo}</h2><button data-acao="fechar-modal" aria-label="Fechar janela">${icone('fechar')}</button></div>${conteudo}</section></div>`;
  document.body.style.overflow = 'hidden';
  setTimeout(() => camadaModal.querySelector('input,button,select')?.focus(), 0);
}
function fecharModal() {
  if (!camadaModal.firstChild) return;
  camadaModal.innerHTML = '';
  document.body.style.overflow = '';
  if (focoAnterior?.isConnected) focoAnterior.focus();
}
function modalProduto(identificador) {
  const produto = estado.painel?.produtos.find(produto => produto.id_produto === identificador) || {nome_produto: '', descricao: '', preco: '', quantidade_estoque: '', id_categoria: '', unidade: 'kg', organico: false, ativo: true, foto: '', data_colheita: ''};
  abrirModal(identificador ? 'Editar produto' : 'Uma nova colheita na vitrine', `<form id="formulario-produto" class="formulario" data-id="${identificador || ''}"><div class="erro-formulario" role="alert" hidden></div><div class="grade-campos">${campo('nome_produto', 'Nome do produto', 'text', produto.nome_produto, 'required minlength="2" maxlength="100"', 'campo-inteiro')}<div class="campo"><label for="campo-id_categoria">Categoria</label><select class="selecao" id="campo-id_categoria" name="id_categoria" required><option value="">Selecione</option>${estado.categorias.map(categoria => `<option value="${categoria.id_categoria}"${selecionar(produto.id_categoria, categoria.id_categoria)}>${escapar(categoria.nome_categoria)}</option>`).join('')}</select></div><div class="campo"><label for="campo-unidade">Unidade de venda</label><select class="selecao" id="campo-unidade" name="unidade">${['kg', 'unidade', 'maço', 'saca', 'litro', 'caixa', 'pacote'].map(unidade => `<option${selecionar(produto.unidade, unidade)}>${unidade}</option>`).join('')}</select></div>${campo('preco', 'Preço por unidade (R$)', 'number', produto.preco, 'required min="0.01" max="999999.99" step="0.01" inputmode="decimal"')}${campo('quantidade_estoque', 'Quantidade em estoque', 'number', produto.quantidade_estoque, 'required min="0" max="1000000" step="1" inputmode="numeric"')}${campo('data_colheita', 'Data da colheita (opcional)', 'date', produto.data_colheita, '')}<div class="campo"><label style="margin-bottom:12px">Características</label><label class="marcador-organico"><input type="checkbox" name="organico"${marcar(produto.organico)}>Produto orgânico</label></div><div class="campo campo-inteiro"><label for="descricao-produto">Descrição (opcional)</label><textarea id="descricao-produto" name="descricao" maxlength="2000" placeholder="Conte um pouco sobre o seu produto e a sua produção.">${escapar(produto.descricao)}</textarea></div><div class="campo campo-inteiro"><label for="foto-produto">Foto do produto (opcional)</label><div class="arquivo-foto"><input id="foto-produto" name="arquivo" type="file" accept="image/jpeg,image/png,image/webp"><small>JPG, PNG ou WebP de até 5 MB. ${produto.foto ? 'A foto atual será mantida se não escolher outra.' : 'Sem foto, usamos uma ilustração da categoria.'}</small></div><input type="hidden" name="foto" value="${escapar(produto.foto)}"></div>${identificador ? `<div class="campo campo-inteiro"><label class="marcador-organico"><input name="ativo" type="checkbox"${marcar(produto.ativo)}>Exibir este produto no catálogo</label></div>` : '<input name="ativo" type="hidden" value="1">'}</div><div class="acoes-formulario"><button type="button" class="botao botao-contorno" data-acao="fechar-modal">Cancelar</button><button class="botao" type="submit">${identificador ? 'Salvar alterações' : 'Cadastrar produto'}</button></div></form>`);
}
function modalAvaliacao(identificadorPedido, identificadorProduto) {
  const pedido = estado.pedidos.find(pedido => Number(pedido.id_pedido) === identificadorPedido);
  const produto = pedido?.itens.find(item => Number(item.id_produto) === identificadorProduto);
  if (!produto) return;
  estado.notaSelecionada = 5;
  abrirModal('Sua experiência faz a diferença', `<form id="formulario-avaliacao" class="formulario" data-pedido="${identificadorPedido}" data-produto="${identificadorProduto}"><div class="erro-formulario" role="alert" hidden></div><div class="pedido-produtos"><img src="${imagemProduto(produto)}" width="55" height="55" alt=""><div><strong>${escapar(produto.nome_produto)}</strong><p>Pedido #${String(identificadorPedido).padStart(5, '0')}</p></div></div><label>Que nota você dá para o produto?</label><div class="nota-selecao" role="group" aria-label="Nota de 1 a 5 estrelas">${Array.from({length: 5}, (_, indice) => `<button class="selecionada" type="button" data-acao="nota" data-valor="${indice + 1}" aria-label="${indice + 1} ${indice ? 'estrelas' : 'estrela'}" aria-pressed="${indice === 4}">${icone('estrela')}</button>`).join('')}</div><div class="campo"><label for="avaliacao-comentario">Conte como foi (opcional)</label><textarea id="avaliacao-comentario" name="comentario" maxlength="2000" placeholder="O que você achou do produto e da sua experiência?"></textarea></div><div class="campo"><label for="avaliacao-entrega">Como foi a entrega?</label><select class="selecao" name="avaliacao_entrega" id="avaliacao-entrega" required><option>No prazo</option><option>Atrasou</option><option>Adiantou</option></select></div><button class="botao botao-largo" type="submit">Publicar avaliação</button></form>`);
}
async function adicionar(identificador, quantidade = 1) {
  if (!estado.usuario) {
    estado.retorno = rota();
    navegar('/entrar');
    avisar('Entre na sua conta para adicionar produtos ao carrinho.');
    return;
  }
  if (perfilProdutor()) { avisar('Para comprar, utilize uma conta de comprador.', true); return; }
  const produto = estado.produtos.find(produto => Number(produto.id_produto) === identificador);
  const atual = estado.carrinho.itens.find(item => item.id_produto === identificador)?.quantidade || 0;
  if (!Number.isInteger(quantidade) || quantidade < 1) throw new Error('Informe uma quantidade inteira maior que zero.');
  if (produto && atual + quantidade > produto.quantidade_estoque) throw new Error('A quantidade solicitada excede o estoque disponível.');
  estado.carrinho = await requisicao('carrinho', 'PUT', {id_produto: identificador, quantidade: atual + quantidade});
  atualizarCabecalho();
  avisar('Boa escolha! Produto adicionado ao carrinho.');
}
async function mudarQuantidade(identificador, quantidade) {
  if (!Number.isInteger(quantidade) || quantidade < 0) throw new Error('Informe uma quantidade inteira válida.');
  estado.carrinho = await requisicao('carrinho', 'PUT', {id_produto: identificador, quantidade});
  await renderizar();
}
document.addEventListener('click', async evento => {
  if (evento.target.closest('.pular-conteudo')) {
    evento.preventDefault();
    document.querySelector('#conteudo')?.focus();
    document.querySelector('#conteudo')?.scrollIntoView({block: 'start'});
    return;
  }
  const alvo = evento.target.closest('[data-acao]');
  if (!alvo || alvo.disabled) return;
  const acao = alvo.dataset.acao;
  const identificador = Number(alvo.dataset.id);
  try {
    if (acao === 'menu') {
      const aberto = document.querySelector('.navegacao').classList.toggle('aberta');
      alvo.setAttribute('aria-expanded', String(aberto));
    } else if (acao === 'filtros') {
      const aberto = document.querySelector('#filtros').classList.toggle('aberto');
      alvo.setAttribute('aria-expanded', String(aberto));
    } else if (acao === 'categoria-inicio') {
      estado.filtros.categoria = alvo.dataset.id;
      await renderizar();
    } else if (acao === 'limpar-filtros' || acao === 'limpar-produtor') {
      estado.filtros = {busca: '', categoria: '', estado: '', organico: false, ordem: 'relevancia', produtor: ''};
      estado.pagina = 1;
      if (location.hash.includes('?')) navegar('/produtos');
      else await renderizar();
    } else if (acao === 'pagina') {
      estado.pagina = identificador;
      atualizarListaCatalogo();
      document.querySelector('.barra-catalogo')?.scrollIntoView({block: 'start', behavior: 'smooth'});
    } else if (acao === 'adicionar' || acao === 'adicionar-detalhe') {
      alvo.disabled = true;
      await adicionar(identificador, acao === 'adicionar-detalhe' ? Number(document.querySelector('#quantidade-produto').value) : 1);
    } else if (acao === 'quantidade-detalhe') {
      const entrada = document.querySelector('#quantidade-produto');
      entrada.value = Math.max(1, Math.min(Number(entrada.max), Number(entrada.value) + Number(alvo.dataset.valor)));
    } else if (acao === 'carrinho-quantidade') {
      alvo.disabled = true;
      await mudarQuantidade(identificador, Number(alvo.dataset.quantidade));
    } else if (acao === 'cadastro-voltar') {
      Object.assign(estado.cadastro, Object.fromEntries(new FormData(document.querySelector('#formulario-cadastro'))));
      estado.etapaCadastro--;
      await renderizar();
    } else if (acao === 'sair') {
      await requisicao('sair', 'POST', {});
      estado.usuario = null;
      estado.carrinho = {itens: [], subtotal: 0, frete: 0, total: 0};
      estado.retorno = '';
      await atualizarSessao();
      navegar('/');
      avisar('Sua sessão foi encerrada. Até a próxima!');
    } else if (acao === 'novo-produto' || acao === 'editar-produto') modalProduto(acao === 'editar-produto' ? identificador : null);
    else if (acao === 'fechar-modal') fecharModal();
    else if (acao === 'nota') {
      estado.notaSelecionada = Number(alvo.dataset.valor);
      document.querySelectorAll('.nota-selecao button').forEach(botao => {
        botao.classList.toggle('selecionada', Number(botao.dataset.valor) <= estado.notaSelecionada);
        botao.setAttribute('aria-pressed', String(Number(botao.dataset.valor) === estado.notaSelecionada));
      });
    } else if (acao === 'detalhes-pedido') {
      if (estado.detalhesAbertos.has(identificador)) estado.detalhesAbertos.delete(identificador);
      else estado.detalhesAbertos.add(identificador);
      await renderizar();
    } else if (acao === 'status-pedido') {
      alvo.disabled = true;
      await requisicao(`pedidos/${identificador}/status`, 'PATCH', {status: alvo.dataset.status});
      await renderizar();
      avisar('Pedido atualizado. O comprador já foi notificado.');
    } else if (acao === 'confirmar-cancelamento') {
      abrirModal('Cancelar os seus itens deste pedido?', `<p class="texto-suave texto-pequeno">Os itens da sua produção serão cancelados, a quantidade voltará ao estoque e o comprador será notificado. Esta ação não poderá ser desfeita.</p><div class="linha" style="justify-content:flex-end"><button class="botao botao-contorno" data-acao="fechar-modal">Manter pedido</button><button class="botao botao-perigo" data-acao="status-pedido" data-id="${identificador}" data-status="Cancelado">Confirmar cancelamento</button></div>`);
    } else if (acao === 'avaliar') modalAvaliacao(Number(alvo.dataset.pedido), identificador);
    else if (acao === 'ler-notificacoes') {
      await requisicao('notificacoes', 'PATCH', {});
      await renderizar();
      avisar('Notificações marcadas como lidas.');
    } else if (acao === 'limpar-pedidos') {
      estado.filtrosPedidos = {status: '', data_inicio: '', data_fim: ''};
      await renderizar();
    } else if (acao === 'tentar-novamente') {
      await atualizarSessao();
      await carregarCatalogo();
      await renderizar();
    }
  } catch (erro) { avisar(erro.message, true); }
  finally { if (alvo.isConnected) alvo.disabled = false; }
});
document.addEventListener('input', evento => {
  if (evento.target.id === 'busca-produtos') {
    estado.filtros.busca = evento.target.value;
    estado.pagina = 1;
    atualizarListaCatalogo();
  }
});
document.addEventListener('change', async evento => {
  const alvo = evento.target;
  if (alvo.name === 'categoria' || ['filtro-estado', 'filtro-organico', 'ordem-produtos'].includes(alvo.id)) {
    if (alvo.name === 'categoria') estado.filtros.categoria = alvo.value;
    if (alvo.id === 'filtro-estado') estado.filtros.estado = alvo.value;
    if (alvo.id === 'filtro-organico') estado.filtros.organico = alvo.checked;
    if (alvo.id === 'ordem-produtos') estado.filtros.ordem = alvo.value;
    estado.pagina = 1;
    atualizarListaCatalogo();
  }
  if (alvo.dataset.carrinhoId) {
    try { await mudarQuantidade(Number(alvo.dataset.carrinhoId), Number(alvo.value)); }
    catch (erro) { avisar(erro.message, true); await renderizar(); }
  }
});
document.addEventListener('submit', async evento => {
  const formulario = evento.target;
  if (!formulario.id.startsWith('formulario-')) return;
  evento.preventDefault();
  if (!formulario.reportValidity()) return;
  const dados = Object.fromEntries(new FormData(formulario));
  const mensagemErro = formulario.querySelector('.erro-formulario');
  if (mensagemErro) mensagemErro.hidden = true;
  const botoes = [...formulario.querySelectorAll('button[type=submit]'), ...document.querySelectorAll(`button[form="${formulario.id}"]`)];
  botoes.forEach(botao => { botao.disabled = true; });
  try {
    if (formulario.id === 'formulario-entrar') {
      await requisicao('entrar', 'POST', dados);
      await atualizarSessao();
      const destino = estado.retorno || (perfilProdutor() ? '/painel' : '/produtos');
      estado.retorno = '';
      navegar(destino);
      avisar('Que bom ter você de volta!');
    } else if (formulario.id === 'formulario-cadastro') {
      Object.assign(estado.cadastro, dados);
      if (estado.etapaCadastro === 1 && dados.senha !== dados.confirmar_senha) throw new Error('As senhas precisam ser iguais.');
      if (estado.etapaCadastro < 3) { estado.etapaCadastro++; await renderizar(); return; }
      await requisicao('cadastro', 'POST', estado.cadastro);
      estado.cadastro = {};
      estado.etapaCadastro = 1;
      await atualizarSessao();
      navegar(perfilProdutor() ? '/painel' : '/produtos');
      avisar('Sua conta foi criada. Boas conexões!');
    } else if (formulario.id === 'formulario-checkout') {
      const {pedido} = await requisicao('pedidos', 'POST', {...dados, chave_idempotencia: estado.chavePedido});
      estado.pedidoConfirmado = pedido;
      estado.chavePedido = '';
      estado.carrinho = {itens: [], subtotal: 0, frete: 0, total: 0};
      navegar('/confirmacao');
      carregarCatalogo().catch(() => {});
    } else if (formulario.id === 'formulario-produto') {
      const identificador = formulario.dataset.id;
      const arquivo = formulario.querySelector('[name=arquivo]').files[0];
      if (arquivo) {
        if (arquivo.size > 5 * 1024 * 1024) throw new Error('Escolha uma imagem de até 5 MB.');
        const envio = new FormData();
        envio.append('arquivo', arquivo);
        const imagem = await requisicao('imagens', 'POST', envio);
        dados.foto = imagem.foto;
      }
      delete dados.arquivo;
      dados.organico = formulario.querySelector('[name=organico]').checked;
      dados.ativo = formulario.querySelector('[name=ativo]').type === 'hidden' || formulario.querySelector('[name=ativo]').checked;
      dados.preco = Number(dados.preco);
      dados.quantidade_estoque = Number(dados.quantidade_estoque);
      dados.id_categoria = Number(dados.id_categoria);
      if (!dados.foto) {
        const categoria = estado.categorias.find(categoria => Number(categoria.id_categoria) === dados.id_categoria)?.nome_categoria;
        const ilustracao = {'Grãos e cereais': 'arroz', 'Frutas': 'tomate', 'Verduras': 'alface', 'Tubérculos': 'mandioca', 'Insumos': 'marca'}[categoria] || 'milho';
        dados.foto = `/imagens/${ilustracao}.svg`;
      }
      await requisicao(identificador ? `produtos/${identificador}` : 'produtos', identificador ? 'PATCH' : 'POST', dados);
      fecharModal();
      await carregarCatalogo();
      await renderizar();
      avisar(identificador ? 'Produto atualizado.' : 'Seu produto já faz parte da vitrine!');
    } else if (formulario.id === 'formulario-avaliacao') {
      await requisicao('avaliacoes', 'POST', {...dados, nota: estado.notaSelecionada, id_pedido: Number(formulario.dataset.pedido), id_produto: Number(formulario.dataset.produto)});
      fecharModal();
      await carregarCatalogo();
      await renderizar();
      avisar('Obrigado por compartilhar sua experiência!');
    } else if (formulario.id === 'formulario-perfil') {
      if (!dados.nova_senha) { delete dados.senha_atual; delete dados.nova_senha; }
      else if (!dados.senha_atual) throw new Error('Informe a senha atual para criar uma nova senha.');
      const resultado = await requisicao('perfil', 'PATCH', {...dados, tipo_usuario: estado.usuario.tipo_usuario, propriedade: dados.propriedade || ''});
      estado.usuario = resultado.usuario;
      await renderizar();
      avisar('Seus dados foram atualizados.');
    } else if (formulario.id === 'formulario-filtros-pedidos') {
      if (dados.data_inicio && dados.data_fim && dados.data_inicio > dados.data_fim) throw new Error('A data inicial deve ser anterior à data final.');
      estado.filtrosPedidos = dados;
      await renderizar();
    }
  } catch (erro) {
    if (mensagemErro?.isConnected) { mensagemErro.textContent = erro.message; mensagemErro.hidden = false; mensagemErro.scrollIntoView({block: 'center', behavior: 'smooth'}); }
    else avisar(erro.message, true);
  } finally { botoes.forEach(botao => { if (botao.isConnected) botao.disabled = false; }); }
});
document.addEventListener('keydown', evento => {
  if (!camadaModal.firstChild) return;
  if (evento.key === 'Escape') fecharModal();
  if (evento.key === 'Tab') {
    const focaveis = [...camadaModal.querySelectorAll('button,input,select,textarea,a[href]')].filter(elemento => !elemento.disabled && elemento.type !== 'hidden');
    const primeiro = focaveis[0];
    const ultimo = focaveis[focaveis.length - 1];
    if (evento.shiftKey && document.activeElement === primeiro) { evento.preventDefault(); ultimo.focus(); }
    if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primeiro.focus(); }
  }
});
camadaModal.addEventListener('click', evento => { if (evento.target.classList.contains('modal-fundo')) fecharModal(); });
window.addEventListener('hashchange', renderizar);

async function iniciar() {
  const resultados = await Promise.allSettled([atualizarSessao(), carregarCatalogo()]);
  estado.erroConexao = resultados.some(resultado => resultado.status === 'rejected');
  await renderizar();
}
iniciar();
