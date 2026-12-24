// O que só existe na versão do computador: a pasta de imagens e o arquivo do banco.
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { iniciar, parar, pedir, limparBanco, produto, formulario, arquivosGuardados, PNG } = require('./apoio');
const banco = require('../src/banco');

before(iniciar);
after(parar);
beforeEach(limparBanco);

test('excluir apaga a imagem, mesmo que o arquivo já tenha sumido', async () => {
  const criar = async (codigoBarras) => (await pedir('POST', '/produtos', formulario(produto({ codigoBarras }), PNG))).corpo.produto;
  const [um, dois] = [await criar('111'), await criar('222')];
  fs.rmSync(path.join(process.env.PASTA_UPLOADS, path.basename(dois.imagem)));
  for (const { id } of [um, dois]) assert.equal((await pedir('DELETE', `/produtos/${id}`)).status, 200);
  assert.deepEqual(arquivosGuardados(), []);
});

test('se o banco não gravar, a imagem nova não fica na pasta e a atual continua', async (t) => {
  const { id, imagem } = (await pedir('POST', '/produtos', formulario(produto(), PNG))).corpo.produto;
  t.mock.method(console, 'error', () => {});
  banco.exec(`
    CREATE TEMP TRIGGER falha_ao_cadastrar BEFORE INSERT ON produtos BEGIN SELECT RAISE(ABORT, 'falha de teste'); END;
    CREATE TEMP TRIGGER falha_ao_editar BEFORE UPDATE ON produtos BEGIN SELECT RAISE(ABORT, 'falha de teste'); END;
  `);
  t.after(() => banco.exec('DROP TRIGGER falha_ao_cadastrar; DROP TRIGGER falha_ao_editar;'));

  const cadastro = await pedir('POST', '/produtos', formulario(produto({ codigoBarras: '111' }), PNG));
  const edicao = await pedir('PUT', `/produtos/${id}`, formulario(produto(), PNG));
  for (const r of [cadastro, edicao]) {
    assert.equal(r.status, 500);
    assert.deepEqual(r.corpo, { mensagem: 'Erro interno no servidor.' });
  }
  assert.equal(console.error.mock.callCount(), 2);
  assert.deepEqual(arquivosGuardados(), [path.basename(imagem)]);
});
