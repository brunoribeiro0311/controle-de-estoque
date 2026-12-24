const banco = require('../banco');
const { validarProduto } = require('../regras/produto');

function buscar(id) {
  return banco.prepare('SELECT * FROM produtos WHERE id = ?').get(id);
}

// Sem código de barras não há repetição: no SQL, NULL nunca é igual a NULL.
function codigoRepetido(codigoBarras, idIgnorado = 0) {
  return Boolean(banco.prepare('SELECT id FROM produtos WHERE codigoBarras = ? AND id <> ?').get(codigoBarras, idIgnorado));
}

function responderNaoEncontrado(res) {
  res.status(404).json({ mensagem: 'Produto não encontrado.' });
}

function responderInvalido(res, erros) {
  res.status(400).json({ mensagem: 'Verifique os campos informados.', erros });
}

function responderRepetido(res) {
  res.status(409).json({ mensagem: 'Produto com este código de barras já está cadastrado!' });
}

function listar(req, res) {
  res.json(banco.prepare('SELECT * FROM produtos ORDER BY nome COLLATE NOCASE').all());
}

function mostrar(req, res) {
  const produto = buscar(req.params.id);
  if (!produto) return responderNaoEncontrado(res);
  res.json(produto);
}

function cadastrar(req, res) {
  const { dados, erros } = validarProduto(req.body);
  if (Object.keys(erros).length > 0) return responderInvalido(res, erros);
  if (codigoRepetido(dados.codigoBarras)) return responderRepetido(res);

  const produto = banco.prepare(`
    INSERT INTO produtos (nome, codigoBarras, descricao, preco, quantidade, categoria, dataValidade)
    VALUES (:nome, :codigoBarras, :descricao, :preco, :quantidade, :categoria, :dataValidade)
    RETURNING *
  `).get(dados);
  res.status(201).json({ mensagem: 'Produto cadastrado com sucesso!', produto });
}

function editar(req, res) {
  const atual = buscar(req.params.id);
  if (!atual) return responderNaoEncontrado(res);
  const { dados, erros } = validarProduto(req.body);
  if (Object.keys(erros).length > 0) return responderInvalido(res, erros);
  if (codigoRepetido(dados.codigoBarras, atual.id)) return responderRepetido(res);

  const produto = banco.prepare(`
    UPDATE produtos
    SET nome = :nome, codigoBarras = :codigoBarras, descricao = :descricao, preco = :preco,
        quantidade = :quantidade, categoria = :categoria, dataValidade = :dataValidade
    WHERE id = :id
    RETURNING *
  `).get({ ...dados, id: atual.id });
  res.json({ mensagem: 'Produto atualizado com sucesso!', produto });
}

function excluir(req, res) {
  const produto = buscar(req.params.id);
  if (!produto) return responderNaoEncontrado(res);
  banco.prepare('DELETE FROM produtos WHERE id = ?').run(produto.id);
  res.json({ mensagem: 'Produto excluído com sucesso!' });
}

module.exports = { listar, mostrar, cadastrar, editar, excluir };
