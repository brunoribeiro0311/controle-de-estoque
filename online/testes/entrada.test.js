import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { abrirNaInternet, abrirPagina, cookieDe, entrar, formulario, fornecedor, iniciar, limparBanco, parar, pedir, PNG, produto, reiniciar, SENHA } from './apoio.js';

before(iniciar);
after(parar);
beforeEach(async () => {
  await limparBanco();
  await reiniciar();
});

test('sem entrar, qualquer página mostra o pedido de senha', async () => {
  for (const caminho of ['/', '/produtos', '/index.html', '/api', '/nao-existe']) {
    const resposta = await abrirPagina(caminho);
    const pagina = await resposta.text();
    assert.equal(resposta.status, 401, caminho);
    assert.match(pagina, /type="password"/);
    assert.doesNotMatch(pagina, /id="root"/);
  }
});

test('sem entrar, um arquivo que não existe não abre as telas', async () => {
  const resposta = await abrirPagina('/assets/nao-existe.js');
  assert.equal(resposta.status, 404);
  assert.doesNotMatch(await resposta.text(), /id="root"/);
});

test('sem entrar, a API não mostra nem muda dados', async () => {
  const { id, imagem } = (await pedir('POST', '/produtos', formulario(produto(), PNG))).corpo.produto;
  const antes = (await pedir('GET', '/produtos')).corpo;
  const outro = { headers: { 'content-type': 'application/json' }, body: JSON.stringify(produto({ nome: 'Outro', codigoBarras: '111' })) };
  const tentativas = [
    ['/produtos'],
    [imagem],
    ['/produtos', { method: 'POST', ...outro }],
    [`/produtos/${id}`, { method: 'PUT', ...outro }],
    [`/produtos/${id}`, { method: 'DELETE' }],
  ];
  for (const [caminho, opcoes] of tentativas) {
    const resposta = await abrirPagina(`/api${caminho}`, opcoes);
    assert.equal(resposta.status, 401, caminho);
    assert.deepEqual(await resposta.json(), {
      mensagem: 'Sua entrada terminou. Entre de novo em outra aba e repita, ou recarregue esta página.',
    });
  }
  assert.deepEqual((await pedir('GET', '/produtos')).corpo, antes);
});

test('a senha certa abre a página pedida', async () => {
  const entrada = await entrar(SENHA, '/produtos/7?x=1');
  assert.equal(entrada.status, 303);
  assert.equal(entrada.headers.get('location'), entrada.url);
  assert.match(entrada.headers.get('set-cookie'), /^__Host-sessao=[^;]+; Path=\/; Max-Age=43200; HttpOnly; Secure; SameSite=Lax$/);

  const resposta = await abrirPagina('/produtos/7', { headers: { cookie: `outro=1; ${cookieDe(entrada)}` } });
  assert.equal(resposta.status, 200);
  assert.match(await resposta.text(), /id="root"/);
});

test('espaços em volta da senha não atrapalham', async () => {
  assert.equal((await entrar(` ${SENHA} `)).status, 303);
});

test('entrar de novo, já tendo entrado, funciona', async () => {
  assert.equal((await entrar(SENHA, '/', { dentro: true })).status, 303);
});

test('depois de entrar, ninguém é levado a outro site', async () => {
  const entrada = await entrar(SENHA, '//exemplo.com.br/x');
  assert.equal(entrada.status, 303);
  assert.equal(new URL(entrada.headers.get('location'), entrada.url).origin, new URL(entrada.url).origin);
});

test('a senha errada volta ao pedido, com o aviso', async () => {
  const resposta = await entrar('errada');
  assert.equal(resposta.status, 401);
  assert.equal(resposta.headers.get('set-cookie'), null);
  assert.match(await resposta.text(), /<p id="aviso"[^>]*>Senha incorreta\.<\/p>/);
});

test('um envio sem senha não gasta tentativas', async () => {
  for (const body of ['', new URLSearchParams({ log: 'admin', pwd: '123' }), new URLSearchParams({ senha: ' ' })]) {
    for (let vez = 0; vez < 10; vez += 1) {
      assert.equal((await abrirPagina('/wp-login.php', { method: 'POST', body })).status, 401);
    }
  }
  assert.equal((await entrar(SENHA)).status, 303);
});

test('depois de 20 senhas erradas, pede para esperar', async () => {
  for (let vez = 0; vez < 20; vez += 1) assert.equal((await entrar('errada')).status, 401);
  const resposta = await entrar(SENHA);
  assert.equal(resposta.status, 429);
  assert.match(await resposta.text(), /Muitas tentativas\. Espere um minuto e tente de novo\./);
  assert.equal((await pedir('GET', '/produtos')).status, 200);
});

test('Sair encerra a entrada no navegador', async () => {
  const resposta = await abrirPagina('/sair', { method: 'POST', dentro: true });
  assert.equal(resposta.status, 303);
  assert.equal(new URL(resposta.headers.get('location'), resposta.url).pathname, '/');
  assert.equal(resposta.headers.get('set-cookie'), '__Host-sessao=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
});

test('outro site não usa a API nem envia a senha', async () => {
  const { origin: esteSite } = new URL((await abrirPagina('/')).url);
  for (const origin of ['https://exemplo.com.br', 'null']) {
    const consulta = await pedir('GET', '/produtos', undefined, { origin });
    assert.equal(consulta.status, 403, origin);
    assert.deepEqual(consulta.corpo, { mensagem: 'Este site não pode usar a API.' });
    assert.equal((await entrar(SENHA, '/', { headers: { origin } })).status, 403, origin);
  }
  assert.equal((await pedir('GET', '/produtos', undefined, { origin: esteSite })).status, 200);
  assert.equal((await entrar(SENHA, '/', { headers: { origin: esteSite } })).status, 303);
});

test('na internet, http passa para https', async () => {
  const resposta = await abrirNaInternet('http://estoque.exemplo.com.br/produtos?x=1');
  assert.equal(resposta.status, 301);
  assert.equal(resposta.headers.get('location'), 'https://estoque.exemplo.com.br/produtos?x=1');
  assert.equal((await abrirNaInternet('https://estoque.exemplo.com.br/produtos?x=1')).status, 401);
});

test('na internet, as telas usam a API', async () => {
  const resposta = await abrirNaInternet('https://estoque.exemplo.com.br/api/fornecedores', {
    dentro: true,
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://estoque.exemplo.com.br' },
    body: JSON.stringify(fornecedor()),
  });
  assert.equal(resposta.status, 201);
});

test('as páginas saem protegidas', async () => {
  for (const [caminho, dentro] of [['/', false], ['/', true], ['/api/produtos', true]]) {
    const { headers } = await abrirPagina(caminho, { dentro });
    assert.equal(headers.get('cache-control'), 'no-store');
    assert.equal(headers.get('x-robots-tag'), 'noindex');
    assert.equal(headers.get('x-content-type-options'), 'nosniff');
    assert.match(headers.get('strict-transport-security'), /^max-age=\d+$/);
    assert.match(headers.get('content-security-policy'), /default-src 'self';.*frame-ancestors 'none'/);
  }
});

test('as telas procuram a API no próprio site', () => {
  const pasta = path.join(import.meta.dirname, '../telas/assets');
  const codigo = fs.readdirSync(pasta).map((nome) => fs.readFileSync(path.join(pasta, nome), 'utf8')).join('\n');
  assert.doesNotMatch(codigo, /localhost:3000/);
  assert.match(codigo, /\/api\b/);
});
