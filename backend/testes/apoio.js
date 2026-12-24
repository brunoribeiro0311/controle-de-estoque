// Sobe a API de verdade para os testes, com banco em memória e pasta de imagens temporária.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');

process.env.BANCO = ':memory:';
process.env.PASTA_UPLOADS = fs.mkdtempSync(path.join(os.tmpdir(), 'estoque-'));

const aplicacao = require('../src/aplicacao');
const banco = require('../src/banco');

let servidor;

async function iniciar() {
  servidor = aplicacao.listen(0, '127.0.0.1');
  await once(servidor, 'listening');
}

async function parar() {
  servidor.closeAllConnections();
  servidor.close();
  await once(servidor, 'close');
  fs.rmSync(process.env.PASTA_UPLOADS, { recursive: true, force: true });
}

async function pedir(metodo, caminho, corpo, cabecalhos) {
  const opcoes = { method: metodo };
  if (corpo instanceof FormData) {
    opcoes.body = corpo;
  } else if (corpo !== undefined) {
    opcoes.headers = { 'content-type': 'application/json' };
    opcoes.body = typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  }
  if (cabecalhos) opcoes.headers = cabecalhos;
  const resposta = await fetch(`http://localhost:${servidor.address().port}${caminho}`, opcoes);
  const ehJson = resposta.headers.get('content-type')?.includes('application/json');
  const conteudo = await resposta.text();
  return { status: resposta.status, corpo: ehJson ? JSON.parse(conteudo) : null, cabecalhos: resposta.headers };
}

function limparBanco() {
  banco.exec('DELETE FROM fornecedores; DELETE FROM produtos;');
  for (const nome of arquivosGuardados()) fs.rmSync(path.join(process.env.PASTA_UPLOADS, nome));
}

function fornecedor(mudancas = {}) {
  return {
    nome: 'Distribuidora Central',
    cnpj: '12.345.678/0001-95',
    endereco: 'Rua das Flores, 100, Brasília - DF',
    telefone: '(61) 3333-4444',
    email: 'contato@exemplo.com.br',
    contato: 'Ana Souza',
    ...mudancas,
  };
}

function produto(mudancas = {}) {
  return {
    nome: 'Café torrado 500 g',
    codigoBarras: '7891234567895',
    descricao: 'Pacote de café torrado e moído',
    preco: 19.9,
    quantidade: 10,
    categoria: 'Alimentos',
    dataValidade: '2027-06-30',
    ...mudancas,
  };
}

// Imagem PNG de 1 x 1 ponto.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

function formulario(campos, arquivo, nome = 'foto.png') {
  const dados = new FormData();
  for (const [campo, valor] of Object.entries(campos)) dados.append(campo, valor);
  if (arquivo) dados.append('imagem', new Blob([arquivo]), nome);
  return dados;
}

function arquivosGuardados() {
  return fs.readdirSync(process.env.PASTA_UPLOADS);
}

module.exports = {
  iniciar, parar, pedir, limparBanco, fornecedor, produto, formulario, arquivosGuardados, PNG,
};
