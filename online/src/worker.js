// Recebe todos os pedidos do site: confere a senha, entrega as telas e repassa à API o que começa com /api.
import paginaDaSenha from './entrar.html?raw';
import { criarSessao, DURACAO, sessaoValida } from './senha.js';

export { Estoque } from './estoque.js';

const COOKIE = '__Host-sessao';
const NESTE_COMPUTADOR = ['localhost', '127.0.0.1'];
const REINICIANDO = 'O site está reiniciando. Espere um instante e tente de novo.';
const PROTECAO = {
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex',
};

export default {
  async fetch(pedido, env) {
    const original = await responder(pedido, env);
    const resposta = new Response(original.body, original);
    for (const [nome, valor] of Object.entries(PROTECAO)) resposta.headers.set(nome, valor);
    return resposta;
  },
};

function responder(pedido, env) {
  const url = new URL(pedido.url);
  if (url.protocol === 'http:' && !NESTE_COMPUTADOR.includes(url.hostname)) {
    url.protocol = 'https:';
    return Response.redirect(url, 301);
  }
  const aberta = env.ABERTA === 'sim'; // a cópia de avaliação, que não pede senha
  if (!env.SENHA && !aberta) return pedirSenha(503, 'Falta definir a senha deste site.');

  const origem = pedido.headers.get('Origin');
  if (origem && origem !== url.origin) return recusar(403, 'Este site não pode usar a API.');

  const entrou = aberta || sessaoValida(lerSessao(pedido), env.SENHA);
  if (url.pathname.startsWith('/api/')) {
    if (entrou) return chamarApi(pedido, url, env);
    return recusar(401, 'Sua entrada terminou. Entre de novo em outra aba e repita, ou recarregue esta página.');
  }
  if (aberta && !['GET', 'HEAD'].includes(pedido.method)) {
    return recusar(404, 'Endereço não encontrado. Os serviços começam com /api.');
  }
  if (pedido.method === 'POST') {
    return url.pathname === '/sair' ? irPara(new URL('/', url), '', 0) : entrar(pedido, env);
  }
  return entrou ? abrirTela(url, env) : pedirSenha(401);
}

async function entrar(pedido, env) {
  const dados = await pedido.formData().catch(() => new FormData());
  const tentativa = String(dados.get('senha') ?? '').trim(); // teclados de celular acrescentam espaços
  if (!tentativa) return pedirSenha(401);
  try {
    const resultado = await acharEstoque(env).tentarSenha(tentativa);
    if (resultado === 'esperar') return pedirSenha(429, 'Muitas tentativas. Espere um minuto e tente de novo.');
    if (resultado === 'errada') return pedirSenha(401, 'Senha incorreta.');
    return irPara(pedido.url, criarSessao(env.SENHA), DURACAO);
  } catch (erro) {
    console.error(erro);
    return pedirSenha(503, REINICIANDO);
  }
}

async function chamarApi(pedido, url, env) {
  url.pathname = url.pathname.slice('/api'.length);
  const repassado = new Request(url, pedido);
  repassado.headers.delete('Origin'); // já conferido; a API só conhece os endereços do computador
  try {
    return await acharEstoque(env).fetch(repassado);
  } catch (erro) {
    console.error(erro);
    return recusar(503, REINICIANDO);
  }
}

// Todas as telas são a mesma página, que mostra a tela certa para cada endereço.
async function abrirTela(url, env) {
  const tela = await env.TELAS.fetch(new URL('/', url));
  const resposta = new Response(tela.body, tela);
  resposta.headers.set('Cache-Control', 'no-store'); // para a tela não reaparecer depois de Sair
  return resposta;
}

function acharEstoque(env) {
  return env.ESTOQUE.getByName('estoque');
}

function lerSessao(pedido) {
  const cookies = (pedido.headers.get('Cookie') ?? '').split('; ');
  return cookies.find((cookie) => cookie.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}

function pedirSenha(status, aviso = '') {
  return new Response(paginaDaSenha.replace('{{aviso}}', aviso), {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function recusar(status, mensagem) {
  return Response.json({ mensagem }, { status, headers: { 'Cache-Control': 'no-store' } });
}

// O endereço vai completo: só com o caminho, algo como "//outro-site.com" levaria a outro site.
function irPara(endereco, sessao, duracao) {
  return new Response(null, {
    status: 303,
    headers: {
      Location: endereco,
      'Set-Cookie': `${COOKIE}=${sessao}; Path=/; Max-Age=${duracao}; HttpOnly; Secure; SameSite=Lax`,
    },
  });
}
