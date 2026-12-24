const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { iniciar, parar, pedir, limparBanco, fornecedor, produto } = require('./apoio');

let p;
let f;

before(iniciar);
after(parar);
beforeEach(async () => {
  limparBanco();
  p = (await pedir('POST', '/produtos', produto())).corpo.produto.id;
  f = (await pedir('POST', '/fornecedores', fornecedor())).corpo.fornecedor.id;
});

test('1º cenário: associa um fornecedor ao produto, visível dos dois lados', async () => {
  const r = await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo, { mensagem: 'Fornecedor associado com sucesso ao produto!' });
  const [associado] = (await pedir('GET', `/produtos/${p}/fornecedores`)).corpo;
  assert.equal(associado.nome, 'Distribuidora Central');
  assert.equal(associado.cnpj, '12345678000195');
  assert.deepEqual((await pedir('GET', `/fornecedores/${f}/produtos`)).corpo.map((x) => x.id), [p]);
});

test('2º cenário: recusa associação repetida', async () => {
  await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  const r = await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: String(f) });
  assert.equal(r.status, 409);
  assert.deepEqual(r.corpo, { mensagem: 'Fornecedor já está associado a este produto!' });
});

test('3º cenário: desassocia, e repetir responde 404', async () => {
  await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  const r = await pedir('DELETE', `/produtos/${p}/fornecedores/${f}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { mensagem: 'Fornecedor desassociado com sucesso!' });
  assert.deepEqual((await pedir('GET', `/produtos/${p}/fornecedores`)).corpo, []);
  const denovo = await pedir('DELETE', `/produtos/${p}/fornecedores/${f}`);
  assert.equal(denovo.status, 404);
  assert.deepEqual(denovo.corpo, { mensagem: 'Fornecedor não está associado a este produto.' });
});

test('responde 400 sem fornecedor escolhido e 404 para registro inexistente', async () => {
  const vazio = await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: '' });
  assert.equal(vazio.status, 400);
  assert.deepEqual(vazio.corpo.erros, { fornecedorId: 'Selecione um fornecedor.' });
  for (const [metodo, caminho, corpo, mensagem] of [
    ['POST', '/produtos/999/fornecedores', { fornecedorId: f }, 'Produto não encontrado.'],
    ['POST', `/produtos/${p}/fornecedores`, { fornecedorId: 999 }, 'Fornecedor não encontrado.'],
    ['GET', '/produtos/999/fornecedores', undefined, 'Produto não encontrado.'],
    ['GET', '/fornecedores/999/produtos', undefined, 'Fornecedor não encontrado.'],
  ]) {
    const r = await pedir(metodo, caminho, corpo);
    assert.equal(r.status, 404, `${metodo} ${caminho}`);
    assert.deepEqual(r.corpo, { mensagem });
  }
});

test('excluir um lado apaga a associação e preserva o outro', async () => {
  await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  assert.equal((await pedir('DELETE', `/fornecedores/${f}`)).status, 200);
  assert.deepEqual((await pedir('GET', `/produtos/${p}/fornecedores`)).corpo, []);

  const outro = (await pedir('POST', '/fornecedores', fornecedor())).corpo.fornecedor.id;
  await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: outro });
  assert.equal((await pedir('DELETE', `/produtos/${p}`)).status, 200);
  assert.deepEqual((await pedir('GET', `/fornecedores/${outro}/produtos`)).corpo, []);
});
