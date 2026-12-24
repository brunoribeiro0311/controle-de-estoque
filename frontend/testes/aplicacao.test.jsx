import { screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { abrir, FORNECEDOR, irPeloHistorico, limparApi, naApi, preencher, recarregar } from './apoio.jsx';

const SEM_API = 'Não foi possível falar com a API. Confira se o backend está rodando e tente de novo.';

beforeEach(limparApi);

function desligarApi() {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
}

test('com a API desligada, a lista explica o que fazer', async () => {
  desligarApi();
  abrir('/fornecedores');
  expect((await screen.findByRole('alert')).textContent).toBe(SEM_API);
  expect(screen.queryByText('Nenhum fornecedor cadastrado.')).toBeNull();
});

test('se outro programa responder no lugar da API, o aviso é o mesmo', async () => {
  vi.stubGlobal('fetch', async () => new Response('<h1>Outro programa</h1>'));
  abrir('/fornecedores');
  expect((await screen.findByRole('alert')).textContent).toBe(SEM_API);
});

test('se a API cair no meio, o formulário mantém o que foi digitado', async () => {
  const user = abrir('/fornecedores/novo');
  await preencher(user, { 'Nome da Empresa': 'Distribuidora Central' });
  desligarApi();
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  expect((await screen.findByRole('alert')).textContent).toBe(SEM_API);
  expect(screen.getByLabelText('Nome da Empresa').value).toBe('Distribuidora Central');
  expect(screen.getByRole('button', { name: 'Cadastrar' }).disabled).toBe(false);
});

test('se a API cair ao excluir, a lista diz o motivo uma vez só', async () => {
  await naApi('POST', '/fornecedores', FORNECEDOR);
  vi.stubGlobal('confirm', () => true);
  const user = abrir('/fornecedores');
  const botao = await screen.findByRole('button', { name: 'Excluir Distribuidora Central' });
  desligarApi();
  await user.click(botao);
  await waitFor(() => expect(screen.queryByRole('table')).toBeNull());
  expect(screen.getAllByRole('alert').map((aviso) => aviso.textContent)).toEqual([SEM_API]);
});

test('o que foi digitado num cadastro novo não passa para a edição de outro', async () => {
  const { id } = (await naApi('POST', '/fornecedores', FORNECEDOR)).fornecedor;
  const user = abrir('/fornecedores/novo');
  await preencher(user, { 'Nome da Empresa': 'Outra empresa' });
  irPeloHistorico(`/fornecedores/${id}`);
  await waitFor(() => expect(screen.getByLabelText('Nome da Empresa').value).toBe('Distribuidora Central'));
});

test('endereço desconhecido mostra um aviso e o caminho de volta', () => {
  abrir('/nao-existe');
  expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Voltar' }).getAttribute('href')).toBe('/produtos');
});

test('na versão online, o aviso de API fora do ar fala da internet', async () => {
  vi.stubEnv('VITE_DICA', 'Confira a sua internet e tente de novo.');
  vi.resetModules();
  const { buscar } = await import('../src/api.js');
  desligarApi();
  await expect(buscar('/produtos')).rejects.toThrow('Não foi possível falar com a API. Confira a sua internet e tente de novo.');
});

test('o botão Sair só existe na versão online', async () => {
  abrir('/produtos');
  await screen.findByText('Nenhum produto cadastrado.');
  expect(screen.queryByRole('button', { name: 'Sair' })).toBeNull();
  vi.stubEnv('VITE_SAIR', '/sair');
  recarregar();
  await screen.findByText('Nenhum produto cadastrado.');
  const { form } = screen.getByRole('button', { name: 'Sair' });
  expect([form.method, form.getAttribute('action')]).toEqual(['post', '/sair']);
});
