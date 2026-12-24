const express = require('express');
const cors = require('cors');

const aplicacao = express();

aplicacao.use(cors());
aplicacao.use(express.json());

aplicacao.get('/', (req, res) => {
  res.json({ mensagem: 'API de controle de estoque no ar.' });
});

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
