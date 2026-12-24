const banco = require('../banco');
const { texto } = require('../regras/texto');

function buscarProduto(id) {
  return banco.prepare('SELECT id FROM produtos WHERE id = ?').get(id);
}

function buscarFornecedor(id) {
  return banco.prepare('SELECT id FROM fornecedores WHERE id = ?').get(id);
}

function responderProdutoNaoEncontrado(res) {
  res.status(404).json({ mensagem: 'Produto não encontrado.' });
}

function responderFornecedorNaoEncontrado(res) {
  res.status(404).json({ mensagem: 'Fornecedor não encontrado.' });
}

function fornecedoresDoProduto(req, res) {
  const produto = buscarProduto(req.params.id);
  if (!produto) return responderProdutoNaoEncontrado(res);
  res.json(banco.prepare(`
    SELECT fornecedores.* FROM fornecedores
    JOIN produto_fornecedor ON produto_fornecedor.fornecedorId = fornecedores.id
    WHERE produto_fornecedor.produtoId = ?
    ORDER BY fornecedores.nome COLLATE NOCASE
  `).all(produto.id));
}

function produtosDoFornecedor(req, res) {
  const fornecedor = buscarFornecedor(req.params.id);
  if (!fornecedor) return responderFornecedorNaoEncontrado(res);
  res.json(banco.prepare(`
    SELECT produtos.* FROM produtos
    JOIN produto_fornecedor ON produto_fornecedor.produtoId = produtos.id
    WHERE produto_fornecedor.fornecedorId = ?
    ORDER BY produtos.nome COLLATE NOCASE
  `).all(fornecedor.id));
}

function associar(req, res) {
  const produto = buscarProduto(req.params.id);
  if (!produto) return responderProdutoNaoEncontrado(res);

  const fornecedorId = texto(req.body?.fornecedorId);
  if (!fornecedorId) {
    return res.status(400).json({
      mensagem: 'Verifique os campos informados.',
      erros: { fornecedorId: 'Selecione um fornecedor.' },
    });
  }
  const fornecedor = buscarFornecedor(fornecedorId);
  if (!fornecedor) return responderFornecedorNaoEncontrado(res);

  // OR IGNORE não grava quando o par já existe; changes conta as linhas gravadas.
  const { changes } = banco
    .prepare('INSERT OR IGNORE INTO produto_fornecedor (produtoId, fornecedorId) VALUES (?, ?)')
    .run(produto.id, fornecedor.id);
  if (changes === 0) return res.status(409).json({ mensagem: 'Fornecedor já está associado a este produto!' });
  res.status(201).json({ mensagem: 'Fornecedor associado com sucesso ao produto!' });
}

function desassociar(req, res) {
  const { changes } = banco
    .prepare('DELETE FROM produto_fornecedor WHERE produtoId = ? AND fornecedorId = ?')
    .run(req.params.id, req.params.fornecedorId);
  if (changes === 0) return res.status(404).json({ mensagem: 'Fornecedor não está associado a este produto.' });
  res.json({ mensagem: 'Fornecedor desassociado com sucesso!' });
}

module.exports = { fornecedoresDoProduto, produtosDoFornecedor, associar, desassociar };
