// Abre o projeto já montado no motor da Cloudflare, com um banco só dos testes.
import path from 'node:path';
import { createTestServer } from '@cloudflare/test-server';
import { bindings } from 'cf/config';
import { enviar } from '../../backend/testes/comum.js';

export { fornecedor, produto, formulario, PNG } from '../../backend/testes/comum.js';

const servidor = createTestServer({
  workers: [{ projectDir: path.join(import.meta.dirname, '..'), envOverrides: { SENHA: bindings.text('senha de teste') } }],
});
let endereco;

export async function iniciar() {
  endereco = (await servidor.listen()).url;
}

export function parar() {
  return servidor.close();
}

export function pedir(metodo, caminho, corpo, cabecalhos) {
  return enviar(new URL(`/api${caminho}`, endereco), metodo, corpo, cabecalhos);
}

export function abrirPagina(caminho, opcoes) {
  return fetch(new URL(caminho, endereco), { redirect: 'manual', ...opcoes });
}

export async function consultar(sql, ...valores) {
  const banco = await servidor.getWorker().getDurableObjectStorage('Estoque', { name: 'estoque' });
  return banco.exec(sql, ...valores);
}

export async function limparBanco() {
  for (const tabela of ['fornecedores', 'produtos', 'imagens']) await consultar(`DELETE FROM ${tabela}`);
}

export async function arquivosGuardados() {
  return (await consultar('SELECT nome FROM imagens')).map(({ nome }) => nome);
}
