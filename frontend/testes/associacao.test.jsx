import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { abrir, FORNECEDOR, foto, limparApi, naApi, preencher, PRODUTO } from './apoio.jsx';

const CENTRAL = 'Distribuidora Central (12.345.678/0001-95)';
let p;
let f;

beforeEach(async () => {
  await limparApi();
  p = (await naApi('POST', '/produtos', PRODUTO)).produto.id;
  f = (await naApi('POST', '/fornecedores', FORNECEDOR)).fornecedor.id;
});

const associadosNaApi = async () => (await naApi('GET', `/produtos/${p}/fornecedores`)).map((x) => x.id);

test('o menu leva às três páginas, e a inicial é a de produtos', async () => {
  const user = abrir('/');
  expect(await screen.findByRole('heading', { name: 'Produtos' })).toBeTruthy();
  await user.click(screen.getByRole('link', { name: 'Fornecedores' }));
  expect(await screen.findByRole('heading', { name: 'Fornecedores' })).toBeTruthy();
  await user.click(screen.getByRole('link', { name: 'Associação' }));
  expect(await screen.findByRole('heading', { name: 'Associação de Fornecedor a Produto' })).toBeTruthy();
  await waitFor(() => expect(document.title).toBe('Associação de Fornecedor a Produto | Controle de Estoque'));
});

test('1º cenário: associa um fornecedor ao produto escolhido na lista', async () => {
  const dados = new FormData();
  for (const [campo, valor] of Object.entries({ ...PRODUTO, imagem: foto() })) dados.set(campo, valor);
  const { imagem } = (await naApi('PUT', `/produtos/${p}`, dados)).produto;
  const user = abrir('/produtos');
  await user.click(await screen.findByRole('link', { name: 'Fornecedores de Café torrado 500 g' }));
  const detalhes = await screen.findByRole('region', { name: 'Detalhes do Produto' });
  for (const texto of ['Café torrado 500 g', '7891234567895', 'Pacote de café torrado e moído']) {
    expect(detalhes.textContent).toContain(texto);
  }
  expect(detalhes.querySelector('img').src).toBe(import.meta.env.VITE_API + imagem);
  expect(await screen.findByText('Nenhum fornecedor associado.')).toBeTruthy();
  await preencher(user, { Fornecedor: CENTRAL });
  await user.click(screen.getByRole('button', { name: 'Associar Fornecedor' }));

  expect((await screen.findByRole('status')).textContent).toBe('Fornecedor associado com sucesso ao produto!');
  const linha = await screen.findByRole('row', { name: /Distribuidora Central/ });
  expect(linha.textContent).toContain('12.345.678/0001-95');
  expect(screen.getByLabelText('Fornecedor').value).toBe('');
  expect(await associadosNaApi()).toEqual([f]);
});

test('2º cenário: avisa que o fornecedor já está associado', async () => {
  await naApi('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  const user = abrir(`/associacao/produto/${p}`);
  await screen.findByRole('row', { name: /Distribuidora Central/ });
  await preencher(user, { Fornecedor: CENTRAL });
  await user.click(screen.getByRole('button', { name: 'Associar Fornecedor' }));
  expect((await screen.findByRole('alert')).textContent).toBe('Fornecedor já está associado a este produto!');
  expect(await associadosNaApi()).toEqual([f]);
});

test('3º cenário: desassocia um fornecedor', async () => {
  await naApi('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  const user = abrir(`/associacao/produto/${p}`);
  await user.click(await screen.findByRole('button', { name: 'Desassociar Distribuidora Central' }));
  expect((await screen.findByRole('status')).textContent).toBe('Fornecedor desassociado com sucesso!');
  expect(await screen.findByText('Nenhum fornecedor associado.')).toBeTruthy();
  expect(await associadosNaApi()).toEqual([]);
});

test('só associa com um fornecedor escolhido, e apertar Enter duas vezes não vira erro', async () => {
  const user = abrir(`/associacao/produto/${p}`);
  const botao = await screen.findByRole('button', { name: 'Associar Fornecedor' });
  expect(botao.disabled).toBe(true);
  await preencher(user, { Fornecedor: CENTRAL });
  botao.focus();
  await user.keyboard('{Enter}{Enter}');
  expect(await screen.findByRole('row', { name: /Distribuidora Central/ })).toBeTruthy();
  expect(screen.getByRole('status').textContent).toBe('Fornecedor associado com sucesso ao produto!');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(botao.disabled).toBe(true);
});

test('o segundo clique de um clique duplo não desassocia a linha seguinte', async () => {
  const outro = (await naApi('POST', '/fornecedores', { ...FORNECEDOR, nome: 'Zeta', cnpj: '11222333000181' })).fornecedor.id;
  for (const fornecedorId of [f, outro]) await naApi('POST', `/produtos/${p}/fornecedores`, { fornecedorId });
  const user = abrir(`/associacao/produto/${p}`);
  await user.click(await screen.findByRole('button', { name: 'Desassociar Distribuidora Central' }));
  await waitFor(() => expect(screen.queryByRole('row', { name: /Distribuidora Central/ })).toBeNull());
  // A linha de Zeta subiu para o lugar da primeira, e o segundo clique cai nela.
  fireEvent.click(screen.getByRole('button', { name: 'Desassociar Zeta' }), { detail: 2 });
  await new Promise((resolver) => { setTimeout(resolver, 200); });
  expect(await associadosNaApi()).toEqual([outro]);
});

test.each(['produto', 'fornecedor'])('com a API desligada, a associação por %s avisa uma vez só', async (lado) => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
  abrir(`/associacao/${lado}/1`);
  await screen.findByRole('alert');
  await new Promise((resolver) => { setTimeout(resolver, 200); });
  expect(screen.getAllByRole('alert')).toHaveLength(1);
});

test('ao trocar de produto, mostra só os fornecedores dele', async () => {
  await naApi('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  await naApi('POST', '/produtos', { ...PRODUTO, nome: 'Arroz', codigoBarras: '' });
  const user = abrir('/associacao');
  await preencher(user, { Produto: 'Café torrado 500 g (7891234567895)' });
  expect(await screen.findByRole('row', { name: /Distribuidora Central/ })).toBeTruthy();
  await preencher(user, { Produto: 'Arroz' });
  expect(screen.queryByRole('row', { name: /Distribuidora Central/ })).toBeNull();
  expect(await screen.findByText('Nenhum fornecedor associado.')).toBeTruthy();
  const detalhes = screen.getByRole('region', { name: 'Detalhes do Produto' });
  expect(detalhes.textContent).toContain('Arroz');
  expect(detalhes.textContent).toContain('Não informado');
});

test('uma resposta atrasada não tira da tela o produto escolhido depois', async () => {
  await naApi('POST', '/produtos', { ...PRODUTO, nome: 'Arroz', codigoBarras: '' });
  const fetchDeVerdade = window.fetch;
  let soltar;
  const espera = new Promise((resolver) => { soltar = resolver; });
  vi.stubGlobal('fetch', async (endereco, opcoes) => {
    if (endereco.endsWith(`/produtos/${p}`)) await espera;
    return fetchDeVerdade(endereco, opcoes);
  });
  const user = abrir(`/associacao/produto/${p}`);
  await preencher(user, { Produto: 'Arroz' });
  expect((await screen.findByRole('region', { name: 'Detalhes do Produto' })).textContent).toContain('Arroz');
  soltar();
  await new Promise((resolver) => { setTimeout(resolver, 200); });
  expect(screen.getByRole('region', { name: 'Detalhes do Produto' }).textContent).toContain('Arroz');
});

test('consulta os produtos de um fornecedor', async () => {
  await naApi('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  const user = abrir('/fornecedores');
  await user.click(await screen.findByRole('link', { name: 'Produtos de Distribuidora Central' }));
  expect((await screen.findByRole('region', { name: 'Detalhes do Fornecedor' })).textContent).toContain('12.345.678/0001-95');
  expect((await screen.findByRole('row', { name: /Café torrado 500 g/ })).textContent).toContain('7891234567895');
  await user.click(screen.getByRole('link', { name: 'Fornecedores de Café torrado 500 g' }));
  expect(await screen.findByRole('region', { name: 'Detalhes do Produto' })).toBeTruthy();
});

test('sem nada cadastrado, oferece o cadastro', async () => {
  await naApi('DELETE', `/fornecedores/${f}`);
  const user = abrir(`/associacao/produto/${p}`);
  expect((await screen.findByRole('link', { name: 'Cadastrar fornecedor' })).getAttribute('href')).toBe('/fornecedores/novo');
  expect(screen.queryByRole('button', { name: 'Associar Fornecedor' })).toBeNull();
  await naApi('DELETE', `/produtos/${p}`);
  await user.click(screen.getByRole('link', { name: 'Por fornecedor' }));
  await user.click(screen.getByRole('link', { name: 'Por produto' }));
  expect((await screen.findByRole('link', { name: 'Cadastrar produto' })).getAttribute('href')).toBe('/produtos/novo');
});

test('produto que não existe mostra o motivo', async () => {
  abrir('/associacao/produto/999');
  expect((await screen.findByRole('alert')).textContent).toBe('Produto não encontrado.');
});
