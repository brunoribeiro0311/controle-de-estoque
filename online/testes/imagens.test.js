import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { abrir, apagar, guardar } from '../src/arquivos.js';
import { conectar } from '../src/banco.js';
import { abrirPagina, arquivosGuardados, consultar, formulario, iniciar, limparBanco, parar, pedir, PNG, produto } from './apoio.js';

const GRANDE = Buffer.alloc(3 * 1024 * 1024, 7);

before(iniciar);
after(parar);
beforeEach(limparBanco);

test('uma foto de 5 MB volta igual e fica guardada no navegador', async () => {
  const foto = Buffer.concat([PNG, randomBytes(5 * 1024 * 1024 - PNG.length)]);
  const { imagem } = (await pedir('POST', '/produtos', formulario(produto(), foto))).corpo.produto;
  const resposta = await abrirPagina(`/api${imagem}`, { dentro: true });
  assert.equal(resposta.status, 200);
  assert.equal(resposta.headers.get('content-type'), 'image/png');
  assert.match(resposta.headers.get('cache-control'), /^private, max-age=\d+, immutable$/);
  assert.ok(Buffer.from(await resposta.arrayBuffer()).equals(foto));
});

test('se o banco não gravar, a imagem nova não fica guardada e a atual continua', async (t) => {
  const { id, imagem } = (await pedir('POST', '/produtos', formulario(produto(), PNG))).corpo.produto;
  for (const acao of ['INSERT', 'UPDATE']) {
    await consultar(`CREATE TRIGGER falha_${acao} BEFORE ${acao} ON produtos BEGIN SELECT RAISE(ABORT, 'falha de teste'); END`);
    t.after(() => consultar(`DROP TRIGGER falha_${acao}`));
  }
  const cadastro = await pedir('POST', '/produtos', formulario(produto({ codigoBarras: '111' }), PNG));
  const edicao = await pedir('PUT', `/produtos/${id}`, formulario(produto(), PNG));
  assert.deepEqual([cadastro.status, edicao.status], [500, 500]);
  assert.deepEqual(await arquivosGuardados(), [path.basename(imagem)]);
});

test('a imagem é lida do banco aos poucos, no ritmo de quem recebe', async () => {
  const uso = usarBancoNaMemoria();
  const leitor = abrir(guardar(GRANDE, 'png')).body.getReader();
  await leitor.read();
  assert.ok(uso.partes <= 2, `leu ${uso.partes} partes de uma vez`);
});

test('uma imagem excluída durante o envio não chega pela metade como se estivesse inteira', async () => {
  usarBancoNaMemoria();
  const imagem = guardar(GRANDE, 'png');
  const resposta = abrir(imagem);
  apagar(imagem);
  await assert.rejects(resposta.arrayBuffer(), /excluída/);
});

// No lugar do banco da Cloudflare, para contar as leituras e mexer nele no meio de uma.
function usarBancoNaMemoria() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('CREATE TABLE imagens (nome TEXT PRIMARY KEY, conteudo BLOB NOT NULL) STRICT');
  const uso = { partes: 0 };
  conectar({
    sql: {
      exec(comando, ...valores) {
        if (comando.includes('substr')) uso.partes += 1;
        const linhas = sqlite.prepare(comando).all(...valores);
        return { toArray: () => linhas, one: () => linhas[0] };
      },
    },
  });
  return uso;
}
