import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { criarPorteiro, criarSessao, sessaoValida } from '../src/senha.js';

afterEach(() => mock.timers.reset());

test('a sessão vale por 12 horas e só para a senha com que foi criada', () => {
  mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const sessao = criarSessao('certa');
  assert.equal(sessaoValida(sessao, 'certa'), true);
  assert.equal(sessaoValida(sessao, 'outra'), false);
  mock.timers.tick(12 * 60 * 60 * 1000 - 1);
  assert.equal(sessaoValida(sessao, 'certa'), true);
  mock.timers.tick(1);
  assert.equal(sessaoValida(sessao, 'certa'), false);
});

test('sessão inventada ou alterada não vale', () => {
  const [fim, assinatura] = criarSessao('certa').split('.');
  for (const sessao of [undefined, '', 'x', fim, `${fim}.`, `.${assinatura}`, `${Number(fim) + 1}.${assinatura}`, `Infinity.${assinatura}`]) {
    assert.equal(sessaoValida(sessao, 'certa'), false, String(sessao));
  }
});

test('depois de 20 senhas erradas em um minuto, nem a certa entra até ele passar', () => {
  mock.timers.enable({ apis: ['Date'] });
  const conferir = criarPorteiro();
  for (let vez = 0; vez < 20; vez += 1) assert.equal(conferir('errada', 'certa'), 'errada');
  assert.equal(conferir('certa', 'certa'), 'esperar');
  mock.timers.tick(60 * 1000);
  assert.equal(conferir('certa', 'certa'), 'certa');
});

test('acertar a senha não gasta tentativas', () => {
  const conferir = criarPorteiro();
  for (let vez = 0; vez < 50; vez += 1) assert.equal(conferir('certa', 'certa'), 'certa');
});
