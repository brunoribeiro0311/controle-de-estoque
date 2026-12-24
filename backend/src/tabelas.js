// As tabelas do sistema. A versão online (pasta online) usa estas mesmas.
module.exports = `
  CREATE TABLE IF NOT EXISTS fornecedores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    cnpj TEXT NOT NULL UNIQUE,
    endereco TEXT NOT NULL,
    telefone TEXT NOT NULL,
    email TEXT NOT NULL,
    contato TEXT NOT NULL
  ) STRICT;

  CREATE TABLE IF NOT EXISTS produtos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    codigoBarras TEXT UNIQUE,
    descricao TEXT NOT NULL,
    preco REAL,
    quantidade INTEGER NOT NULL,
    categoria TEXT NOT NULL,
    dataValidade TEXT,
    imagem TEXT
  ) STRICT;

  CREATE TABLE IF NOT EXISTS produto_fornecedor (
    produtoId INTEGER NOT NULL REFERENCES produtos(id) ON DELETE CASCADE,
    fornecedorId INTEGER NOT NULL REFERENCES fornecedores(id) ON DELETE CASCADE,
    PRIMARY KEY (produtoId, fornecedorId)
  ) STRICT;
`;
