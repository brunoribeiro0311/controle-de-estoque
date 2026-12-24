// O que os testes das duas versões da API têm em comum: a do computador e a online.

async function enviar(endereco, metodo, corpo, cabecalhos) {
  const opcoes = { method: metodo, headers: { ...cabecalhos } };
  if (corpo instanceof FormData) {
    opcoes.body = corpo;
  } else if (corpo !== undefined) {
    opcoes.headers = { 'content-type': 'application/json', ...cabecalhos };
    opcoes.body = typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  }
  const resposta = await fetch(endereco, opcoes);
  const ehJson = resposta.headers.get('content-type')?.includes('application/json');
  const conteudo = await resposta.text();
  return { status: resposta.status, corpo: ehJson ? JSON.parse(conteudo) : null, cabecalhos: resposta.headers };
}

function fornecedor(mudancas = {}) {
  return {
    nome: 'Distribuidora Central',
    cnpj: '12.345.678/0001-95',
    endereco: 'Rua das Flores, 100, Brasília - DF',
    telefone: '(61) 3333-4444',
    email: 'contato@exemplo.com.br',
    contato: 'Ana Souza',
    ...mudancas,
  };
}

function produto(mudancas = {}) {
  return {
    nome: 'Café torrado 500 g',
    codigoBarras: '7891234567895',
    descricao: 'Pacote de café torrado e moído',
    preco: 19.9,
    quantidade: 10,
    categoria: 'Alimentos',
    dataValidade: '2027-06-30',
    ...mudancas,
  };
}

// Imagem PNG de 1 x 1 ponto.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

function formulario(campos, arquivo, nome = 'foto.png') {
  const dados = new FormData();
  for (const [campo, valor] of Object.entries(campos)) dados.append(campo, valor);
  if (arquivo) dados.append('imagem', new Blob([arquivo]), nome);
  return dados;
}

module.exports = { enviar, fornecedor, produto, formulario, PNG };
