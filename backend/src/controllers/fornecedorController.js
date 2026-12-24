const banco = require('../banco');
const { validarFornecedor } = require('../regras/fornecedor');
const { porNome } = require('../regras/texto');

function buscar(id) {
  return banco.prepare('SELECT * FROM fornecedores WHERE id = ?').get(id);
}

function cnpjRepetido(cnpj, idIgnorado = 0) {
  return Boolean(banco.prepare('SELECT id FROM fornecedores WHERE cnpj = ? AND id <> ?').get(cnpj, idIgnorado));
}

function responderNaoEncontrado(res) {
  res.status(404).json({ mensagem: 'Fornecedor não encontrado.' });
}

function responderInvalido(res, erros) {
  res.status(400).json({ mensagem: 'Verifique os campos informados.', erros });
}

function responderRepetido(res) {
  res.status(409).json({ mensagem: 'Fornecedor com esse CNPJ já está cadastrado!' });
}

function listar(req, res) {
  res.json(banco.prepare('SELECT * FROM fornecedores').all().sort(porNome));
}

function mostrar(req, res) {
  const fornecedor = buscar(req.params.id);
  if (!fornecedor) return responderNaoEncontrado(res);
  res.json(fornecedor);
}

function cadastrar(req, res) {
  const { dados, erros } = validarFornecedor(req.body);
  if (Object.keys(erros).length > 0) return responderInvalido(res, erros);
  if (cnpjRepetido(dados.cnpj)) return responderRepetido(res);

  const fornecedor = banco.prepare(`
    INSERT INTO fornecedores (nome, cnpj, endereco, telefone, email, contato)
    VALUES (:nome, :cnpj, :endereco, :telefone, :email, :contato)
    RETURNING *
  `).get(dados);
  res.status(201).json({ mensagem: 'Fornecedor cadastrado com sucesso!', fornecedor });
}

function editar(req, res) {
  const atual = buscar(req.params.id);
  if (!atual) return responderNaoEncontrado(res);
  const { dados, erros } = validarFornecedor(req.body);
  if (Object.keys(erros).length > 0) return responderInvalido(res, erros);
  if (cnpjRepetido(dados.cnpj, atual.id)) return responderRepetido(res);

  const fornecedor = banco.prepare(`
    UPDATE fornecedores
    SET nome = :nome, cnpj = :cnpj, endereco = :endereco, telefone = :telefone, email = :email, contato = :contato
    WHERE id = :id
    RETURNING *
  `).get({ ...dados, id: atual.id });
  res.json({ mensagem: 'Fornecedor atualizado com sucesso!', fornecedor });
}

function excluir(req, res) {
  const fornecedor = buscar(req.params.id);
  if (!fornecedor) return responderNaoEncontrado(res);
  banco.prepare('DELETE FROM fornecedores WHERE id = ?').run(fornecedor.id);
  res.json({ mensagem: 'Fornecedor excluído com sucesso!' });
}

module.exports = { listar, mostrar, cadastrar, editar, excluir };
