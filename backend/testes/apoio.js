// Sobe a API de verdade para os testes, com banco em memória e pasta de imagens temporária.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');

process.env.BANCO = ':memory:';
process.env.PASTA_UPLOADS = fs.mkdtempSync(path.join(os.tmpdir(), 'estoque-'));

const aplicacao = require('../src/aplicacao');
const banco = require('../src/banco');
const { enviar, ...exemplos } = require('./comum');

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

function pedir(metodo, caminho, corpo, cabecalhos) {
  return enviar(`http://localhost:${servidor.address().port}${caminho}`, metodo, corpo, cabecalhos);
}

function limparBanco() {
  banco.exec('DELETE FROM fornecedores; DELETE FROM produtos;');
  for (const nome of arquivosGuardados()) fs.rmSync(path.join(process.env.PASTA_UPLOADS, nome));
}

function arquivosGuardados() {
  return fs.readdirSync(process.env.PASTA_UPLOADS);
}

module.exports = { ...exemplos, iniciar, parar, pedir, limparBanco, arquivosGuardados };
