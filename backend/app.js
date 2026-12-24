const aplicacao = require('./src/aplicacao');

const PORTA = process.env.PORTA || 3000;

// Como não há login, a API atende só ao próprio computador, e não à rede.
aplicacao.listen(PORTA, '127.0.0.1', (erro) => {
  if (erro) {
    console.error(`Não foi possível iniciar na porta ${PORTA}: ${erro.message}`);
    process.exit(1);
  }
  console.log(`Servidor rodando em http://localhost:${PORTA}/`);
});
