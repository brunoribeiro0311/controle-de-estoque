import { act, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { abrir, erroDe, FORNECEDOR, limparApi, naApi, preencher, recarregar } from './apoio.jsx';

const DIGITADO = {
  'Nome da Empresa': 'Distribuidora Central',
  CNPJ: '12345678000195',
  Endereço: 'Rua das Flores, 100, Brasília - DF',
  Telefone: '6133334444',
  'E-mail': 'contato@exemplo.com.br',
  'Contato Principal': 'Ana Souza',
};

beforeEach(limparApi);

test('1º cenário: cadastra um fornecedor e mostra na lista', async () => {
  const user = abrir('/fornecedores');
  expect(await screen.findByText('Nenhum fornecedor cadastrado.')).toBeTruthy();
  await user.click(screen.getByRole('link', { name: 'Cadastrar fornecedor' }));
  expect(screen.getByRole('heading', { name: 'Cadastro de Fornecedor' })).toBeTruthy();
  await preencher(user, DIGITADO);
  expect(screen.getByLabelText('CNPJ').value).toBe('12.345.678/0001-95');
  expect(screen.getByLabelText('Telefone').value).toBe('(61) 3333-4444');
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));

  expect((await screen.findByRole('status')).textContent).toBe('Fornecedor cadastrado com sucesso!');
  const linha = await screen.findByRole('row', { name: /Distribuidora Central/ });
  for (const texto of ['12.345.678/0001-95', '(61) 3333-4444', 'contato@exemplo.com.br', 'Ana Souza']) {
    expect(linha.textContent).toContain(texto);
  }
  const [{ id, ...gravado }] = await naApi('GET', '/fornecedores');
  expect(gravado).toEqual(FORNECEDOR);
});

test('a mensagem de sucesso não volta quando a página é recarregada', async () => {
  const user = abrir('/fornecedores/novo');
  await preencher(user, DIGITADO);
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  await screen.findByRole('status');
  await waitFor(() => expect(JSON.stringify(window.history.state)).not.toContain('sucesso'));
  recarregar();
  expect(await screen.findByRole('row', { name: /Distribuidora Central/ })).toBeTruthy();
  expect(screen.queryByRole('status')).toBeNull();
});

test('2º cenário: avisa que o CNPJ já está cadastrado e mantém o que foi digitado', async () => {
  await naApi('POST', '/fornecedores', FORNECEDOR);
  const user = abrir('/fornecedores/novo');
  await preencher(user, { ...DIGITADO, 'Nome da Empresa': 'Outra empresa' });
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  expect((await screen.findByRole('alert')).textContent).toBe('Fornecedor com esse CNPJ já está cadastrado!');
  expect(screen.getByLabelText('Nome da Empresa').value).toBe('Outra empresa');
  expect(await naApi('GET', '/fornecedores')).toHaveLength(1);
});

test('3º cenário: mostra o erro junto de cada campo e leva o cursor ao primeiro', async () => {
  const user = abrir('/fornecedores/novo');
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  expect((await screen.findByRole('alert')).textContent).toBe('Verifique os campos informados.');
  expect(Object.keys(DIGITADO).map(erroDe)).toEqual([
    'Informe o nome da empresa.', 'Informe o CNPJ.', 'Informe o endereço.',
    'Informe o telefone.', 'Informe o e-mail.', 'Informe o contato principal.',
  ]);
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Nome da Empresa')));

  await preencher(user, { ...DIGITADO, CNPJ: '12345678000190', Telefone: '(61) 3333-4444 ramal 2', 'E-mail': 'ana@' });
  expect(erroDe('Nome da Empresa')).toBeUndefined();
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  await waitFor(() => expect(erroDe('CNPJ')).toBe('CNPJ inválido.'));
  expect(erroDe('Telefone')).toBe('Telefone inválido. Informe DDD e número.');
  expect(erroDe('E-mail')).toBe('E-mail inválido.');
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('CNPJ')));
  expect(await naApi('GET', '/fornecedores')).toEqual([]);
});

test('sair de um campo sem corrigir não apaga o erro dele', async () => {
  const user = abrir('/fornecedores/novo');
  await preencher(user, { ...DIGITADO, CNPJ: '12345678000190' });
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('CNPJ')));
  await user.tab();
  expect(erroDe('CNPJ')).toBe('CNPJ inválido.');
});

test('edita a partir da lista', async () => {
  await naApi('POST', '/fornecedores', FORNECEDOR);
  const user = abrir('/fornecedores');
  await user.click(await screen.findByRole('link', { name: 'Editar Distribuidora Central' }));
  expect((await screen.findByLabelText('CNPJ')).value).toBe('12.345.678/0001-95');
  expect(screen.getByRole('heading', { name: 'Editar Fornecedor' })).toBeTruthy();
  await preencher(user, { 'Nome da Empresa': 'Distribuidora Nova' });
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect((await screen.findByRole('status')).textContent).toBe('Fornecedor atualizado com sucesso!');
  expect(await screen.findByRole('row', { name: /Distribuidora Nova/ })).toBeTruthy();
});

test('corrigir um número no meio do CNPJ não faz o cursor pular', async () => {
  const user = abrir('/fornecedores/novo');
  await preencher(user, { CNPJ: '12345678000195' });
  const campo = screen.getByLabelText('CNPJ');
  await user.type(campo, '{Backspace}9', { initialSelectionStart: 4, initialSelectionEnd: 4 });
  expect(campo.value).toBe('12.945.678/0001-95');
  expect(campo.selectionStart).toBe(4);
});

test('editar um fornecedor que não existe mostra o motivo', async () => {
  abrir('/fornecedores/999');
  expect((await screen.findByRole('alert')).textContent).toBe('Fornecedor não encontrado.');
  expect(screen.queryByRole('button', { name: 'Salvar' })).toBeNull();
});

test('o que foi digitado num cadastro novo não passa para a edição de outro', async () => {
  const { id } = (await naApi('POST', '/fornecedores', FORNECEDOR)).fornecedor;
  const user = abrir('/fornecedores/novo');
  await preencher(user, { 'Nome da Empresa': 'Outra empresa' });
  // Como escolher outra página no histórico do navegador.
  act(() => {
    window.history.pushState(null, '', `/fornecedores/${id}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await waitFor(() => expect(screen.getByLabelText('Nome da Empresa').value).toBe('Distribuidora Central'));
});

test('só exclui depois de confirmar', async () => {
  await naApi('POST', '/fornecedores', FORNECEDOR);
  const confirmar = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
  vi.stubGlobal('confirm', confirmar);
  const user = abrir('/fornecedores');
  const botao = await screen.findByRole('button', { name: 'Excluir Distribuidora Central' });
  await user.click(botao);
  expect(confirmar).toHaveBeenCalledWith('Excluir o fornecedor "Distribuidora Central"?\nAs associações dele com produtos também serão apagadas.');
  expect(await naApi('GET', '/fornecedores')).toHaveLength(1);
  await user.click(botao);
  expect((await screen.findByRole('status')).textContent).toBe('Fornecedor excluído com sucesso!');
  expect(await screen.findByText('Nenhum fornecedor cadastrado.')).toBeTruthy();
});

test('excluir o que outra janela já excluiu avisa e atualiza a lista', async () => {
  const { id } = (await naApi('POST', '/fornecedores', FORNECEDOR)).fornecedor;
  vi.stubGlobal('confirm', () => true);
  const user = abrir('/fornecedores');
  const botao = await screen.findByRole('button', { name: 'Excluir Distribuidora Central' });
  await naApi('DELETE', `/fornecedores/${id}`);
  await user.click(botao);
  expect((await screen.findByRole('alert')).textContent).toBe('Fornecedor não encontrado.');
  expect(await screen.findByText('Nenhum fornecedor cadastrado.')).toBeTruthy();
});
