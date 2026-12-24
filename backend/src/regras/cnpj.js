const { texto } = require('./texto');

function limparCnpj(valor) {
  return texto(valor).toUpperCase().replace(/[.\-/\s]/g, '');
}

// Regra da Receita: cada caractere vale o código ASCII menos 48 ('0' = 0, 'A' = 17).
// Os pesos vão de 2 a 9, da direita para a esquerda, e recomeçam em 2.
function digito(base) {
  const soma = [...base].reverse().reduce((total, c, i) => total + (c.charCodeAt(0) - 48) * (2 + (i % 8)), 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

function cnpjValido(cnpj) {
  const formatoCerto = /^[0-9A-Z]{12}\d{2}$/.test(cnpj);
  const todosIguais = /^(.)\1+$/.test(cnpj);
  if (!formatoCerto || todosIguais) return false;
  return cnpj.endsWith(`${digito(cnpj.slice(0, 12))}${digito(cnpj.slice(0, 13))}`);
}

module.exports = { limparCnpj, cnpjValido };
