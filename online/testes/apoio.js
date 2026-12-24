// Abre o projeto já montado no motor da Cloudflare, com um banco só dos testes.
import path from 'node:path';
import { createTestServer } from '@cloudflare/test-server';
import { bindings } from 'cf/config';
import { enviar } from '../../backend/testes/comum.js';

export { fornecedor, produto, formulario, PNG } from '../../backend/testes/comum.js';

export const SENHA = 'senha de teste';
const PROJETO = path.join(import.meta.dirname, '..');
const OBJETO = ['Estoque', { name: 'estoque' }];

const servidor = createTestServer({
  workers: [{ projectDir: PROJETO, envOverrides: { SENHA: bindings.text(SENHA) } }],
});
let endereco;
let cookie;

export async function iniciar() {
  endereco = (await servidor.listen()).url.origin;
  cookie = cookieDe(await entrar(SENHA));
}

export function parar() {
  return servidor.close();
}

// Abre o projeto outra vez, com mudanças que só um teste usa.
export async function abrirCom(t, envOverrides, ...outros) {
  const outro = createTestServer({ workers: [{ projectDir: PROJETO, envOverrides }, ...outros] });
  t.after(() => outro.close());
  const { url } = await outro.listen();
  return (caminho, opcoes) => fetch(url.origin + caminho, opcoes);
}

// Usa a API como quem já entrou.
export function pedir(metodo, caminho, corpo, cabecalhos) {
  return enviar(`${endereco}/api${caminho}`, metodo, corpo, { cookie, ...cabecalhos });
}

// Vai sem o cookie, a não ser com { dentro: true }.
export function abrirPagina(caminho, opcoes) {
  return fetch(endereco + caminho, preparar(opcoes));
}

// Como se o site já estivesse na internet, neste endereço.
export function abrirNaInternet(url, opcoes) {
  return servidor.fetch(url, preparar(opcoes));
}

function preparar({ dentro, headers, ...opcoes } = {}) {
  return { redirect: 'manual', headers: { ...(dentro && { cookie }), ...headers }, ...opcoes };
}

export function entrar(senha, caminho = '/', opcoes) {
  return abrirPagina(caminho, { method: 'POST', body: new URLSearchParams({ senha }), ...opcoes });
}

export function cookieDe(resposta) {
  return resposta.headers.get('set-cookie')?.split(';')[0];
}

export async function consultar(sql, ...valores) {
  const banco = await servidor.getWorker().getDurableObjectStorage(...OBJETO);
  return banco.exec(sql, ...valores);
}

export async function limparBanco() {
  for (const tabela of ['fornecedores', 'produtos', 'imagens']) await consultar(`DELETE FROM ${tabela}`);
}

export async function arquivosGuardados() {
  return (await consultar('SELECT nome FROM imagens')).map(({ nome }) => nome);
}

// O que estava na memória se perde, como as senhas erradas; o que está no banco continua.
export function reiniciar() {
  return servidor.getWorker().evictDurableObject(...OBJETO);
}
