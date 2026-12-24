const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { iniciar, parar, pedir, limparBanco, fornecedor } = require('./apoio');

before(iniciar);
after(parar);
beforeEach(limparBanco);

test('1º cenário: cadastra um fornecedor novo', async () => {
  const r = await pedir('POST', '/fornecedores', fornecedor());
  assert.equal(r.status, 201);
  assert.equal(r.corpo.mensagem, 'Fornecedor cadastrado com sucesso!');
  const { id, ...dados } = r.corpo.fornecedor;
  assert.equal(typeof id, 'number');
  assert.deepEqual(dados, {
    nome: 'Distribuidora Central', cnpj: '12345678000195', endereco: 'Rua das Flores, 100, Brasília - DF',
    telefone: '6133334444', email: 'contato@exemplo.com.br', contato: 'Ana Souza',
  });
});

test('2º cenário: recusa CNPJ repetido, mesmo digitado sem pontuação', async () => {
  await pedir('POST', '/fornecedores', fornecedor());
  const r = await pedir('POST', '/fornecedores', fornecedor({ cnpj: '12345678000195' }));
  assert.equal(r.status, 409);
  assert.deepEqual(r.corpo, { mensagem: 'Fornecedor com esse CNPJ já está cadastrado!' });
  assert.equal((await pedir('GET', '/fornecedores')).corpo.length, 1);
});

test('3º cenário: aponta cada campo em branco', async () => {
  const r = await pedir('POST', '/fornecedores', { nome: '   ' });
  assert.equal(r.status, 400);
  assert.deepEqual(r.corpo, {
    mensagem: 'Verifique os campos informados.',
    erros: {
      nome: 'Informe o nome da empresa.', cnpj: 'Informe o CNPJ.', endereco: 'Informe o endereço.',
      telefone: 'Informe o telefone.', email: 'Informe o e-mail.', contato: 'Informe o contato principal.',
    },
  });
});

test('3º cenário: aponta cada campo inválido', async () => {
  const r = await pedir('POST', '/fornecedores', fornecedor({ cnpj: '12.345.678/0001-90', telefone: '3333-4444', email: 'ana@' }));
  assert.equal(r.status, 400);
  assert.deepEqual(r.corpo.erros, {
    cnpj: 'CNPJ inválido.', telefone: 'Telefone inválido. Informe DDD e número.', email: 'E-mail inválido.',
  });
});

test('pedido sem corpo ou com tipo errado responde 400', async () => {
  assert.equal((await pedir('POST', '/fornecedores')).status, 400);
  const r = await pedir('POST', '/fornecedores', fornecedor({ nome: ['a'], endereco: {} }));
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.corpo.erros), ['nome', 'endereco']);
});

test('aceita celular e CNPJ com letras', async () => {
  const r = await pedir('POST', '/fornecedores', fornecedor({ cnpj: '12.abc.345/01de-35', telefone: '(61) 91234-5678' }));
  assert.equal(r.corpo.fornecedor.cnpj, '12ABC34501DE35');
  assert.equal(r.corpo.fornecedor.telefone, '61912345678');
});

test('lista em ordem alfabética e mostra um', async () => {
  await pedir('POST', '/fornecedores', fornecedor({ nome: 'Zeta' }));
  const { id } = (await pedir('POST', '/fornecedores', fornecedor({ nome: 'alfa', cnpj: '11.222.333/0001-81' }))).corpo.fornecedor;
  assert.deepEqual((await pedir('GET', '/fornecedores')).corpo.map((f) => f.nome), ['alfa', 'Zeta']);
  assert.equal((await pedir('GET', `/fornecedores/${id}`)).corpo.nome, 'alfa');
});

test('edita mantendo o próprio CNPJ e recusa o CNPJ de outro', async () => {
  const { id } = (await pedir('POST', '/fornecedores', fornecedor())).corpo.fornecedor;
  await pedir('POST', '/fornecedores', fornecedor({ cnpj: '11.222.333/0001-81' }));
  const mesmo = await pedir('PUT', `/fornecedores/${id}`, fornecedor({ nome: 'Novo nome' }));
  assert.equal(mesmo.status, 200);
  assert.equal(mesmo.corpo.mensagem, 'Fornecedor atualizado com sucesso!');
  assert.equal(mesmo.corpo.fornecedor.nome, 'Novo nome');
  assert.equal((await pedir('PUT', `/fornecedores/${id}`, fornecedor({ cnpj: '11.222.333/0001-81' }))).status, 409);
  assert.equal((await pedir('PUT', `/fornecedores/${id}`, {})).status, 400);
});

test('exclui e depois responde 404', async () => {
  const { id } = (await pedir('POST', '/fornecedores', fornecedor())).corpo.fornecedor;
  const r = await pedir('DELETE', `/fornecedores/${id}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { mensagem: 'Fornecedor excluído com sucesso!' });
  for (const metodo of ['GET', 'PUT', 'DELETE']) {
    const depois = await pedir(metodo, `/fornecedores/${id}`, metodo === 'PUT' ? fornecedor() : undefined);
    assert.equal(depois.status, 404, metodo);
    assert.deepEqual(depois.corpo, { mensagem: 'Fornecedor não encontrado.' });
  }
});

test('a ordem alfabética respeita os acentos', async () => {
  await pedir('POST', '/fornecedores', fornecedor({ nome: 'Zeta' }));
  await pedir('POST', '/fornecedores', fornecedor({ nome: 'Águas do Sul', cnpj: '11.222.333/0001-81' }));
  await pedir('POST', '/fornecedores', fornecedor({ nome: 'Bebidas Já', cnpj: '00.000.000/0001-91' }));
  assert.deepEqual((await pedir('GET', '/fornecedores')).corpo.map((f) => f.nome), ['Águas do Sul', 'Bebidas Já', 'Zeta']);
});

test('recusa telefone com ramal ou código do país, em vez de gravar outro número', async () => {
  for (const telefone of ['(61) 3333-4444 ramal 2', '+55 (61) 3333-4444']) {
    const r = await pedir('POST', '/fornecedores', fornecedor({ telefone }));
    assert.equal(r.status, 400, telefone);
    assert.deepEqual(r.corpo.erros, { telefone: 'Telefone inválido. Informe DDD e número.' });
  }
});
