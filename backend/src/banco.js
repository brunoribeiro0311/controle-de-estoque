const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const caminho = process.env.BANCO || path.join(__dirname, '..', 'dados', 'estoque.db');
if (caminho !== ':memory:') fs.mkdirSync(path.dirname(caminho), { recursive: true });

const banco = new DatabaseSync(caminho);

banco.exec(`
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
`);

module.exports = banco;
