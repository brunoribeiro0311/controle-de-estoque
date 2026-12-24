import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bindings } from 'cf/config';
import configurar from '../cloudflare.config.ts';
import { abrirCom, fornecedor } from './apoio.js';

test('só a cópia de avaliação dispensa a senha', () => {
  const publicado = (mode) => configurar({ mode, isPreview: false }).worker;
  for (const mode of ['production', 'development', undefined]) {
    const { name, env } = publicado(mode);
    assert.equal(name, 'controle-de-estoque', mode);
    assert.equal(env.ABERTA.value, 'não', mode);
    assert.equal(env.SENHA.type, 'secret', mode);
  }

  const { name, env } = publicado('avaliacao');
  assert.equal(name, 'estoque-avaliacao');
  assert.equal(env.ABERTA.value, 'sim');
  assert.equal(env.SENHA, undefined);
  assert.equal(env.ESTOQUE.worker, 'estoque-avaliacao'); // dados próprios
});

test('a cópia de avaliação abre a API e as telas sem senha', async (t) => {
  const pedir = await abrirCom(t, { SENHA: bindings.text(''), ABERTA: bindings.text('sim') });

  const cadastro = await pedir('/api/fornecedores', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(fornecedor()),
  });
  assert.equal(cadastro.status, 201);
  const lista = await (await pedir('/api/fornecedores')).json();
  assert.deepEqual(lista.map(({ nome }) => nome), [fornecedor().nome]);

  const tela = await pedir('/produtos');
  assert.equal(tela.status, 200);
  assert.match(await tela.text(), /id="root"/);
});

test('na cópia de avaliação, um envio sem /api no endereço não parece ter dado certo', async (t) => {
  const pedir = await abrirCom(t, { SENHA: bindings.text(''), ABERTA: bindings.text('sim') });
  for (const [method, caminho] of [['POST', '/fornecedores'], ['PUT', '/produtos/1'], ['DELETE', '/produtos/1']]) {
    const resposta = await pedir(caminho, { method });
    assert.equal(resposta.status, 404, method);
    assert.deepEqual(await resposta.json(), { mensagem: 'Endereço não encontrado. Os serviços começam com /api.' });
  }
});
