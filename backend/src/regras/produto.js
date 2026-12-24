const { texto } = require('./texto');

// O JavaScript transforma 30 de fevereiro em 2 de março; por isso a data precisa voltar igual.
function dataValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(valor);
}

function validarProduto(corpo) {
  const campos = corpo ?? {};
  const erros = {};
  const nome = texto(campos.nome);
  const codigoBarras = texto(campos.codigoBarras);
  const descricao = texto(campos.descricao);
  const preco = texto(campos.preco);
  const quantidade = texto(campos.quantidade);
  const categoria = texto(campos.categoria);
  const dataValidade = texto(campos.dataValidade);

  if (!nome) erros.nome = 'Informe o nome do produto.';
  if (codigoBarras && !/^\d+$/.test(codigoBarras)) erros.codigoBarras = 'Código de barras deve ter só números.';
  if (!descricao) erros.descricao = 'Informe a descrição.';
  if (preco && !/^\d{1,9}(\.\d{1,2})?$/.test(preco)) {
    erros.preco = 'Preço inválido. Use um valor a partir de zero, com até duas casas decimais.';
  }
  if (quantidade && !/^\d{1,9}$/.test(quantidade)) {
    erros.quantidade = 'Quantidade inválida. Use um número inteiro a partir de zero.';
  }
  if (!categoria) erros.categoria = 'Informe a categoria.';
  if (dataValidade && !dataValida(dataValidade)) erros.dataValidade = 'Data de validade inválida.';

  const dados = {
    nome,
    codigoBarras: codigoBarras || null,
    descricao,
    preco: preco ? Number(preco) : null,
    quantidade: Number(quantidade),
    categoria,
    dataValidade: dataValidade || null,
  };
  return { dados, erros };
}

module.exports = { validarProduto };
