const express = require('express');
const cors = require('cors');
const fornecedores = require('./controllers/fornecedorController');
const produtos = require('./controllers/produtoController');

const aplicacao = express();

aplicacao.use(cors());
aplicacao.use(express.json());

aplicacao.get('/', (req, res) => {
  res.json({ mensagem: 'API de controle de estoque no ar.' });
});

aplicacao.get('/fornecedores', fornecedores.listar);
aplicacao.get('/fornecedores/:id', fornecedores.mostrar);
aplicacao.post('/fornecedores', fornecedores.cadastrar);
aplicacao.put('/fornecedores/:id', fornecedores.editar);
aplicacao.delete('/fornecedores/:id', fornecedores.excluir);

aplicacao.get('/produtos', produtos.listar);
aplicacao.get('/produtos/:id', produtos.mostrar);
aplicacao.post('/produtos', produtos.cadastrar);
aplicacao.put('/produtos/:id', produtos.editar);
aplicacao.delete('/produtos/:id', produtos.excluir);

aplicacao.use((req, res) => {
  res.status(404).json({ mensagem: 'Endereço não encontrado.' });
});

// O Express reconhece o tratamento de erros pelos quatro parâmetros.
aplicacao.use((erro, req, res, next) => {
  if (erro.status >= 400 && erro.status < 500) {
    return res.status(erro.status).json({ mensagem: 'Não foi possível ler os dados enviados.' });
  }
  console.error(erro);
  res.status(500).json({ mensagem: 'Erro interno no servidor.' });
});

module.exports = aplicacao;
