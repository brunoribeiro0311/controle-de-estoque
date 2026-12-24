const express = require('express');
const cors = require('cors');
const { MulterError } = require('multer');
const imagens = require('./imagens');
const fornecedores = require('./controllers/fornecedorController');
const produtos = require('./controllers/produtoController');
const associacoes = require('./controllers/associacaoController');

const aplicacao = express();

aplicacao.use(cors());
aplicacao.use(express.json());
aplicacao.use('/uploads', express.static(imagens.PASTA));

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
aplicacao.post('/produtos', imagens.receber, produtos.cadastrar);
aplicacao.put('/produtos/:id', imagens.receber, produtos.editar);
aplicacao.delete('/produtos/:id', produtos.excluir);

aplicacao.get('/produtos/:id/fornecedores', associacoes.fornecedoresDoProduto);
aplicacao.post('/produtos/:id/fornecedores', associacoes.associar);
aplicacao.delete('/produtos/:id/fornecedores/:fornecedorId', associacoes.desassociar);
aplicacao.get('/fornecedores/:id/produtos', associacoes.produtosDoFornecedor);

aplicacao.use((req, res) => {
  res.status(404).json({ mensagem: 'Endereço não encontrado.' });
});

// O Express reconhece o tratamento de erros pelos quatro parâmetros.
aplicacao.use((erro, req, res, next) => {
  if (erro instanceof MulterError) {
    const imagem = erro.code === 'LIMIT_FILE_SIZE'
      ? 'A imagem deve ter no máximo 5 MB.'
      : 'Não foi possível ler a imagem enviada.';
    return res.status(400).json({ mensagem: 'Verifique os campos informados.', erros: { imagem } });
  }
  if (erro.status >= 400 && erro.status < 500) {
    return res.status(erro.status).json({ mensagem: 'Não foi possível ler os dados enviados.' });
  }
  console.error(erro);
  res.status(500).json({ mensagem: 'Erro interno no servidor.' });
});

module.exports = aplicacao;
