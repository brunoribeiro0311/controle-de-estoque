const aplicacao = require('./src/aplicacao');

const PORTA = process.env.PORTA || 3000;

aplicacao.listen(PORTA, (erro) => {
  if (erro) {
    console.error(`Não foi possível iniciar na porta ${PORTA}: ${erro.message}`);
    process.exit(1);
  }
  console.log(`Servidor rodando em http://localhost:${PORTA}/`);
});
