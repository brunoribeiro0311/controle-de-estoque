# Plano de construção do frontend

> **Para quem executar com um agente:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development ou superpowers:executing-plans para executar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhamento.

**Objetivo:** construir as telas do controle de estoque em React, ligadas à API já pronta, atendendo aos nove cenários da apostila.

**Arquitetura:** uma aplicação React de página única, criada com o Vite. As páginas chamam a API por um módulo só. A validação continua na API: a tela envia o que foi digitado e mostra os erros que voltam. Os testes abrem as telas num navegador simulado e usam a API de verdade, com banco em memória.

**Tecnologias:** React 19, React Router 8, Vite 8. Nos testes, Vitest 5, Testing Library e happy-dom.

**Desenho:** [desenho-frontend.md](desenho-frontend.md). Quem executa lê os dois. A API está em [desenho-backend.md](desenho-backend.md).

## Regras gerais

- Dependências: `react@^19.3.1`, `react-dom@^19.3.1`, `react-router@^8.5.5`. De desenvolvimento: `vite@^8.4.6`, `@vitejs/plugin-react@^6.4.0`, `vitest@^5.1.2`, `happy-dom`, `@testing-library/react@^16.3.3` e `@testing-library/user-event@^14.6.15`. Nenhuma outra.
- JavaScript com `import`, sem TypeScript. Aspas simples e ponto e vírgula, como no backend.
- Arquivos, funções, variáveis e textos em português. Componentes com inicial maiúscula.
- Títulos, rótulos, exemplos (placeholders), botões e mensagens da apostila copiados letra por letra.
- A tela não repete as regras de validação da API.
- Campo obrigatório usa `required`, e o formulário usa `noValidate`, para o navegador não mostrar os avisos dele no lugar dos nossos.
- Botão ou link que se repete em cada linha da lista tem um nome completo para o leitor de tela, como `Editar Café torrado 500 g`.
- Comentário só onde o código não se explica sozinho.
- Comandos rodam em `frontend/`, salvo indicação.
- Nada de `git add .`: arquivos e pastas são sempre citados pelo nome. Cada commit termina com a linha `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Pontos que o desenho não detalha e que mais podem falhar

1. Clicar duas vezes em "Cadastrar" não pode criar dois produtos (Tarefa 4).
2. Abrir um cadastro e salvar sem mudar nada não pode alterar o preço, a data, a imagem nem uma categoria fora da lista (Tarefa 4).
3. A mensagem de sucesso não pode voltar quando a página é recarregada (Tarefa 3).
4. Se a API cair no meio do preenchimento, o que foi digitado continua na tela (Tarefa 3).
5. Ao trocar de produto na associação, os fornecedores do produto anterior não podem continuar na tela (Tarefa 5).
6. O que foi digitado num cadastro não pode passar para outro, ao pular entre páginas pelo histórico do navegador (Tarefa 3).
7. O segundo clique de um clique duplo não pode atingir o que apareceu no lugar do botão, como a linha seguinte de uma lista (Tarefa 5).
8. Uma data digitada pela metade não pode ser gravada como vazia: o navegador a esconde da página (Tarefa 4).

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `frontend/index.html`, `frontend/src/main.jsx` | Ponto de partida da página |
| `frontend/src/App.jsx` | Menu e endereços |
| `frontend/src/api.js` | Conversa com a API |
| `frontend/src/formatos.js` | CNPJ, telefone, preço e data |
| `frontend/src/useBusca.js`, `useAcao.js`, `useLista.js`, `useFormulario.js` | O que as páginas têm em comum |
| `frontend/src/componentes/` | Peças das páginas: campos, mensagens, tabela, listas de escolha |
| `frontend/src/paginas/` | Uma página por arquivo |
| `frontend/src/estilos.css` | Visual |
| `frontend/testes/` | `preparo.js`, `apoio.jsx` e um arquivo de teste por assunto |

---

### Tarefa 1: Ajustes na API

**Arquivos:**
- Alterar: `backend/src/aplicacao.js`, `backend/src/controllers/produtoController.js`, `docs/desenho-backend.md`
- Testar: `backend/testes/aplicacao.test.js`, `backend/testes/imagem.test.js`

**Interfaces:**
- Produz: pedido com o cabeçalho `Origin` diferente de `http://localhost` ou `http://127.0.0.1`, em qualquer porta, responde 403 com `{ mensagem: 'Este site não pode usar a API.' }`. Pedido sem `Origin`, como o do Postman, continua aceito.
- Produz: `PUT /produtos/:id` aceita `removerImagem`, `true` no JSON ou `'true'` no formulário.

- [x] **Passo 1: Escrever os testes**

Em `aplicacao.test.js`, no lugar do teste `o frontend, em outra porta, pode chamar a API`:

```js
test('as telas, em outra porta deste computador, podem usar a API', async () => {
  for (const origin of ['http://localhost:5173', 'http://127.0.0.1:4173']) {
    const r = await pedir('OPTIONS', '/produtos', undefined, { origin, 'access-control-request-method': 'DELETE' });
    assert.equal(r.status, 204);
    assert.equal(r.cabecalhos.get('access-control-allow-origin'), origin);
    assert.match(r.cabecalhos.get('access-control-allow-methods'), /PUT.*DELETE/);
  }
});

test('outro site aberto no navegador não consegue usar a API', async () => {
  for (const origin of ['https://exemplo.com.br', 'http://localhost.exemplo.com.br', 'null']) {
    const r = await pedir('POST', '/fornecedores', fornecedor(), { 'content-type': 'application/json', origin });
    assert.equal(r.status, 403, origin);
    assert.deepEqual(r.corpo, { mensagem: 'Este site não pode usar a API.' });
  }
  assert.deepEqual((await pedir('GET', '/fornecedores')).corpo, []);
});

test('o navegador não guarda os dados, que mudam a toda hora', async () => {
  for (const [metodo, caminho] of [['GET', '/fornecedores'], ['GET', '/produtos'], ['GET', '/produtos/999']]) {
    assert.equal((await pedir(metodo, caminho)).cabecalhos.get('cache-control'), 'no-store', caminho);
  }
});
```

Em `imagem.test.js`, no fim:

```js
test('removerImagem tira a imagem do produto e apaga o arquivo', async () => {
  const { id } = (await pedir('POST', '/produtos', formulario(produto(), PNG))).corpo.produto;
  for (const corpo of [formulario({ ...produto(), removerImagem: true }), { ...produto(), removerImagem: true }]) {
    await pedir('PUT', `/produtos/${id}`, formulario(produto(), PNG));
    const r = await pedir('PUT', `/produtos/${id}`, corpo);
    assert.equal(r.status, 200);
    assert.equal(r.corpo.produto.imagem, null);
    assert.deepEqual(arquivosGuardados(), []);
  }
});

test('com removerImagem e uma imagem nova, vale a nova', async () => {
  const { id } = (await pedir('POST', '/produtos', formulario(produto(), PNG))).corpo.produto;
  const { imagem } = (await pedir('PUT', `/produtos/${id}`, formulario({ ...produto(), removerImagem: true }, PNG))).corpo.produto;
  assert.deepEqual(arquivosGuardados(), [path.basename(imagem)]);
});
```

- [x] **Passo 2: Rodar e ver falhar**

Em `backend/`: `npm test`. Esperado: os 2 testes de origem falham (`*` no lugar da origem; 201 no lugar de 403), o de `removerImagem` falha porque a imagem continua e o do navegador falha porque o cabeçalho não existe. O último já passa.

- [x] **Passo 3: Implementar**

A verificação de origem vem antes de tudo, inclusive do `cors`, que passa a usar a mesma expressão: `/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/`. Só o `cors` não basta: ele impede outro site de ler a resposta, mas um envio de formulário ainda seria gravado.

Depois de `/uploads`, toda resposta leva `Cache-Control: no-store`. Sem esse cabeçalho, o navegador pode mostrar uma lista antiga logo depois de um cadastro.

Em `docs/desenho-backend.md`, tirar de "Limites conhecidos" os itens da imagem e dos outros sites, e explicar `removerImagem` em "Como enviar os dados".

- [x] **Passo 4: Rodar e ver passar**

`npm test`. Esperado: 49 testes passam.

- [x] **Passo 5: Commit**

Na raiz: `git add backend/src backend/testes docs/desenho-backend.md` e `git commit -m "feat: API aceita só as telas e permite remover a imagem"`.

---

### Tarefa 2: Projeto e formatos

**Arquivos:**
- Criar: `frontend/package.json`, `frontend/vite.config.js`, `frontend/index.html`, `frontend/public/icone.svg`, `frontend/src/formatos.js`
- Alterar: `.gitignore` (acrescentar `frontend/dist/`)
- Testar: `frontend/testes/formatos.test.js`

**Interfaces:**
- Produz: `formatarCnpj(texto)`, `formatarTelefone(texto)`, `numeroParaApi(texto)`, `precoParaTela(numero | null)`, `formatarPreco(numero | null)` e `formatarData('AAAA-MM-DD' | null)`. Todas devolvem texto.
- Comandos: `npm start` (`vite --open`), `npm run build` (`vite build`) e `npm test` (`vitest run`).

- [x] **Passo 1: Criar o projeto e instalar**

`package.json` com `"type": "module"`, `"private": true` e `engines.node` igual a `>=24`. `index.html` com `lang="pt-BR"` e título `Controle de Estoque`.

- [x] **Passo 2: Escrever os testes**

```js
// frontend/testes/formatos.test.js
import { expect, test } from 'vitest';
import {
  formatarCnpj, formatarData, formatarPreco, formatarTelefone, numeroParaApi, precoParaTela,
} from '../src/formatos.js';

test('o CNPJ ganha pontuação enquanto é digitado', () => {
  expect(formatarCnpj('12')).toBe('12');
  expect(formatarCnpj('123')).toBe('12.3');
  expect(formatarCnpj('12345678000195')).toBe('12.345.678/0001-95');
  expect(formatarCnpj('12.345.678/0001-95')).toBe('12.345.678/0001-95');
  expect(formatarCnpj('12abc34501de35')).toBe('12.ABC.345/01DE-35');
});

test('o telefone aceita fixo, celular e 0800', () => {
  expect(formatarTelefone('6')).toBe('(6');
  expect(formatarTelefone('613')).toBe('(61) 3');
  expect(formatarTelefone('6133334444')).toBe('(61) 3333-4444');
  expect(formatarTelefone('(61) 3333-44445')).toBe('(61) 33334-4445');
  expect(formatarTelefone('08001234567')).toBe('0800 123 4567');
  expect(formatarTelefone('')).toBe('');
});

test('o que não cabe no formato fica como foi digitado, para a API recusar', () => {
  expect(formatarCnpj('123456780001955')).toBe('123456780001955');
  expect(formatarTelefone('(61) 3333-4444 ramal 2')).toBe('(61) 3333-4444 ramal 2');
  expect(formatarTelefone('+55 61 3333-4444')).toBe('+55 61 3333-4444');
});

test('o número digitado em português vai para a API com ponto', () => {
  expect(numeroParaApi('19,90')).toBe('19.90');
  expect(numeroParaApi('R$ 1.234,56')).toBe('1234.56');
  expect(numeroParaApi('19.90')).toBe('19.90');
  expect(numeroParaApi('1.234')).toBe('1234');
  expect(numeroParaApi('')).toBe('');
  expect(numeroParaApi('abc')).toBe('abc');
  // Fora do formato brasileiro, não adivinha: a API recusa.
  expect(numeroParaApi('1.23,45')).toBe('1.23,45');
  expect(numeroParaApi('0.500')).toBe('0.500');
  expect(numeroParaApi('19 90')).toBe('19 90');
});

test('preço e data aparecem no formato brasileiro', () => {
  expect(precoParaTela(1234.5)).toBe('1234,50');
  expect(precoParaTela(0)).toBe('0,00');
  expect(precoParaTela(null)).toBe('');
  expect(formatarPreco(1234.5)).toBe('R$\u00a01.234,50');
  expect(formatarPreco(null)).toBe('');
  expect(formatarData('2027-06-30')).toBe('30/06/2027');
  expect(formatarData(null)).toBe('');
});
```

- [x] **Passo 3: Rodar e ver falhar**

`npm test`. Esperado: falha, porque `src/formatos.js` não existe.

- [x] **Passo 4: Implementar**

Uma função interna preenche a máscara e só escreve um separador quando há caractere depois dele. Um número só é convertido quando está no formato brasileiro, `/^\d+(,\d+)?$|^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/`; o resto vai como foi digitado.

- [x] **Passo 5: Rodar e ver passar**

`npm test`. Esperado: 5 testes passam.

- [x] **Passo 6: Commit**

Na raiz: `git add .gitignore frontend/package.json frontend/package-lock.json frontend/vite.config.js frontend/index.html frontend/public frontend/src frontend/testes` e `git commit -m "feat: inicia o frontend e os formatos brasileiros"`.

---

### Tarefa 3: Páginas de fornecedor

**Arquivos:**
- Criar: `frontend/src/main.jsx`, `App.jsx`, `api.js`, `useBusca.js`, `useLista.js`, `useFormulario.js`, `componentes/Cabecalho.jsx`, `Campo.jsx`, `CampoFormatado.jsx`, `Mensagem.jsx`, `Tabela.jsx`, `paginas/Fornecedores.jsx`, `FornecedorFormulario.jsx` e `NaoEncontrada.jsx`
- Alterar: `frontend/vite.config.js` (acrescentar `setupFiles: './testes/preparo.js'`)
- Testar: `frontend/testes/preparo.js`, `apoio.jsx`, `fornecedor.test.jsx` e `aplicacao.test.jsx`

**Interfaces:**
- Usa: `formatarCnpj` e `formatarTelefone`.
- Produz em `api.js`: `buscar(caminho)`, `cadastrar(caminho, dados)`, `editar(caminho, dados)` e `excluir(caminho)`. Devolvem o JSON da API ou falham com `ErroDaApi`, que tem `message` e `erros`. `dados` pode ser objeto ou `FormData`. Também `enderecoDaImagem(caminho): string`.
- Produz: `useBusca(caminho | undefined): { dados, erro, recarregar }`. `dados` é `null` até chegar a resposta daquele caminho; `erro` é o texto da falha.
- Produz: `useLista(lista): { itens, erro, aviso, aoExcluir(item, pergunta) }`. `aviso` é `{ tipo, texto }` ou `null`.
- Produz: `useFormulario({ lista, vazio, paraTela, paraApi }): { editando, campos, erros, falha, enviando, campo(nome), mudar(nome, valor), aoEnviar }`. `campos` é `null` enquanto o cadastro a editar não chega. `campo(nome)` devolve `{ name, value, erro, aoMudar }`, prontos para o `<Campo>`. `paraApi(campos, formulario)` recebe também o elemento `<form>`.
- Produz: `<Cabecalho titulo voltar? />`, `<Campo rotulo erro? ajuda? controle? aoMudar ... />`, `<CampoFormatado formatar value aoMudar ... />`, `<Mensagem tipo?>` e `<Tabela itens erro vazio colunas linha />`. `aoMudar` recebe o texto novo. Mensagem de sucesso usa `role="status"`; de erro, `role="alert"`. A `Tabela` mostra a lista ou, no lugar dela, o erro, o texto `vazio` ou `Carregando...`.

- [x] **Passo 1: Escrever o preparo e os testes**

```js
// frontend/testes/preparo.js
// Liga uma cópia da API de verdade para cada arquivo de teste, com banco em memória.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, vi } from 'vitest';

async function portaLivre() {
  const servidor = net.createServer().listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  const { port } = servidor.address();
  servidor.close();
  await once(servidor, 'close');
  return port;
}

const uploads = fs.mkdtempSync(path.join(os.tmpdir(), 'estoque-telas-'));
const porta = await portaLivre();
const api = spawn(process.execPath, ['app.js'], {
  cwd: path.resolve(import.meta.dirname, '../../backend'),
  env: { ...process.env, PORTA: String(porta), BANCO: ':memory:', PASTA_UPLOADS: uploads },
});
let erro = '';
api.stderr.on('data', (parte) => { erro += parte; });
await Promise.race([
  once(api.stdout, 'data'),
  once(api, 'exit').then(() => {
    throw new Error(`A API não iniciou. Rode "npm install" na pasta backend e tente de novo.\n${erro}`);
  }),
]);
vi.stubEnv('VITE_API', `http://localhost:${porta}`);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

afterAll(async () => {
  api.kill();
  await once(api, 'exit');
  fs.rmSync(uploads, { recursive: true, force: true });
});
```

```jsx
// frontend/testes/apoio.jsx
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
```

```jsx
// frontend/testes/fornecedor.test.jsx
import { screen, waitFor } from '@testing-library/react';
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

  // Se faltar um número no meio, a pontuação é refeita na saída do campo.
  await user.type(campo, '{Backspace}', { initialSelectionStart: 4, initialSelectionEnd: 4 });
  expect(campo.value).toBe('12.45.678/0001-95');
  await user.tab();
  expect(campo.value).toBe('12.456.780/0019-5');
});

test('editar um fornecedor que não existe mostra o motivo', async () => {
  abrir('/fornecedores/999');
  expect((await screen.findByRole('alert')).textContent).toBe('Fornecedor não encontrado.');
  expect(screen.queryByRole('button', { name: 'Salvar' })).toBeNull();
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
```

```jsx
// frontend/testes/aplicacao.test.jsx
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { abrir, FORNECEDOR, irPeloHistorico, limparApi, naApi, preencher } from './apoio.jsx';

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
```

- [x] **Passo 2: Rodar e ver falhar**

`npm test`. Esperado: `fornecedor.test.jsx` e `aplicacao.test.jsx` falham porque `src/App.jsx` não existe; os formatos continuam passando.

- [x] **Passo 3: Implementar**

Textos do formulário, na ordem:

| Rótulo | Exemplo |
|---|---|
| Nome da Empresa | Insira o nome da empresa |
| CNPJ | 00.000.000/0000-00 |
| Endereço (campo longo) | Insira o endereço completo da empresa |
| Telefone | (00) 0000-0000 |
| E-mail | exemplo@fornecedor.com |
| Contato Principal | Nome do contato principal |

- `api.js` lê a resposta dentro do mesmo `try` do `fetch`: se outro programa responder algo que não é JSON, o aviso é o de API fora do ar.
- `useBusca` guarda o caminho junto da resposta e ignora a que chegar depois de a página mudar.
- A mensagem de sucesso vai do formulário para a lista pelo `state` do `navigate`. `useLista` a copia e limpa o histórico.
- `CampoFormatado` formata quando o cursor está no fim do texto; no meio, espera a saída do campo, e só avisa a mudança se o texto mudou.
- `mudar` apaga o erro do campo alterado. A cada envio recusado, o foco vai para o primeiro `[aria-invalid="true"]`.
- Cada formulário usa o endereço da página como `key`, para não herdar o que foi digitado em outro.
- Quando a exclusão falha, a lista também é recarregada: outra janela pode já ter excluído o item.

- [x] **Passo 4: Rodar e ver passar**

`npm test`. Esperado: todos passam, 16 deles novos.

- [x] **Passo 5: Commit**

Na raiz: `git add frontend/vite.config.js frontend/src frontend/testes` e `git commit -m "feat: páginas de fornecedor"`.

---

### Tarefa 4: Páginas de produto

**Arquivos:**
- Criar: `frontend/src/paginas/Produtos.jsx` e `ProdutoFormulario.jsx`
- Alterar: `frontend/src/App.jsx` (endereços)
- Testar: `frontend/testes/produto.test.jsx`

**Interfaces:**
- Usa: tudo o que a Tarefa 3 produz, `formatarPreco`, `formatarData`, `numeroParaApi` e `precoParaTela`.
- Produz: `/produtos`, `/produtos/novo` e `/produtos/:id`. O formulário sempre envia `FormData`.

- [x] **Passo 1: Escrever os testes**

```jsx
// frontend/testes/produto.test.jsx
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
```

- [x] **Passo 2: Rodar e ver falhar**

`npm test`. Esperado: os 11 testes de produto falham, porque `/produtos` ainda mostra "Página não encontrada".

- [x] **Passo 3: Implementar**

Textos do formulário, na ordem:

| Rótulo | Exemplo |
|---|---|
| Nome do Produto | Insira o nome do produto |
| Código de Barras | Insira o código de barras |
| Descrição (várias linhas) | Descreva brevemente o produto |
| Quantidade em Estoque | Quantidade disponível |
| Preço | 0,00 |
| Categoria | Selecione uma categoria |
| Qual categoria? (só com Outro) | Escreva a categoria |
| Data de Validade | Ajuda: Selecione a data de validade |
| Imagem do Produto | Ajuda: JPG, PNG ou WebP de até 5 MB |

Ao editar um produto com imagem, a miniatura aparece com a caixa `Remover a imagem atual`.

`numeroParaApi` vale para o preço e para a quantidade.

Se `formulario.elements.dataValidade.validity.badInput` for verdadeiro, a tela envia `incompleta` como data. A API recusa, e o aviso aparece junto do campo.

- [x] **Passo 4: Rodar e ver passar**

`npm test`. Esperado: todos passam, 11 deles novos.

- [x] **Passo 5: Commit**

Na raiz: `git add frontend/src frontend/testes` e `git commit -m "feat: páginas de produto"`.

---

### Tarefa 5: Páginas de associação

**Arquivos:**
- Criar: `frontend/src/useAcao.js`, `frontend/src/componentes/AbasDaAssociacao.jsx`, `Detalhes.jsx`, `Escolha.jsx`, `frontend/src/paginas/AssociacaoPorProduto.jsx` e `AssociacaoPorFornecedor.jsx`
- Alterar: `frontend/src/App.jsx` (endereços e clique duplo) e `frontend/src/useLista.js` (passa a usar `useAcao`)
- Testar: `frontend/testes/associacao.test.jsx`

**Interfaces:**
- Usa: `useBusca`, `cadastrar`, `excluir`, `enderecoDaImagem`, `Cabecalho`, `Campo`, `Mensagem` e `formatarCnpj`.
- Produz: `/associacao/produto/:id?` e `/associacao/fornecedor/:id?`. `/associacao` leva à primeira, e `/` leva a `/produtos`.
- Produz: `useAcao(busca, avisoInicial?): { aviso, executando, executar(acao) }`. `busca` é o resultado de `useBusca`. Executa a ação, guarda a mensagem e recarrega a lista. É a parte que `useLista` e a associação têm em comum.

- [x] **Passo 1: Escrever os testes**

```jsx
// frontend/testes/associacao.test.jsx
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
```

- [x] **Passo 2: Rodar e ver falhar**

`npm test`. Esperado: os 13 testes de associação falham, porque os endereços não existem.

- [x] **Passo 3: Implementar**

O título das duas páginas é `Associação de Fornecedor a Produto`, e as abas são `Por produto` e `Por fornecedor`. Os dados do produto ficam numa região chamada `Detalhes do Produto`, com `Nome do Produto`, `Código de Barras`, `Descrição` e a miniatura. A lista se chama `Fornecedores Associados` e tem as colunas `Nome do Fornecedor` e `CNPJ`. O botão mostra `Desassociar`.

As listas de escolha começam em `Selecione um produto` e `Selecione um fornecedor`. Cada opção traz também o código de barras ou o CNPJ, porque os nomes podem se repetir. A parte que associa usa o id do produto como `key`, para a escolha e a mensagem não passarem de um produto para outro.

`Associar Fornecedor` só fica ativo com um fornecedor escolhido e sem outra ação em andamento. Em `App.jsx`, a área principal ignora cliques com `detail` maior que 1. Cliques feitos pelo teclado têm `detail` 0 e continuam valendo.

- [x] **Passo 4: Rodar e ver passar**

`npm test`. Esperado: todos passam, 13 deles novos.

- [x] **Passo 5: Commit**

Na raiz: `git add frontend/src frontend/testes` e `git commit -m "feat: páginas de associação"`.

---

### Tarefa 6: Visual, conferência no navegador e README

**Arquivos:**
- Criar: `frontend/src/estilos.css`, `docs/imagens/produtos.png`, `docs/imagens/associacao.png`
- Alterar: `README.md`

- [x] **Passo 1: Escrever o CSS**

Fundo claro, uma cor de destaque, fonte do sistema. Contraste de texto de pelo menos 4,5 para 1. Foco do teclado sempre visível. Em janela estreita, a tabela rola para o lado e o resto da página não.

- [x] **Passo 2: Conferir no navegador de verdade**

Com a API em banco temporário e o Vite, percorrer os nove cenários no Edge, em 1280 e em 400 pontos de largura. Esperado: nenhum erro no console, nenhuma rolagem lateral da página e as mensagens exatas. Olhar cada tela e corrigir o que estiver ruim.

- [x] **Passo 3: Conferir a versão final**

`npm run build`. Esperado: termina sem erro nem aviso.

- [x] **Passo 4: Atualizar o `README.md`**

O que o sistema faz, com as duas imagens; como rodar a API e as telas em dois terminais; como testar cada parte; o que fazer se as telas avisarem que não falam com a API; links para os dois desenhos.

- [x] **Passo 5: Commit**

Na raiz: `git add README.md docs/imagens frontend/src` e `git commit -m "feat: visual das telas e instruções de uso"`.

- [x] **Passo 6: Conferir como quem baixa o projeto pela primeira vez**

Clonar numa pasta temporária e seguir o README à risca. Esperado: os testes das duas partes passam, as telas abrem e mostram os dados da API, e o clone não contém a apostila, o vídeo, `dados/`, `uploads/` nem `dist/`.

---

## Mudanças depois da revisão final

As mudanças feitas nas telas durante a construção e a revisão já estão no texto acima. No backend, a revisão encontrou um teste instável: o do banco ocupado por outro programa falhava em cerca de uma a cada três execuções. O programa simulado desistia na primeira tentativa; agora ele espera a vez, como a API.
