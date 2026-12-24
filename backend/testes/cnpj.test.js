const { test } = require('node:test');
const assert = require('node:assert/strict');
const { limparCnpj, cnpjValido } = require('../src/regras/cnpj');

test('aceita CNPJ só com números e com letras', () => {
  for (const cnpj of ['12345678000195', '11222333000181', '12ABC34501DE35', '00000000E08G12']) {
    assert.equal(cnpjValido(cnpj), true, cnpj);
  }
});

test('recusa dígito errado, repetição, tamanho errado e letra no dígito', () => {
  for (const cnpj of ['12345678000190', '12ABC34501DE53', '00000000000000', '123', '', '12345678000A95']) {
    assert.equal(cnpjValido(cnpj), false, cnpj);
  }
});

test('limpa a pontuação e padroniza as letras', () => {
  assert.equal(limparCnpj(' 12.abc.345/01de-35 '), '12ABC34501DE35');
  assert.equal(limparCnpj(['12']), '');
});
