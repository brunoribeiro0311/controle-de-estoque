import { screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { abrir, erroDe, foto, irPeloHistorico, limparApi, naApi, preencher, PRODUTO } from './apoio.jsx';

const DIGITADO = {
  'Nome do Produto': 'Café torrado 500 g',
  'Código de Barras': '7891234567895',
  Descrição: 'Pacote de café torrado e moído',
  'Quantidade em Estoque': '10',
  Preço: '19,90',
  Categoria: 'Alimentos',
  'Data de Validade': '2027-06-30',
};

const gravados = () => naApi('GET', '/produtos');

beforeEach(limparApi);

test('1º cenário: cadastra um produto com imagem e mostra na lista', async () => {
  const user = abrir('/produtos');
  expect(await screen.findByText('Nenhum produto cadastrado.')).toBeTruthy();
  await user.click(screen.getByRole('link', { name: 'Cadastrar produto' }));
  expect(screen.getByRole('heading', { name: 'Cadastro de Produto' })).toBeTruthy();
  await preencher(user, { ...DIGITADO, 'Imagem do Produto': foto() });
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));

  expect((await screen.findByRole('status')).textContent).toBe('Produto cadastrado com sucesso!');
  const linha = await screen.findByRole('row', { name: /Café torrado 500 g/ });
  for (const texto of ['7891234567895', 'Alimentos', '10', 'R$\u00a019,90', '30/06/2027']) {
    expect(linha.textContent).toContain(texto);
  }
  const [{ id, imagem, ...gravado }] = await gravados();
  expect(gravado).toEqual(PRODUTO);
  expect(linha.querySelector('img').src).toBe(import.meta.env.VITE_API + imagem);
});

test('2º cenário: avisa que o código de barras já está cadastrado', async () => {
  await naApi('POST', '/produtos', PRODUTO);
  const user = abrir('/produtos/novo');
  await preencher(user, { ...DIGITADO, 'Nome do Produto': 'Outro café' });
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  expect((await screen.findByRole('alert')).textContent).toBe('Produto com este código de barras já está cadastrado!');
  expect(screen.getByLabelText('Nome do Produto').value).toBe('Outro café');
  expect(await gravados()).toHaveLength(1);
});

test('3º cenário: mostra o erro junto de cada campo', async () => {
  const user = abrir('/produtos/novo');
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  await screen.findByRole('alert');
  expect(erroDe('Nome do Produto')).toBe('Informe o nome do produto.');
  expect(erroDe('Descrição')).toBe('Informe a descrição.');
  expect(erroDe('Categoria')).toBe('Informe a categoria.');

  await preencher(user, {
    ...DIGITADO, 'Código de Barras': '789A', 'Quantidade em Estoque': '-1', Preço: 'dez',
    'Imagem do Produto': new File(['texto'], 'foto.png', { type: 'image/png' }),
  });
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  await waitFor(() => expect(erroDe('Código de Barras')).toBe('Código de barras deve ter só números.'));
  expect(erroDe('Quantidade em Estoque')).toBe('Quantidade inválida. Use um número inteiro a partir de zero.');
  expect(erroDe('Preço')).toBe('Preço inválido. Use um valor a partir de zero, com até duas casas decimais.');
  expect(erroDe('Imagem do Produto')).toBe('A imagem deve ser JPG, PNG ou WebP.');
  expect(await gravados()).toEqual([]);
});

test('só o obrigatório já basta, e apertar Enter duas vezes não cadastra duas vezes', async () => {
  const user = abrir('/produtos/novo');
  await preencher(user, { 'Nome do Produto': 'Sacola', Descrição: 'Sacola de papel', Categoria: 'Vestuário' });
  screen.getByRole('button', { name: 'Cadastrar' }).focus();
  await user.keyboard('{Enter}{Enter}');
  await screen.findByRole('status');
  expect(await gravados()).toMatchObject([
    { nome: 'Sacola', codigoBarras: null, quantidade: 0, preco: null, dataValidade: null, imagem: null },
  ]);
});

test('uma data digitada pela metade é recusada, em vez de sumir', async () => {
  const user = abrir('/produtos/novo');
  await preencher(user, { ...DIGITADO, 'Data de Validade': '' });
  // O navegador mostra "30/06/aaaa", mas entrega à página um texto vazio.
  Object.defineProperty(screen.getByLabelText('Data de Validade'), 'validity', { value: { badInput: true } });
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  await waitFor(() => expect(erroDe('Data de Validade')).toBe('Data de validade inválida.'));
  expect(await gravados()).toEqual([]);
});

test('quantidade e preço aceitam ponto de milhar', async () => {
  const user = abrir('/produtos/novo');
  await preencher(user, { ...DIGITADO, 'Quantidade em Estoque': '1.000', Preço: '1.234,56' });
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  await screen.findByRole('status');
  expect(await gravados()).toMatchObject([{ quantidade: 1000, preco: 1234.56 }]);
});

test('a opção "Outro" pede o nome da categoria', async () => {
  const user = abrir('/produtos/novo');
  await preencher(user, { ...DIGITADO, Categoria: 'Outro' });
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  await waitFor(() => expect(erroDe('Qual categoria?')).toBe('Informe a categoria.'));
  await preencher(user, { 'Qual categoria?': 'Ferramentas' });
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  await screen.findByRole('status');
  expect((await gravados())[0].categoria).toBe('Ferramentas');
});

test('salvar a edição sem mudar nada não altera o cadastro', async () => {
  const user = abrir('/produtos/novo');
  await preencher(user, { ...DIGITADO, Preço: '1.234,50', Categoria: 'Outro', 'Imagem do Produto': foto() });
  await preencher(user, { 'Qual categoria?': 'Ferramentas' });
  await user.click(screen.getByRole('button', { name: 'Cadastrar' }));
  await screen.findByRole('status');
  const antes = await gravados();

  await user.click(await screen.findByRole('link', { name: 'Editar Café torrado 500 g' }));
  expect((await screen.findByLabelText('Preço')).value).toBe('1234,50');
  expect(screen.getByLabelText('Categoria').value).toBe('Outro');
  expect(screen.getByLabelText('Qual categoria?').value).toBe('Ferramentas');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Produto atualizado com sucesso!'));
  expect(await gravados()).toEqual(antes);
});

test('troca e remove a imagem', async () => {
  await naApi('POST', '/produtos', PRODUTO);
  const user = abrir('/produtos');
  const editar = async () => user.click(await screen.findByRole('link', { name: 'Editar Café torrado 500 g' }));
  const salvar = async () => {
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    await screen.findByRole('status');
  };

  await editar();
  await screen.findByLabelText('Imagem do Produto');
  expect(screen.queryByLabelText('Remover a imagem atual')).toBeNull();
  await preencher(user, { 'Imagem do Produto': foto() });
  await salvar();
  expect((await gravados())[0].imagem).toMatch(/^\/uploads\/.+\.png$/);

  await editar();
  await user.click(await screen.findByLabelText('Remover a imagem atual'));
  await salvar();
  expect((await gravados())[0].imagem).toBeNull();
});

test('o que foi digitado num cadastro novo não passa para a edição de outro', async () => {
  const { id } = (await naApi('POST', '/produtos', PRODUTO)).produto;
  const user = abrir('/produtos/novo');
  await preencher(user, { 'Nome do Produto': 'Outro produto' });
  irPeloHistorico(`/produtos/${id}`);
  await waitFor(() => expect(screen.getByLabelText('Nome do Produto').value).toBe('Café torrado 500 g'));
});

test('a exclusão cita o produto na pergunta', async () => {
  await naApi('POST', '/produtos', PRODUTO);
  const confirmar = vi.fn(() => true);
  vi.stubGlobal('confirm', confirmar);
  const user = abrir('/produtos');
  await user.click(await screen.findByRole('button', { name: 'Excluir Café torrado 500 g' }));
  expect(confirmar).toHaveBeenCalledWith('Excluir o produto "Café torrado 500 g"?\nAs associações dele com fornecedores também serão apagadas.');
  expect((await screen.findByRole('status')).textContent).toBe('Produto excluído com sucesso!');
  expect(await gravados()).toEqual([]);
});
