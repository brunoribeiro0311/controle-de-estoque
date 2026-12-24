const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { iniciar, parar, pedir, limparBanco, produto } = require('./apoio');

before(iniciar);
after(parar);
beforeEach(limparBanco);

test('1º cenário: cadastra um produto novo', async () => {
  const r = await pedir('POST', '/produtos', produto());
  assert.equal(r.status, 201);
  assert.equal(r.corpo.mensagem, 'Produto cadastrado com sucesso!');
  const { id, ...dados } = r.corpo.produto;
  assert.equal(typeof id, 'number');
  assert.deepEqual(dados, {
    nome: 'Café torrado 500 g', codigoBarras: '7891234567895', descricao: 'Pacote de café torrado e moído',
    preco: 19.9, quantidade: 10, categoria: 'Alimentos', dataValidade: '2027-06-30', imagem: null,
  });
});

test('2º cenário: recusa código de barras repetido', async () => {
  await pedir('POST', '/produtos', produto());
  const r = await pedir('POST', '/produtos', produto({ nome: 'Outro' }));
  assert.equal(r.status, 409);
  assert.deepEqual(r.corpo, { mensagem: 'Produto com este código de barras já está cadastrado!' });
});

test('3º cenário: aponta cada campo obrigatório em branco', async () => {
  const r = await pedir('POST', '/produtos', {});
  assert.equal(r.status, 400);
  assert.deepEqual(r.corpo, {
    mensagem: 'Verifique os campos informados.',
    erros: { nome: 'Informe o nome do produto.', descricao: 'Informe a descrição.', categoria: 'Informe a categoria.' },
  });
});

test('3º cenário: aponta cada campo inválido', async () => {
  const casos = [
    ['codigoBarras', ['78912A'], 'Código de barras deve ter só números.'],
    ['preco', [-1, '19,90', '1.999', 'abc', '9'.repeat(20)], 'Preço inválido. Use um valor a partir de zero, com até duas casas decimais.'],
    ['quantidade', [-1, 1.5, 'dez', '9'.repeat(20)], 'Quantidade inválida. Use um número inteiro a partir de zero.'],
    ['dataValidade', ['2026-02-30', '30/06/2027', 'amanhã'], 'Data de validade inválida.'],
  ];
  for (const [campo, valores, mensagem] of casos) {
    for (const valor of valores) {
      const r = await pedir('POST', '/produtos', produto({ [campo]: valor }));
      assert.equal(r.status, 400, `${campo}: ${valor}`);
      assert.deepEqual(r.corpo.erros, { [campo]: mensagem });
    }
  }
});

test('campos opcionais podem ficar vazios, inclusive o código de barras de dois produtos', async () => {
  const vazios = { codigoBarras: '', preco: '', quantidade: '', dataValidade: '' };
  await pedir('POST', '/produtos', produto(vazios));
  const r = await pedir('POST', '/produtos', produto(vazios));
  assert.equal(r.status, 201);
  const { codigoBarras, preco, quantidade, dataValidade } = r.corpo.produto;
  assert.deepEqual({ codigoBarras, preco, quantidade, dataValidade }, { codigoBarras: null, preco: null, quantidade: 0, dataValidade: null });
});

test('aceita preço zero e produto já vencido', async () => {
  const r = await pedir('POST', '/produtos', produto({ preco: 0, dataValidade: '2020-01-31' }));
  assert.equal(r.status, 201);
  assert.equal(r.corpo.produto.preco, 0);
});

test('lista em ordem alfabética e mostra um', async () => {
  await pedir('POST', '/produtos', produto({ nome: 'Uva' }));
  const { id } = (await pedir('POST', '/produtos', produto({ nome: 'arroz', codigoBarras: '111' }))).corpo.produto;
  assert.deepEqual((await pedir('GET', '/produtos')).corpo.map((x) => x.nome), ['arroz', 'Uva']);
  assert.equal((await pedir('GET', `/produtos/${id}`)).corpo.nome, 'arroz');
});

test('edita mantendo o próprio código de barras e recusa o de outro', async () => {
  const { id } = (await pedir('POST', '/produtos', produto())).corpo.produto;
  await pedir('POST', '/produtos', produto({ codigoBarras: '111' }));
  const mesmo = await pedir('PUT', `/produtos/${id}`, produto({ quantidade: 3 }));
  assert.equal(mesmo.status, 200);
  assert.equal(mesmo.corpo.mensagem, 'Produto atualizado com sucesso!');
  assert.equal(mesmo.corpo.produto.quantidade, 3);
  assert.equal((await pedir('PUT', `/produtos/${id}`, produto({ codigoBarras: '111' }))).status, 409);
});

test('exclui e depois responde 404', async () => {
  const { id } = (await pedir('POST', '/produtos', produto())).corpo.produto;
  const r = await pedir('DELETE', `/produtos/${id}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { mensagem: 'Produto excluído com sucesso!' });
  for (const metodo of ['GET', 'PUT', 'DELETE']) {
    const depois = await pedir(metodo, `/produtos/${id}`, metodo === 'PUT' ? produto() : undefined);
    assert.equal(depois.status, 404, metodo);
    assert.deepEqual(depois.corpo, { mensagem: 'Produto não encontrado.' });
  }
});

test('a ordem alfabética respeita os acentos', async () => {
  for (const [i, nome] of ['Zebra', 'Óleo', 'Abacaxi', 'Água'].entries()) {
    await pedir('POST', '/produtos', produto({ nome, codigoBarras: String(i) }));
  }
  assert.deepEqual((await pedir('GET', '/produtos')).corpo.map((x) => x.nome), ['Abacaxi', 'Água', 'Óleo', 'Zebra']);
});
