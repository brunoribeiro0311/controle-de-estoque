const arquivos = require('../arquivos');
const banco = require('../banco');
const imagens = require('../imagens');
const { validarProduto } = require('../regras/produto');
const { porNome } = require('../regras/texto');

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

// Se o banco falhar, a imagem que acabou de ser guardada não pode ficar esquecida.
function gravar(sql, valores, imagemNova) {
  try {
    return banco.prepare(sql).get(valores);
  } catch (erro) {
    if (imagemNova) arquivos.apagar(imagemNova);
    throw erro;
  }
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
  res.json(banco.prepare('SELECT * FROM produtos').all().sort(porNome));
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

  const imagem = tipo ? arquivos.guardar(req.file.buffer, tipo) : null;
  const produto = gravar(`
    INSERT INTO produtos (nome, codigoBarras, descricao, preco, quantidade, categoria, dataValidade, imagem)
    VALUES (:nome, :codigoBarras, :descricao, :preco, :quantidade, :categoria, :dataValidade, :imagem)
    RETURNING *
  `, { ...dados, imagem }, imagem);
  res.status(201).json({ mensagem: 'Produto cadastrado com sucesso!', produto });
}

function editar(req, res) {
  const atual = buscar(req.params.id);
  if (!atual) return responderNaoEncontrado(res);
  const { dados, erros, tipo } = validarPedido(req);
  if (Object.keys(erros).length > 0) return responderInvalido(res, erros);
  if (codigoRepetido(dados.codigoBarras, atual.id)) return responderRepetido(res);

  const imagemNova = tipo ? arquivos.guardar(req.file.buffer, tipo) : null;
  const remover = String(req.body.removerImagem) === 'true'; // no formulário, tudo chega como texto
  const imagem = imagemNova ?? (remover ? null : atual.imagem);
  const produto = gravar(`
    UPDATE produtos
    SET nome = :nome, codigoBarras = :codigoBarras, descricao = :descricao, preco = :preco,
        quantidade = :quantidade, categoria = :categoria, dataValidade = :dataValidade, imagem = :imagem
    WHERE id = :id
    RETURNING *
  `, { ...dados, imagem, id: atual.id }, imagemNova);
  if (atual.imagem && atual.imagem !== imagem) arquivos.apagar(atual.imagem);
  res.json({ mensagem: 'Produto atualizado com sucesso!', produto });
}

function excluir(req, res) {
  const produto = buscar(req.params.id);
  if (!produto) return responderNaoEncontrado(res);
  banco.prepare('DELETE FROM produtos WHERE id = ?').run(produto.id);
  if (produto.imagem) arquivos.apagar(produto.imagem);
  res.json({ mensagem: 'Produto excluído com sucesso!' });
}

module.exports = { listar, mostrar, cadastrar, editar, excluir };
