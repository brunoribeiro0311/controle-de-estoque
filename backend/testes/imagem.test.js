const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { iniciar, parar, pedir, limparBanco, produto, formulario, arquivosGuardados, PNG } = require('./apoio');
const { tipoDaImagem } = require('../src/imagens');

before(iniciar);
after(parar);
beforeEach(limparBanco);

test('cadastra pelo formulário e publica a imagem', async () => {
  const r = await pedir('POST', '/produtos', formulario(produto(), PNG));
  assert.equal(r.status, 201);
  assert.match(r.corpo.produto.imagem, /^\/uploads\/[0-9a-f-]{36}\.png$/);
  assert.equal(r.corpo.produto.preco, 19.9);
  const imagem = await pedir('GET', r.corpo.produto.imagem);
  assert.equal(imagem.status, 200);
  assert.equal(imagem.cabecalhos.get('content-type'), 'image/png');
});

test('reconhece a imagem pelo conteúdo, não pelo nome', () => {
  assert.equal(tipoDaImagem(PNG), 'png');
  assert.equal(tipoDaImagem(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'jpg');
  assert.equal(tipoDaImagem(Buffer.from('RIFF0000WEBPVP8 ')), 'webp');
  assert.equal(tipoDaImagem(Buffer.from('não sou imagem')), null);
  assert.equal(tipoDaImagem(Buffer.alloc(0)), null);
});

test('recusa arquivo que não é imagem e arquivo grande demais', async () => {
  const texto = await pedir('POST', '/produtos', formulario(produto(), Buffer.from('não sou imagem')));
  assert.equal(texto.status, 400);
  assert.deepEqual(texto.corpo.erros, { imagem: 'A imagem deve ser JPG, PNG ou WebP.' });
  const grande = await pedir('POST', '/produtos', formulario(produto(), Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)])));
  assert.equal(grande.status, 400);
  assert.deepEqual(grande.corpo, { mensagem: 'Verifique os campos informados.', erros: { imagem: 'A imagem deve ter no máximo 5 MB.' } });
});

test('cadastro recusado não deixa imagem na pasta', async () => {
  await pedir('POST', '/produtos', produto());
  assert.equal((await pedir('POST', '/produtos', formulario(produto({ nome: '' }), PNG))).status, 400);
  assert.equal((await pedir('POST', '/produtos', formulario(produto(), PNG))).status, 409);
  assert.deepEqual(await arquivosGuardados(), []);
});

test('editar sem imagem mantém a atual; com imagem nova, apaga a antiga', async () => {
  const { id, imagem } = (await pedir('POST', '/produtos', formulario(produto(), PNG))).corpo.produto;
  assert.equal((await pedir('PUT', `/produtos/${id}`, produto())).corpo.produto.imagem, imagem);
  assert.deepEqual(await arquivosGuardados(), [path.basename(imagem)]);
  const nova = (await pedir('PUT', `/produtos/${id}`, formulario(produto(), PNG))).corpo.produto.imagem;
  assert.notEqual(nova, imagem);
  assert.deepEqual(await arquivosGuardados(), [path.basename(nova)]);
});

test('formulário malformado responde 400', async () => {
  const cabecalhos = { 'content-type': 'multipart/form-data' };
  const r = await pedir('POST', '/produtos', 'qualquer coisa', cabecalhos);
  assert.equal(r.status, 400);
  assert.deepEqual(r.corpo, { mensagem: 'Não foi possível ler os dados enviados.' });
  const cortado = await pedir('POST', '/produtos', '--X\r\nContent-Disposition: form-data; name="nome"\r\n\r\nabc', {
    'content-type': 'multipart/form-data; boundary=X',
  });
  assert.equal(cortado.status, 400);
});

test('removerImagem tira a imagem do produto e apaga o arquivo', async () => {
  const { id } = (await pedir('POST', '/produtos', formulario(produto(), PNG))).corpo.produto;
  for (const corpo of [formulario({ ...produto(), removerImagem: true }), { ...produto(), removerImagem: true }]) {
    await pedir('PUT', `/produtos/${id}`, formulario(produto(), PNG));
    const r = await pedir('PUT', `/produtos/${id}`, corpo);
    assert.equal(r.status, 200);
    assert.equal(r.corpo.produto.imagem, null);
    assert.deepEqual(await arquivosGuardados(), []);
  }
});

test('com removerImagem e uma imagem nova, vale a nova', async () => {
  const { id } = (await pedir('POST', '/produtos', formulario(produto(), PNG))).corpo.produto;
  const { imagem } = (await pedir('PUT', `/produtos/${id}`, formulario({ ...produto(), removerImagem: true }, PNG))).corpo.produto;
  assert.deepEqual(await arquivosGuardados(), [path.basename(imagem)]);
});
