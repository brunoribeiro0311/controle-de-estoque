const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { once } = require('node:events');
const { spawn } = require('node:child_process');
const { iniciar, parar, pedir } = require('./apoio');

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

test('o frontend, em outra porta, pode chamar a API', async () => {
  const r = await pedir('OPTIONS', '/');
  assert.equal(r.cabecalhos.get('access-control-allow-origin'), '*');
  assert.match(r.cabecalhos.get('access-control-allow-methods'), /PUT.*DELETE/);
});

test('app.js não diz que está rodando quando a porta está ocupada', async () => {
  const ocupada = http.createServer().listen(0);
  await once(ocupada, 'listening');
  const { port } = ocupada.address();
  const r = await executarApp(port); // roda `node app.js` com PORTA=port até terminar
  ocupada.close();
  assert.equal(r.codigo, 1);
  assert.match(r.erro, new RegExp(`porta ${port}`));
  assert.doesNotMatch(r.saida, /rodando/);
});
