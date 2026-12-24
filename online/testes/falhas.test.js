import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bindings } from 'cf/config';
import { criarSessao } from '../src/senha.js';
import { abrirCom, SENHA } from './apoio.js';

test('sem senha definida, nada abre', async (t) => {
  const pedir = await abrirCom(t, { SENHA: bindings.text('') });
  for (const caminho of ['/', '/api/produtos']) {
    const resposta = await pedir(caminho, { headers: { cookie: '__Host-sessao=x' } });
    assert.equal(resposta.status, 503, caminho);
    assert.match(await resposta.text(), /Falta definir a senha deste site\./);
  }
});

test('se a API cair, a resposta explica', async (t) => {
  const quebrado = `
    import { DurableObject } from 'cloudflare:workers';
    export class Estoque extends DurableObject {
      fetch() { throw new Error('queda de teste'); }
      tentarSenha() { throw new Error('queda de teste'); }
    }
    export default {};
  `;
  const pedir = await abrirCom(
    t,
    { SENHA: bindings.text(SENHA), ESTOQUE: bindings.durableObject({ worker: 'quebrado', exportName: 'Estoque' }) },
    {
      miniflareConfig: {
        name: 'quebrado',
        compatibilityDate: '2026-12-17',
        exports: { Estoque: { type: 'durable-object', storage: 'sqlite' } },
        manifest: { mainModule: 'index.js', modules: { 'index.js': { type: 'esm', contents: quebrado } } },
      },
    },
  );
  const texto = 'O site está reiniciando. Espere um instante e tente de novo.';

  const api = await pedir('/api/produtos', { headers: { cookie: `__Host-sessao=${criarSessao(SENHA)}` } });
  assert.equal(api.status, 503);
  assert.deepEqual(await api.json(), { mensagem: texto });

  const entrada = await pedir('/', { method: 'POST', body: new URLSearchParams({ senha: SENHA }) });
  assert.equal(entrada.status, 503);
  const pagina = await entrada.text();
  assert.match(pagina, /type="password"/);
  assert.ok(pagina.includes(texto));
});
