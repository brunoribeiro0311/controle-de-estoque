// As versões publicadas trocam estes dois valores nos arquivos .env.online e .env.avaliacao.
const API = import.meta.env.VITE_API ?? 'http://localhost:3000';
const DICA = import.meta.env.VITE_DICA ?? 'Confira se o backend está rodando e tente de novo.';

// Além da mensagem, guarda o erro de cada campo: { cnpj: 'CNPJ inválido.' }.
export class ErroDaApi extends Error {
  constructor(mensagem, erros = {}) {
    super(mensagem);
    this.erros = erros;
  }
}

async function pedir(metodo, caminho, dados) {
  const opcoes = { method: metodo };
  if (dados instanceof FormData) {
    opcoes.body = dados;
  } else if (dados) {
    opcoes.headers = { 'content-type': 'application/json' };
    opcoes.body = JSON.stringify(dados);
  }

  let resposta;
  let corpo;
  try {
    resposta = await fetch(API + caminho, opcoes);
    corpo = await resposta.json();
  } catch {
    throw new ErroDaApi(`Não foi possível falar com a API. ${DICA}`);
  }
  if (!resposta.ok) throw new ErroDaApi(corpo.mensagem, corpo.erros);
  return corpo;
}

export const buscar = (caminho) => pedir('GET', caminho);
export const cadastrar = (caminho, dados) => pedir('POST', caminho, dados);
export const editar = (caminho, dados) => pedir('PUT', caminho, dados);
export const excluir = (caminho) => pedir('DELETE', caminho);
export const enderecoDaImagem = (caminho) => API + caminho;
