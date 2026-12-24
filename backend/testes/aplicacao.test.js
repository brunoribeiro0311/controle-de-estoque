const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { spawn } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const { iniciar, parar, pedir, fornecedor } = require('./apoio');

before(iniciar);
after(parar);

async function executarApp(porta) {
  const processo = spawn(process.execPath, ['app.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORTA: String(porta) },
    timeout: 10000,
  });
  let saida = '';
  let erro = '';
  processo.stdout.on('data', (parte) => { saida += parte; });
  processo.stderr.on('data', (parte) => { erro += parte; });
  const [codigo] = await once(processo, 'close');
  return { codigo, saida, erro };
}

async function portaLivre() {
  const servidor = http.createServer().listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  const { port } = servidor.address();
  servidor.close();
  await once(servidor, 'close');
  return port;
}

// Deixa `node app.js` rodando até o fim do teste e devolve a porta.
async function abrirApp(t, ambiente = {}) {
  const porta = await portaLivre();
  const processo = spawn(process.execPath, ['app.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, ...ambiente, PORTA: String(porta) },
  });
  t.after(async () => {
    processo.kill();
    await once(processo, 'close');
  });
  await once(processo.stdout, 'data', { signal: AbortSignal.timeout(5000) });
  return porta;
}

test('GET / confirma que a API está no ar', async () => {
  const r = await pedir('GET', '/');
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { mensagem: 'API de controle de estoque no ar.' });
});

test('endereço inexistente responde 404', async () => {
  const r = await pedir('GET', '/nao-existe');
  assert.equal(r.status, 404);
  assert.deepEqual(r.corpo, { mensagem: 'Endereço não encontrado.' });
});

test('JSON malformado responde 400', async () => {
  const r = await pedir('POST', '/', '{"nome":');
  assert.equal(r.status, 400);
  assert.deepEqual(r.corpo, { mensagem: 'Não foi possível ler os dados enviados.' });
});

test('as telas, em outra porta deste computador, podem usar a API', async () => {
  for (const origin of ['http://localhost:5173', 'http://127.0.0.1:4173']) {
    const r = await pedir('OPTIONS', '/produtos', undefined, { origin, 'access-control-request-method': 'DELETE' });
    assert.equal(r.status, 204);
    assert.equal(r.cabecalhos.get('access-control-allow-origin'), origin);
    assert.match(r.cabecalhos.get('access-control-allow-methods'), /PUT.*DELETE/);
  }
});

test('outro site aberto no navegador não consegue usar a API', async () => {
  for (const origin of ['https://exemplo.com.br', 'http://localhost.exemplo.com.br', 'null']) {
    const r = await pedir('POST', '/fornecedores', fornecedor(), { 'content-type': 'application/json', origin });
    assert.equal(r.status, 403, origin);
    assert.deepEqual(r.corpo, { mensagem: 'Este site não pode usar a API.' });
  }
  assert.deepEqual((await pedir('GET', '/fornecedores')).corpo, []);
});

test('o navegador não guarda os dados, que mudam a toda hora', async () => {
  for (const [metodo, caminho] of [['GET', '/fornecedores'], ['GET', '/produtos'], ['GET', '/produtos/999']]) {
    assert.equal((await pedir(metodo, caminho)).cabecalhos.get('cache-control'), 'no-store', caminho);
  }
});

test('app.js não diz que está rodando quando a porta está ocupada', async () => {
  const ocupada = http.createServer().listen(0, '127.0.0.1');
  await once(ocupada, 'listening');
  const { port } = ocupada.address();
  const r = await executarApp(port); // roda `node app.js` com PORTA=port até terminar
  ocupada.close();
  assert.equal(r.codigo, 1);
  assert.match(r.erro, new RegExp(`porta ${port}`));
  assert.doesNotMatch(r.saida, /rodando/);
});

test('app.js atende só ao próprio computador', async (t) => {
  const porta = await abrirApp(t);
  assert.equal((await fetch(`http://localhost:${porta}/`)).status, 200);
  const rede = Object.values(os.networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal);
  if (!rede) return t.skip('computador sem rede');
  await assert.rejects(fetch(`http://${rede.address}:${porta}/`));
});

test('espera quando outro programa ocupa o banco por um instante', async (t) => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'estoque-banco-'));
  const porta = await abrirApp(t, { BANCO: path.join(pasta, 'estoque.db') });
  // Ele também espera: o COMMIT não acontece no instante em que a API tenta usar o banco.
  const outroPrograma = new DatabaseSync(path.join(pasta, 'estoque.db'), { timeout: 2000 });
  t.after(() => {
    outroPrograma.close();
    fs.rmSync(pasta, { recursive: true, force: true });
  });
  outroPrograma.exec('BEGIN IMMEDIATE');
  setTimeout(() => outroPrograma.exec('COMMIT'), 300);
  const r = await fetch(`http://localhost:${porta}/fornecedores`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(fornecedor()),
  });
  assert.equal(r.status, 201);
});
