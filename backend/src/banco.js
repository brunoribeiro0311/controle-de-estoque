const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const tabelas = require('./tabelas');

const caminho = process.env.BANCO || path.join(__dirname, '..', 'dados', 'estoque.db');
if (caminho !== ':memory:') fs.mkdirSync(path.dirname(caminho), { recursive: true });

// Se outro programa estiver usando o banco, espera até 2 segundos antes de desistir.
const banco = new DatabaseSync(caminho, { timeout: 2000 });

banco.exec(tabelas);

module.exports = banco;
