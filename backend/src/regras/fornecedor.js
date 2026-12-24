const { texto } = require('./texto');
const { limparCnpj, cnpjValido } = require('./cnpj');

function validarFornecedor(corpo) {
  const campos = corpo ?? {};
  const erros = {};
  const dados = {
    nome: texto(campos.nome),
    cnpj: limparCnpj(campos.cnpj),
    endereco: texto(campos.endereco),
    telefone: texto(campos.telefone),
    email: texto(campos.email),
    contato: texto(campos.contato),
  };

  if (!dados.nome) erros.nome = 'Informe o nome da empresa.';

  if (!dados.cnpj) erros.cnpj = 'Informe o CNPJ.';
  else if (!cnpjValido(dados.cnpj)) erros.cnpj = 'CNPJ inválido.';

  if (!dados.endereco) erros.endereco = 'Informe o endereço.';

  if (!dados.telefone) erros.telefone = 'Informe o telefone.';
  dados.telefone = dados.telefone.replace(/\D/g, '');
  if (!erros.telefone && !/^\d{10,11}$/.test(dados.telefone)) {
    erros.telefone = 'Telefone inválido. Informe DDD e número.';
  }

  if (!dados.email) erros.email = 'Informe o e-mail.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) erros.email = 'E-mail inválido.';

  if (!dados.contato) erros.contato = 'Informe o contato principal.';

  return { dados, erros };
}

module.exports = { validarFornecedor };
