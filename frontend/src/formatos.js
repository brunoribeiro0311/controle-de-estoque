// Troca os zeros do modelo pelos caracteres e só escreve um separador quando há algo depois dele.
function aplicarModelo(caracteres, modelo) {
  let resultado = '';
  let usados = 0;
  for (const simbolo of modelo) {
    if (usados === caracteres.length) break;
    resultado += simbolo === '0' ? caracteres[usados++] : simbolo;
  }
  return resultado;
}

export function formatarCnpj(texto) {
  const caracteres = texto.toUpperCase().replace(/[^0-9A-Z]/g, '');
  return caracteres.length > 14 ? texto : aplicarModelo(caracteres, '00.000.000/0000-00');
}

export function formatarTelefone(texto) {
  const digitos = texto.replace(/\D/g, '');
  if (/[^\d\s().-]/.test(texto) || digitos.length > 11) return texto;
  if (digitos.startsWith('0800')) return aplicarModelo(digitos, '0000 000 0000');
  return aplicarModelo(digitos, digitos.length === 11 ? '(00) 00000-0000' : '(00) 0000-0000');
}

// 1234 | 1234,56 | 1.234 | 1.234,56
const NUMERO_BRASILEIRO = /^\d+(,\d+)?$|^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/;

export function numeroParaApi(texto) {
  const valor = texto.replace('R$', '').trim();
  return NUMERO_BRASILEIRO.test(valor) ? valor.replaceAll('.', '').replace(',', '.') : valor;
}

export function precoParaTela(numero) {
  return numero === null ? '' : numero.toFixed(2).replace('.', ',');
}

export function formatarPreco(numero) {
  return numero === null ? '' : numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatarData(data) {
  return data === null ? '' : data.split('-').reverse().join('/');
}
