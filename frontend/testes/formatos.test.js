import { expect, test } from 'vitest';
import {
  formatarCnpj, formatarData, formatarPreco, formatarTelefone, numeroParaApi, precoParaTela,
} from '../src/formatos.js';

test('o CNPJ ganha pontuação enquanto é digitado', () => {
  expect(formatarCnpj('12')).toBe('12');
  expect(formatarCnpj('123')).toBe('12.3');
  expect(formatarCnpj('12345678000195')).toBe('12.345.678/0001-95');
  expect(formatarCnpj('12.345.678/0001-95')).toBe('12.345.678/0001-95');
  expect(formatarCnpj('12abc34501de35')).toBe('12.ABC.345/01DE-35');
});

test('o telefone aceita fixo, celular e 0800', () => {
  expect(formatarTelefone('6')).toBe('(6');
  expect(formatarTelefone('613')).toBe('(61) 3');
  expect(formatarTelefone('6133334444')).toBe('(61) 3333-4444');
  expect(formatarTelefone('(61) 3333-44445')).toBe('(61) 33334-4445');
  expect(formatarTelefone('08001234567')).toBe('0800 123 4567');
  expect(formatarTelefone('')).toBe('');
});

test('o que não cabe no formato fica como foi digitado, para a API recusar', () => {
  expect(formatarCnpj('123456780001955')).toBe('123456780001955');
  expect(formatarTelefone('(61) 3333-4444 ramal 2')).toBe('(61) 3333-4444 ramal 2');
  expect(formatarTelefone('+55 61 3333-4444')).toBe('+55 61 3333-4444');
});

test('o número digitado em português vai para a API com ponto', () => {
  expect(numeroParaApi('19,90')).toBe('19.90');
  expect(numeroParaApi('R$ 1.234,56')).toBe('1234.56');
  expect(numeroParaApi('19.90')).toBe('19.90');
  expect(numeroParaApi('1.234')).toBe('1234');
  expect(numeroParaApi('')).toBe('');
  expect(numeroParaApi('abc')).toBe('abc');
  // Fora do formato brasileiro, não adivinha: a API recusa.
  expect(numeroParaApi('1.23,45')).toBe('1.23,45');
  expect(numeroParaApi('0.500')).toBe('0.500');
  expect(numeroParaApi('19 90')).toBe('19 90');
});

test('preço e data aparecem no formato brasileiro', () => {
  expect(precoParaTela(1234.5)).toBe('1234,50');
  expect(precoParaTela(0)).toBe('0,00');
  expect(precoParaTela(null)).toBe('');
  expect(formatarPreco(1234.5)).toBe('R$\u00a01.234,50');
  expect(formatarPreco(null)).toBe('');
  expect(formatarData('2027-06-30')).toBe('30/06/2027');
  expect(formatarData(null)).toBe('');
});
