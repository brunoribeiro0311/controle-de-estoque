// O que os testes das telas têm em comum.
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router';
import App from '../src/App.jsx';

export const FORNECEDOR = {
  nome: 'Distribuidora Central',
  cnpj: '12345678000195',
  endereco: 'Rua das Flores, 100, Brasília - DF',
  telefone: '6133334444',
  email: 'contato@exemplo.com.br',
  contato: 'Ana Souza',
};

export const PRODUTO = {
  nome: 'Café torrado 500 g',
  codigoBarras: '7891234567895',
  descricao: 'Pacote de café torrado e moído',
  preco: 19.9,
  quantidade: 10,
  categoria: 'Alimentos',
  dataValidade: '2027-06-30',
};

// Fala direto com a API, para preparar um teste ou conferir o que foi gravado.
export async function naApi(metodo, caminho, dados) {
  const opcoes = { method: metodo, body: dados };
  if (dados && !(dados instanceof FormData)) {
    opcoes.headers = { 'content-type': 'application/json' };
    opcoes.body = JSON.stringify(dados);
  }
  return (await fetch(import.meta.env.VITE_API + caminho, opcoes)).json();
}

export async function limparApi() {
  for (const lista of ['/produtos', '/fornecedores']) {
    for (const { id } of await naApi('GET', lista)) await naApi('DELETE', `${lista}/${id}`);
  }
}

function mostrar() {
  render(<BrowserRouter><App /></BrowserRouter>);
}

export function abrir(caminho) {
  window.history.pushState(null, '', caminho);
  mostrar();
  return userEvent.setup({ delay: null }); // sem pausa entre as teclas
}

// Como a tecla F5: a página começa de novo, mas o histórico do navegador continua.
export function recarregar() {
  cleanup();
  mostrar();
}

// Como escolher outra página no histórico do navegador, sem recarregar.
export function irPeloHistorico(caminho) {
  act(() => {
    window.history.pushState(null, '', caminho);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}

export async function preencher(user, valores) {
  for (const [rotulo, valor] of Object.entries(valores)) {
    const campo = await screen.findByLabelText(rotulo);
    if (valor instanceof File) {
      await user.upload(campo, valor);
    } else if (campo.tagName === 'SELECT') {
      await user.selectOptions(campo, valor);
    } else {
      await user.clear(campo);
      if (valor) await user.type(campo, valor);
    }
  }
}

// O erro ligado a um campo, como o leitor de tela o encontra.
export function erroDe(rotulo) {
  const ids = (screen.getByLabelText(rotulo).getAttribute('aria-describedby') ?? '').split(' ');
  return document.getElementById(ids.find((id) => id.endsWith('-erro')))?.textContent;
}

// Imagem PNG de 1 x 1 ponto.
export function foto() {
  const conteudo = atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
  return new File([Uint8Array.from(conteudo, (letra) => letra.charCodeAt(0))], 'foto.png', { type: 'image/png' });
}
