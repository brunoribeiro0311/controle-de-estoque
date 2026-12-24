const banco = require('../banco');
const imagens = require('../imagens');
const { validarProduto } = require('../regras/produto');

function validarPedido(req) {
  const { dados, erros } = validarProduto(req.body);
  const tipo = req.file ? imagens.tipoDaImagem(req.file.buffer) : null;
  if (req.file && !tipo) erros.imagem = 'A imagem deve ser JPG, PNG ou WebP.';
  return { dados, erros, tipo };
}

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
  const { dados, erros, tipo } = validarPedido(req);
  if (Object.keys(erros).length > 0) return responderInvalido(res, erros);
  if (codigoRepetido(dados.codigoBarras)) return responderRepetido(res);

  const imagem = tipo ? imagens.guardar(req.file.buffer, tipo) : null;
  const produto = banco.prepare(`
    INSERT INTO produtos (nome, codigoBarras, descricao, preco, quantidade, categoria, dataValidade, imagem)
    VALUES (:nome, :codigoBarras, :descricao, :preco, :quantidade, :categoria, :dataValidade, :imagem)
    RETURNING *
  `).get({ ...dados, imagem });
  res.status(201).json({ mensagem: 'Produto cadastrado com sucesso!', produto });
}

function editar(req, res) {
  const atual = buscar(req.params.id);
  if (!atual) return responderNaoEncontrado(res);
  const { dados, erros, tipo } = validarPedido(req);
  if (Object.keys(erros).length > 0) return responderInvalido(res, erros);
  if (codigoRepetido(dados.codigoBarras, atual.id)) return responderRepetido(res);

  const imagem = tipo ? imagens.guardar(req.file.buffer, tipo) : atual.imagem;
  const produto = banco.prepare(`
    UPDATE produtos
    SET nome = :nome, codigoBarras = :codigoBarras, descricao = :descricao, preco = :preco,
        quantidade = :quantidade, categoria = :categoria, dataValidade = :dataValidade, imagem = :imagem
    WHERE id = :id
    RETURNING *
  `).get({ ...dados, imagem, id: atual.id });
  if (atual.imagem && atual.imagem !== imagem) imagens.apagar(atual.imagem);
  res.json({ mensagem: 'Produto atualizado com sucesso!', produto });
}

function excluir(req, res) {
  const produto = buscar(req.params.id);
  if (!produto) return responderNaoEncontrado(res);
  banco.prepare('DELETE FROM produtos WHERE id = ?').run(produto.id);
  if (produto.imagem) imagens.apagar(produto.imagem);
  res.json({ mensagem: 'Produto excluído com sucesso!' });
}

module.exports = { listar, mostrar, cadastrar, editar, excluir };
