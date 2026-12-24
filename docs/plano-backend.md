# Plano de construção do backend

> **Para quem executar com um agente:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development ou superpowers:executing-plans para executar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhamento.

**Objetivo:** construir a API do controle de estoque, com fornecedores, produtos e a associação entre eles, atendendo aos nove cenários da apostila.

**Arquitetura:** um servidor Express com três controllers, que recebem o pedido, usam as regras de validação e gravam no SQLite. As regras são funções puras, sem Express nem banco, para poderem ser trocadas na Fase 3. Os testes sobem o servidor de verdade, com banco em memória, e fazem pedidos HTTP.

**Tecnologias:** Node.js 24 ou mais novo (com `node:sqlite` e `node:test`), Express 5, Multer 2 e cors.

**Desenho:** [desenho-backend.md](desenho-backend.md). Quem executa lê os dois.

## Regras gerais

- Dependências: só `express@^5.3.0`, `multer@^2.5.0` e `cors@^2.8.6`. Nenhuma dependência de desenvolvimento.
- JavaScript com `require`, como o `app.js` da apostila. Sem TypeScript.
- Arquivos, funções, variáveis e mensagens em português. Campos do JSON em camelCase, sem acento.
- As mensagens da apostila são copiadas do desenho, letra por letra.
- Toda resposta é JSON, menos as imagens. Erro sempre traz `mensagem`; campo inválido entra em `erros`.
- Validação falhou: status 400, `mensagem` igual a `Verifique os campos informados.` e `erros` só com os campos inválidos.
- Ordem das verificações ao editar: existe (404), campos válidos (400), não repete (409).
- Comentário só onde o código não se explica sozinho.
- Comandos rodam em `backend/`, salvo indicação. `npm test` roda todos os testes.
- A apostila e o vídeo da aula nunca entram num commit. Nada de `git add .`: arquivos e pastas são sempre citados pelo nome.
- O Git precisa de nome e e-mail configurados ([guia](git-e-github-no-vscode.md)). Se faltarem, pare e peça; não invente valores.
- Cada commit termina com a linha `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Pontos que o desenho não detalha e que mais podem falhar

1. Editar um cadastro sem mudar o CNPJ ou o código de barras deve salvar, não acusar repetição (Tarefas 3 e 4).
2. Dois produtos sem código de barras devem ser aceitos; o formulário envia o campo vazio (Tarefa 4).
3. Pedido sem corpo, ou com lista ou objeto no lugar de texto, deve responder 400 com os campos, nunca 500 (Tarefa 3).
4. Data impossível, como 30 de fevereiro, e quantidade gigante devem responder 400, nunca 500 nem outra data (Tarefa 4).
5. Arquivo que só tem nome de imagem deve ser recusado, e um cadastro recusado não pode deixar imagem esquecida na pasta (Tarefa 5).

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `backend/app.js` | Inicia o servidor |
| `backend/src/aplicacao.js` | Monta o Express: endereços, imagens públicas e tratamento de erros |
| `backend/src/banco.js` | Abre o SQLite e cria as tabelas |
| `backend/src/imagens.js` | Recebe, reconhece, guarda e apaga imagens |
| `backend/src/regras/` | `texto.js`, `cnpj.js`, `fornecedor.js` e `produto.js` |
| `backend/src/controllers/` | `fornecedorController.js`, `produtoController.js` e `associacaoController.js` |
| `backend/testes/` | `apoio.js` e um arquivo `.test.js` por assunto |
| `backend/postman/` | Coleção para importar |

---

### Tarefa 1: Servidor no ar

**Arquivos:**
- Criar: `.gitignore`, `README.md`, `backend/package.json`, `backend/app.js`, `backend/src/aplicacao.js`
- Testar: `backend/testes/apoio.js`, `backend/testes/aplicacao.test.js`

**Interfaces:**
- Produz: `src/aplicacao.js` exporta o app do Express, sem iniciar.
- Produz: `apoio.js` exporta `iniciar(): Promise<void>` (porta livre), `parar(): Promise<void>` e `pedir(metodo, caminho, corpo?): Promise<{ status, corpo, cabecalhos }>`. Objeto vai como JSON, `FormData` vai como formulário e texto vai cru como JSON. `corpo` da resposta é `null` quando ela não é JSON.
- `apoio.js` define `process.env.BANCO = ':memory:'` e `process.env.PASTA_UPLOADS` (pasta temporária) antes de carregar o app.

- [x] **Passo 1: Criar o `.gitignore` na raiz e iniciar o repositório**

```
# Material da faculdade: não publicar
Apostila*.md
*.mp4

# Dependências do Node
node_modules/

# Dados criados pelo backend
backend/dados/
backend/uploads/
```

Rodar na raiz: `git init -b main` e `git status --short`. Esperado: a apostila e o `.mp4` não aparecem.

- [x] **Passo 2: Criar o `package.json` e instalar**

Nome `estoque-backend`, `private: true`, `engines.node` igual a `>=24` e os scripts `start` (`node app.js`), `dev` (`node --watch app.js`) e `test` (`node --test`). Rodar `npm install express@5.3.0 multer@2.5.0 cors@2.8.6`, que grava as versões com `^`.

- [x] **Passo 3: Escrever os testes**

```js
test('GET / confirma que a API está no ar', async () => {
  const r = await pedir('GET', '/');
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { mensagem: 'API de controle de estoque no ar.' });
});

test('endereço inexistente responde 404', async () => {
  const r = await pedir('GET', '/nao-existe');
  assert.equal(r.status, 404);
  assert.deepEqual(r.corpo, { mensagem: 'Endereço não encontrado.' });
});

test('JSON malformado responde 400', async () => {
  const r = await pedir('POST', '/', '{"nome":');
  assert.equal(r.status, 400);
  assert.deepEqual(r.corpo, { mensagem: 'Não foi possível ler os dados enviados.' });
});

test('o frontend, em outra porta, pode chamar a API', async () => {
  const r = await pedir('OPTIONS', '/');
  assert.equal(r.cabecalhos.get('access-control-allow-origin'), '*');
  assert.match(r.cabecalhos.get('access-control-allow-methods'), /PUT.*DELETE/);
});

test('app.js não diz que está rodando quando a porta está ocupada', async () => {
  const ocupada = http.createServer().listen(0);
  await once(ocupada, 'listening');
  const { port } = ocupada.address();
  const r = await executarApp(port); // roda `node app.js` com PORTA=port até terminar
  ocupada.close();
  assert.equal(r.codigo, 1);
  assert.match(r.erro, new RegExp(`porta ${port}`));
  assert.doesNotMatch(r.saida, /rodando/);
});
```

- [x] **Passo 4: Rodar e ver falhar**

`npm test`. Esperado: falha com `Cannot find module '../src/aplicacao'`.

- [x] **Passo 5: Implementar `aplicacao.js` e `app.js`**

`aplicacao.js`, nesta ordem: `cors()`, `express.json()`, endereços, 404 e tratamento de erros. No tratamento, `erro.status` entre 400 e 499 mantém o status com a mensagem do teste de JSON malformado. O resto vai para `console.error` e responde 500 com `Erro interno no servidor.`

`app.js` usa `process.env.PORTA` ou 3000 e mostra `Servidor rodando em http://localhost:3000/`, como na apostila. No Express 5, o callback de `listen` recebe o erro: nesse caso, mostrar `Não foi possível iniciar na porta <porta>: <motivo>` e sair com código 1.

- [x] **Passo 6: Rodar e ver passar**

`npm test`. Esperado: 5 testes passam.

- [x] **Passo 7: Criar o `README.md` na raiz**

As duas primeiras linhas são as que a apostila pede: `FACULDADE GRAN (https://faculdade.grancursosonline.com.br/)` e `Projeto Disciplina Projeto Integrador`. O restante vem na Tarefa 7.

- [x] **Passo 8: Commit**

Na raiz: `git add .gitignore README.md docs backend/package.json backend/package-lock.json backend/app.js backend/src backend/testes` e `git commit -m "feat: inicia o servidor da API de estoque"`.

---

### Tarefa 2: Regra do CNPJ

**Arquivos:**
- Criar: `backend/src/regras/texto.js`, `backend/src/regras/cnpj.js`
- Testar: `backend/testes/cnpj.test.js`

**Interfaces:**
- Produz: `texto(valor): string`. Texto ou número vira texto sem espaços nas pontas; qualquer outro tipo vira `''`.
- Produz: `limparCnpj(valor): string`, em maiúsculas e sem ponto, barra, hífen ou espaço.
- Produz: `cnpjValido(cnpj): boolean`, que recebe o CNPJ já limpo.

- [x] **Passo 1: Escrever os testes**

```js
test('aceita CNPJ só com números e com letras', () => {
  for (const cnpj of ['12345678000195', '11222333000181', '12ABC34501DE35', '00000000E08G12']) {
    assert.equal(cnpjValido(cnpj), true, cnpj);
  }
});

test('recusa dígito errado, repetição, tamanho errado e letra no dígito', () => {
  for (const cnpj of ['12345678000190', '12ABC34501DE53', '00000000000000', '123', '', '12345678000A95']) {
    assert.equal(cnpjValido(cnpj), false, cnpj);
  }
});

test('limpa a pontuação e padroniza as letras', () => {
  assert.equal(limparCnpj(' 12.abc.345/01de-35 '), '12ABC34501DE35');
  assert.equal(limparCnpj(['12']), '');
});
```

- [x] **Passo 2: Rodar e ver falhar**

`node --test testes/cnpj.test.js`. Esperado: falha com `Cannot find module '../src/regras/cnpj'`.

- [x] **Passo 3: Implementar**

O formato é `/^[0-9A-Z]{12}\d{2}$/`, e os 14 caracteres não podem ser todos iguais. Os dois últimos são os dígitos: o primeiro calculado sobre 12 caracteres, o segundo sobre 13.

```js
// Regra da Receita: cada caractere vale o código ASCII menos 48 ('0' = 0, 'A' = 17).
// Os pesos vão de 2 a 9, da direita para a esquerda, e recomeçam em 2.
function digito(base) {
  const soma = [...base].reverse().reduce((total, c, i) => total + (c.charCodeAt(0) - 48) * (2 + (i % 8)), 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}
```

- [x] **Passo 4: Rodar e ver passar**

`node --test testes/cnpj.test.js`. Esperado: 3 testes passam.

- [x] **Passo 5: Commit**

`git add src/regras testes/cnpj.test.js` e `git commit -m "feat: valida CNPJ numérico e com letras"`.

---

### Tarefa 3: Fornecedores

**Arquivos:**
- Criar: `backend/src/banco.js`, `backend/src/regras/fornecedor.js`, `backend/src/controllers/fornecedorController.js`
- Alterar: `backend/src/aplicacao.js` (endereços), `backend/testes/apoio.js`
- Testar: `backend/testes/fornecedor.test.js`

**Interfaces:**
- Usa: `texto`, `limparCnpj`, `cnpjValido`, `pedir`.
- Produz: `banco.js` exporta um `DatabaseSync` aberto em `process.env.BANCO` ou `backend/dados/estoque.db`, criando a pasta se faltar.
- Produz: `validarFornecedor(corpo): { dados, erros }`. `dados` tem exatamente `nome`, `cnpj`, `endereco`, `telefone`, `email` e `contato`.
- Produz: controller com `listar`, `mostrar`, `cadastrar`, `editar` e `excluir`, todos `(req, res) => void`.
- Produz em `apoio.js`: `limparBanco(): void`, usado antes de cada teste, e `fornecedor(mudancas = {}): object`, com os dados do primeiro teste e CNPJ e telefone pontuados: `12.345.678/0001-95` e `(61) 3333-4444`.

- [x] **Passo 1: Escrever os testes**

```js
test('1º cenário: cadastra um fornecedor novo', async () => {
  const r = await pedir('POST', '/fornecedores', fornecedor());
  assert.equal(r.status, 201);
  assert.equal(r.corpo.mensagem, 'Fornecedor cadastrado com sucesso!');
  const { id, ...dados } = r.corpo.fornecedor;
  assert.equal(typeof id, 'number');
  assert.deepEqual(dados, {
    nome: 'Distribuidora Central', cnpj: '12345678000195', endereco: 'Rua das Flores, 100, Brasília - DF',
    telefone: '6133334444', email: 'contato@exemplo.com.br', contato: 'Ana Souza',
  });
});

test('2º cenário: recusa CNPJ repetido, mesmo digitado sem pontuação', async () => {
  await pedir('POST', '/fornecedores', fornecedor());
  const r = await pedir('POST', '/fornecedores', fornecedor({ cnpj: '12345678000195' }));
  assert.equal(r.status, 409);
  assert.deepEqual(r.corpo, { mensagem: 'Fornecedor com esse CNPJ já está cadastrado!' });
  assert.equal((await pedir('GET', '/fornecedores')).corpo.length, 1);
});

test('3º cenário: aponta cada campo em branco', async () => {
  const r = await pedir('POST', '/fornecedores', { nome: '   ' });
  assert.equal(r.status, 400);
  assert.deepEqual(r.corpo, {
    mensagem: 'Verifique os campos informados.',
    erros: {
      nome: 'Informe o nome da empresa.', cnpj: 'Informe o CNPJ.', endereco: 'Informe o endereço.',
      telefone: 'Informe o telefone.', email: 'Informe o e-mail.', contato: 'Informe o contato principal.',
    },
  });
});

test('3º cenário: aponta cada campo inválido', async () => {
  const r = await pedir('POST', '/fornecedores', fornecedor({ cnpj: '12.345.678/0001-90', telefone: '3333-4444', email: 'ana@' }));
  assert.equal(r.status, 400);
  assert.deepEqual(r.corpo.erros, {
    cnpj: 'CNPJ inválido.', telefone: 'Telefone inválido. Informe DDD e número.', email: 'E-mail inválido.',
  });
});

test('pedido sem corpo ou com tipo errado responde 400', async () => {
  assert.equal((await pedir('POST', '/fornecedores')).status, 400);
  const r = await pedir('POST', '/fornecedores', fornecedor({ nome: ['a'], endereco: {} }));
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.corpo.erros), ['nome', 'endereco']);
});

test('aceita celular e CNPJ com letras', async () => {
  const r = await pedir('POST', '/fornecedores', fornecedor({ cnpj: '12.abc.345/01de-35', telefone: '(61) 91234-5678' }));
  assert.equal(r.corpo.fornecedor.cnpj, '12ABC34501DE35');
  assert.equal(r.corpo.fornecedor.telefone, '61912345678');
});

test('lista em ordem alfabética e mostra um', async () => {
  await pedir('POST', '/fornecedores', fornecedor({ nome: 'Zeta' }));
  const { id } = (await pedir('POST', '/fornecedores', fornecedor({ nome: 'alfa', cnpj: '11.222.333/0001-81' }))).corpo.fornecedor;
  assert.deepEqual((await pedir('GET', '/fornecedores')).corpo.map((f) => f.nome), ['alfa', 'Zeta']);
  assert.equal((await pedir('GET', `/fornecedores/${id}`)).corpo.nome, 'alfa');
});

test('edita mantendo o próprio CNPJ e recusa o CNPJ de outro', async () => {
  const { id } = (await pedir('POST', '/fornecedores', fornecedor())).corpo.fornecedor;
  await pedir('POST', '/fornecedores', fornecedor({ cnpj: '11.222.333/0001-81' }));
  const mesmo = await pedir('PUT', `/fornecedores/${id}`, fornecedor({ nome: 'Novo nome' }));
  assert.equal(mesmo.status, 200);
  assert.equal(mesmo.corpo.mensagem, 'Fornecedor atualizado com sucesso!');
  assert.equal(mesmo.corpo.fornecedor.nome, 'Novo nome');
  assert.equal((await pedir('PUT', `/fornecedores/${id}`, fornecedor({ cnpj: '11.222.333/0001-81' }))).status, 409);
  assert.equal((await pedir('PUT', `/fornecedores/${id}`, {})).status, 400);
});

test('exclui e depois responde 404', async () => {
  const { id } = (await pedir('POST', '/fornecedores', fornecedor())).corpo.fornecedor;
  const r = await pedir('DELETE', `/fornecedores/${id}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { mensagem: 'Fornecedor excluído com sucesso!' });
  for (const metodo of ['GET', 'PUT', 'DELETE']) {
    const depois = await pedir(metodo, `/fornecedores/${id}`, metodo === 'PUT' ? fornecedor() : undefined);
    assert.equal(depois.status, 404, metodo);
    assert.deepEqual(depois.corpo, { mensagem: 'Fornecedor não encontrado.' });
  }
});
```

- [x] **Passo 2: Rodar e ver falhar**

`node --test testes/fornecedor.test.js`. Esperado: falha, porque `apoio.js` ainda não tem `limparBanco` nem `fornecedor`.

- [x] **Passo 3: Implementar**

```sql
CREATE TABLE IF NOT EXISTS fornecedores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  cnpj TEXT NOT NULL UNIQUE,
  endereco TEXT NOT NULL,
  telefone TEXT NOT NULL,
  email TEXT NOT NULL,
  contato TEXT NOT NULL
) STRICT;
```

Telefone: só os dígitos, 10 ou 11. E-mail: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`. No Express 5, `req.body` é `undefined` quando não há corpo. A repetição é verificada com um `SELECT` antes de gravar, ignorando o próprio `id` na edição. Listagem com `ORDER BY nome COLLATE NOCASE`.

- [x] **Passo 4: Rodar e ver passar**

`npm test`. Esperado: todos passam, 9 deles novos.

- [x] **Passo 5: Commit**

`git add src testes` e `git commit -m "feat: cadastro de fornecedores"`.

---

### Tarefa 4: Produtos

**Arquivos:**
- Criar: `backend/src/regras/produto.js`, `backend/src/controllers/produtoController.js`
- Alterar: `backend/src/banco.js` (tabela), `backend/src/aplicacao.js` (endereços), `backend/testes/apoio.js`
- Testar: `backend/testes/produto.test.js`

**Interfaces:**
- Usa: `texto`, `banco`, `pedir`, `limparBanco` (que passa a limpar também `produtos`).
- Produz: `validarProduto(corpo): { dados, erros }`. `dados` tem exatamente `nome`, `codigoBarras`, `descricao`, `preco`, `quantidade`, `categoria` e `dataValidade`. Opcional em branco vira `null`; quantidade em branco vira `0`.
- Produz: controller com `listar`, `mostrar`, `cadastrar`, `editar` e `excluir`.
- Produz em `apoio.js`: `produto(mudancas = {}): object`, com os dados do primeiro teste, sem `imagem`.

- [x] **Passo 1: Escrever os testes**

```js
test('1º cenário: cadastra um produto novo', async () => {
  const r = await pedir('POST', '/produtos', produto());
  assert.equal(r.status, 201);
  assert.equal(r.corpo.mensagem, 'Produto cadastrado com sucesso!');
  const { id, ...dados } = r.corpo.produto;
  assert.equal(typeof id, 'number');
  assert.deepEqual(dados, {
    nome: 'Café torrado 500 g', codigoBarras: '7891234567895', descricao: 'Pacote de café torrado e moído',
    preco: 19.9, quantidade: 10, categoria: 'Alimentos', dataValidade: '2027-06-30', imagem: null,
  });
});

test('2º cenário: recusa código de barras repetido', async () => {
  await pedir('POST', '/produtos', produto());
  const r = await pedir('POST', '/produtos', produto({ nome: 'Outro' }));
  assert.equal(r.status, 409);
  assert.deepEqual(r.corpo, { mensagem: 'Produto com este código de barras já está cadastrado!' });
});

test('3º cenário: aponta cada campo obrigatório em branco', async () => {
  const r = await pedir('POST', '/produtos', {});
  assert.equal(r.status, 400);
  assert.deepEqual(r.corpo, {
    mensagem: 'Verifique os campos informados.',
    erros: { nome: 'Informe o nome do produto.', descricao: 'Informe a descrição.', categoria: 'Informe a categoria.' },
  });
});

test('3º cenário: aponta cada campo inválido', async () => {
  const casos = [
    ['codigoBarras', ['78912A'], 'Código de barras deve ter só números.'],
    ['preco', [-1, '19,90', '1.999', 'abc', '9'.repeat(20)], 'Preço inválido. Use um valor a partir de zero, com até duas casas decimais.'],
    ['quantidade', [-1, 1.5, 'dez', '9'.repeat(20)], 'Quantidade inválida. Use um número inteiro a partir de zero.'],
    ['dataValidade', ['2026-02-30', '30/06/2027', 'amanhã'], 'Data de validade inválida.'],
  ];
  for (const [campo, valores, mensagem] of casos) {
    for (const valor of valores) {
      const r = await pedir('POST', '/produtos', produto({ [campo]: valor }));
      assert.equal(r.status, 400, `${campo}: ${valor}`);
      assert.deepEqual(r.corpo.erros, { [campo]: mensagem });
    }
  }
});

test('campos opcionais podem ficar vazios, inclusive o código de barras de dois produtos', async () => {
  const vazios = { codigoBarras: '', preco: '', quantidade: '', dataValidade: '' };
  await pedir('POST', '/produtos', produto(vazios));
  const r = await pedir('POST', '/produtos', produto(vazios));
  assert.equal(r.status, 201);
  const { codigoBarras, preco, quantidade, dataValidade } = r.corpo.produto;
  assert.deepEqual({ codigoBarras, preco, quantidade, dataValidade }, { codigoBarras: null, preco: null, quantidade: 0, dataValidade: null });
});

test('aceita preço zero e produto já vencido', async () => {
  const r = await pedir('POST', '/produtos', produto({ preco: 0, dataValidade: '2020-01-31' }));
  assert.equal(r.status, 201);
  assert.equal(r.corpo.produto.preco, 0);
});

test('lista em ordem alfabética e mostra um', async () => {
  await pedir('POST', '/produtos', produto({ nome: 'Uva' }));
  const { id } = (await pedir('POST', '/produtos', produto({ nome: 'arroz', codigoBarras: '111' }))).corpo.produto;
  assert.deepEqual((await pedir('GET', '/produtos')).corpo.map((x) => x.nome), ['arroz', 'Uva']);
  assert.equal((await pedir('GET', `/produtos/${id}`)).corpo.nome, 'arroz');
});

test('edita mantendo o próprio código de barras e recusa o de outro', async () => {
  const { id } = (await pedir('POST', '/produtos', produto())).corpo.produto;
  await pedir('POST', '/produtos', produto({ codigoBarras: '111' }));
  const mesmo = await pedir('PUT', `/produtos/${id}`, produto({ quantidade: 3 }));
  assert.equal(mesmo.status, 200);
  assert.equal(mesmo.corpo.mensagem, 'Produto atualizado com sucesso!');
  assert.equal(mesmo.corpo.produto.quantidade, 3);
  assert.equal((await pedir('PUT', `/produtos/${id}`, produto({ codigoBarras: '111' }))).status, 409);
});

test('exclui e depois responde 404', async () => {
  const { id } = (await pedir('POST', '/produtos', produto())).corpo.produto;
  const r = await pedir('DELETE', `/produtos/${id}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { mensagem: 'Produto excluído com sucesso!' });
  for (const metodo of ['GET', 'PUT', 'DELETE']) {
    const depois = await pedir(metodo, `/produtos/${id}`, metodo === 'PUT' ? produto() : undefined);
    assert.equal(depois.status, 404, metodo);
    assert.deepEqual(depois.corpo, { mensagem: 'Produto não encontrado.' });
  }
});
```

- [x] **Passo 2: Rodar e ver falhar**

`node --test testes/produto.test.js`. Esperado: falha, porque `apoio.js` ainda não tem `produto`.

- [x] **Passo 3: Implementar**

```sql
CREATE TABLE IF NOT EXISTS produtos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  codigoBarras TEXT UNIQUE,
  descricao TEXT NOT NULL,
  preco REAL,
  quantidade INTEGER NOT NULL,
  categoria TEXT NOT NULL,
  dataValidade TEXT,
  imagem TEXT
) STRICT;
```

Preço: `/^\d{1,9}(\.\d{1,2})?$/`. Quantidade: `/^\d{1,9}$/`. Data: formato `AAAA-MM-DD` e, convertida com `Date` em UTC, deve voltar ao mesmo texto, porque o JavaScript transforma 30 de fevereiro em março.

- [x] **Passo 4: Rodar e ver passar**

`npm test`. Esperado: todos passam, 9 deles novos.

- [x] **Passo 5: Commit**

`git add src testes` e `git commit -m "feat: cadastro de produtos"`.

---

### Tarefa 5: Imagem do produto

**Arquivos:**
- Criar: `backend/src/imagens.js`
- Alterar: `backend/src/controllers/produtoController.js` (`cadastrar`, `editar`, `excluir`), `backend/src/aplicacao.js`, `backend/testes/apoio.js`
- Testar: `backend/testes/imagem.test.js`

**Interfaces:**
- Produz: `receber`, middleware do Multer para um arquivo no campo `imagem`, em memória, com limite de 5 MB (`5 * 1024 * 1024`).
- Produz: `tipoDaImagem(buffer): 'jpg' | 'png' | 'webp' | null`, `guardar(buffer, tipo): string` e `apagar(caminho): void`. O caminho guardado no banco e devolvido pela API é `/uploads/<uuid>.<tipo>`.
- A pasta é `process.env.PASTA_UPLOADS` ou `backend/uploads`, criada se faltar.
- Produz em `apoio.js`: `formulario(campos, arquivo?: Buffer, nome = 'foto.png'): FormData`, `arquivosGuardados(): string[]` e `PNG: Buffer`, uma imagem PNG mínima. `limparBanco` passa a esvaziar também a pasta de imagens.

- [x] **Passo 1: Escrever os testes**

```js
test('cadastra pelo formulário e publica a imagem', async () => {
  const r = await pedir('POST', '/produtos', formulario(produto(), PNG));
  assert.equal(r.status, 201);
  assert.match(r.corpo.produto.imagem, /^\/uploads\/[0-9a-f-]{36}\.png$/);
  assert.equal(r.corpo.produto.preco, 19.9);
  const imagem = await pedir('GET', r.corpo.produto.imagem);
  assert.equal(imagem.status, 200);
  assert.equal(imagem.cabecalhos.get('content-type'), 'image/png');
});

test('reconhece a imagem pelo conteúdo, não pelo nome', () => {
  assert.equal(tipoDaImagem(PNG), 'png');
  assert.equal(tipoDaImagem(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'jpg');
  assert.equal(tipoDaImagem(Buffer.from('RIFF0000WEBPVP8 ')), 'webp');
  assert.equal(tipoDaImagem(Buffer.from('não sou imagem')), null);
  assert.equal(tipoDaImagem(Buffer.alloc(0)), null);
});

test('recusa arquivo que não é imagem e arquivo grande demais', async () => {
  const texto = await pedir('POST', '/produtos', formulario(produto(), Buffer.from('não sou imagem')));
  assert.equal(texto.status, 400);
  assert.deepEqual(texto.corpo.erros, { imagem: 'A imagem deve ser JPG, PNG ou WebP.' });
  const grande = await pedir('POST', '/produtos', formulario(produto(), Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)])));
  assert.equal(grande.status, 400);
  assert.deepEqual(grande.corpo, { mensagem: 'Verifique os campos informados.', erros: { imagem: 'A imagem deve ter no máximo 5 MB.' } });
});

test('cadastro recusado não deixa imagem na pasta', async () => {
  await pedir('POST', '/produtos', produto());
  assert.equal((await pedir('POST', '/produtos', formulario(produto({ nome: '' }), PNG))).status, 400);
  assert.equal((await pedir('POST', '/produtos', formulario(produto(), PNG))).status, 409);
  assert.deepEqual(arquivosGuardados(), []);
});

test('editar sem imagem mantém a atual; com imagem nova, apaga a antiga', async () => {
  const { id, imagem } = (await pedir('POST', '/produtos', formulario(produto(), PNG))).corpo.produto;
  assert.equal((await pedir('PUT', `/produtos/${id}`, produto())).corpo.produto.imagem, imagem);
  const nova = (await pedir('PUT', `/produtos/${id}`, formulario(produto(), PNG))).corpo.produto.imagem;
  assert.notEqual(nova, imagem);
  assert.deepEqual(arquivosGuardados(), [path.basename(nova)]);
});

test('excluir apaga a imagem, mesmo que o arquivo já tenha sumido', async () => {
  const criar = async (codigoBarras) => (await pedir('POST', '/produtos', formulario(produto({ codigoBarras }), PNG))).corpo.produto;
  const [um, dois] = [await criar('111'), await criar('222')];
  fs.rmSync(path.join(process.env.PASTA_UPLOADS, path.basename(dois.imagem)));
  for (const { id } of [um, dois]) assert.equal((await pedir('DELETE', `/produtos/${id}`)).status, 200);
  assert.deepEqual(arquivosGuardados(), []);
});
```

- [x] **Passo 2: Rodar e ver falhar**

`node --test testes/imagem.test.js`. Esperado: falha com `Cannot find module '../src/imagens'`.

- [x] **Passo 3: Implementar**

Primeiros bytes: JPG `FF D8 FF`; PNG `89 50 4E 47`; WebP `RIFF` no início e `WEBP` a partir do byte 8. O arquivo só vai para o disco depois de todas as verificações, e a imagem antiga só é apagada depois de gravar a edição.

`receber` entra só em `POST /produtos` e `PUT /produtos/:id`; pedidos em JSON passam direto. `aplicacao.js` publica a pasta em `/uploads`. No tratamento de erros, `LIMIT_FILE_SIZE` do Multer usa a mensagem do teste; os outros erros do Multer respondem 400 com `erros.imagem` igual a `Não foi possível ler a imagem enviada.`

- [x] **Passo 4: Rodar e ver passar**

`npm test`. Esperado: todos passam, 6 deles novos.

- [x] **Passo 5: Commit**

`git add src testes` e `git commit -m "feat: imagem do produto"`.

---

### Tarefa 6: Associação de fornecedor a produto

**Arquivos:**
- Criar: `backend/src/controllers/associacaoController.js`
- Alterar: `backend/src/banco.js` (tabela), `backend/src/aplicacao.js` (endereços)
- Testar: `backend/testes/associacao.test.js`

**Interfaces:**
- Usa: `texto`, `banco`, `pedir`, `limparBanco`, `fornecedor`, `produto`.
- Produz: controller com `associar`, `desassociar`, `fornecedoresDoProduto` e `produtosDoFornecedor`. As duas consultas devolvem os registros completos, em ordem alfabética.

- [x] **Passo 1: Escrever os testes**

Antes de cada teste, `limparBanco()` e o cadastro de um produto e um fornecedor, com os ids em `p` e `f`.

```js
test('1º cenário: associa um fornecedor ao produto, visível dos dois lados', async () => {
  const r = await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  assert.equal(r.status, 201);
  assert.deepEqual(r.corpo, { mensagem: 'Fornecedor associado com sucesso ao produto!' });
  const [associado] = (await pedir('GET', `/produtos/${p}/fornecedores`)).corpo;
  assert.equal(associado.nome, 'Distribuidora Central');
  assert.equal(associado.cnpj, '12345678000195');
  assert.deepEqual((await pedir('GET', `/fornecedores/${f}/produtos`)).corpo.map((x) => x.id), [p]);
});

test('2º cenário: recusa associação repetida', async () => {
  await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  const r = await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: String(f) });
  assert.equal(r.status, 409);
  assert.deepEqual(r.corpo, { mensagem: 'Fornecedor já está associado a este produto!' });
});

test('3º cenário: desassocia, e repetir responde 404', async () => {
  await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  const r = await pedir('DELETE', `/produtos/${p}/fornecedores/${f}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { mensagem: 'Fornecedor desassociado com sucesso!' });
  assert.deepEqual((await pedir('GET', `/produtos/${p}/fornecedores`)).corpo, []);
  const denovo = await pedir('DELETE', `/produtos/${p}/fornecedores/${f}`);
  assert.equal(denovo.status, 404);
  assert.deepEqual(denovo.corpo, { mensagem: 'Fornecedor não está associado a este produto.' });
});

test('responde 400 sem fornecedor escolhido e 404 para registro inexistente', async () => {
  const vazio = await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: '' });
  assert.equal(vazio.status, 400);
  assert.deepEqual(vazio.corpo.erros, { fornecedorId: 'Selecione um fornecedor.' });
  for (const [metodo, caminho, corpo, mensagem] of [
    ['POST', '/produtos/999/fornecedores', { fornecedorId: f }, 'Produto não encontrado.'],
    ['POST', `/produtos/${p}/fornecedores`, { fornecedorId: 999 }, 'Fornecedor não encontrado.'],
    ['GET', '/produtos/999/fornecedores', undefined, 'Produto não encontrado.'],
    ['GET', '/fornecedores/999/produtos', undefined, 'Fornecedor não encontrado.'],
  ]) {
    const r = await pedir(metodo, caminho, corpo);
    assert.equal(r.status, 404, `${metodo} ${caminho}`);
    assert.deepEqual(r.corpo, { mensagem });
  }
});

test('excluir um lado apaga a associação e preserva o outro', async () => {
  await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: f });
  assert.equal((await pedir('DELETE', `/fornecedores/${f}`)).status, 200);
  assert.deepEqual((await pedir('GET', `/produtos/${p}/fornecedores`)).corpo, []);

  const outro = (await pedir('POST', '/fornecedores', fornecedor())).corpo.fornecedor.id;
  await pedir('POST', `/produtos/${p}/fornecedores`, { fornecedorId: outro });
  assert.equal((await pedir('DELETE', `/produtos/${p}`)).status, 200);
  assert.deepEqual((await pedir('GET', `/fornecedores/${outro}/produtos`)).corpo, []);
});
```

- [x] **Passo 2: Rodar e ver falhar**

`node --test testes/associacao.test.js`. Esperado: os 5 testes falham com status 404, porque os endereços não existem.

- [x] **Passo 3: Implementar**

```sql
CREATE TABLE IF NOT EXISTS produto_fornecedor (
  produtoId INTEGER NOT NULL REFERENCES produtos(id) ON DELETE CASCADE,
  fornecedorId INTEGER NOT NULL REFERENCES fornecedores(id) ON DELETE CASCADE,
  PRIMARY KEY (produtoId, fornecedorId)
) STRICT;
```

O `node:sqlite` já liga as chaves estrangeiras, então a exclusão em cascata funciona sem configuração.

- [x] **Passo 4: Rodar e ver passar**

`npm test`. Esperado: todos passam, 5 deles novos.

- [x] **Passo 5: Commit**

`git add src testes` e `git commit -m "feat: associa fornecedores a produtos"`.

---

### Tarefa 7: Coleção do Postman e README

**Arquivos:**
- Criar: `backend/postman/estoque.postman_collection.json`
- Alterar: `README.md`

- [x] **Passo 1: Criar a coleção**

Formato v2.1, com as variáveis `url` (`http://localhost:3000`), `fornecedorId` e `produtoId`. Os 19 pedidos rodam na ordem, cada um conferindo o status e a mensagem do desenho. Os cadastros guardam o id para os seguintes, e a última pasta apaga o que foi criado.

| Pasta | Pedidos |
|---|---|
| Fornecedores | cadastrar (201), repetir (409), inválido (400, com `erros.cnpj`), listar, mostrar, editar |
| Produtos | cadastrar por formulário, com o campo `imagem` sem arquivo escolhido (201), repetir (409), inválido (400, com `erros.nome`), listar, mostrar, editar |
| Associação | associar (201), repetir (409), fornecedores do produto, produtos do fornecedor, desassociar |
| Limpeza | excluir produto, excluir fornecedor |

- [x] **Passo 2: Rodar a coleção duas vezes seguidas**

Com o servidor em outra porta e um banco temporário (`PORTA=3999` e `BANCO=<arquivo temporário>`): `npx --yes newman@6.2.3 run postman/estoque.postman_collection.json --env-var url=http://localhost:3999`. Esperado: 19 pedidos e nenhuma falha, nas duas vezes.

- [x] **Passo 3: Completar o `README.md`**

Depois das duas linhas da apostila: o que é o sistema; requisito (Node.js 24 ou mais novo); como instalar e rodar (`cd backend`, `npm install`, `npm start`); como testar (`npm test`); como importar a coleção no Postman; onde ficam os dados; e o link para `docs/desenho-backend.md`, com os endereços e as regras. Avisar que não há login e que a API é para uso local.

- [x] **Passo 4: Commit**

Na raiz: `git add README.md backend/postman` e `git commit -m "docs: coleção do Postman e instruções de uso"`.

- [x] **Passo 5: Conferir como quem baixa o projeto pela primeira vez**

Clonar o repositório numa pasta temporária e, no clone: `npm ci`, `npm test` e `npm start` com `PORTA=3998`. Esperado: todos os testes passam, `http://localhost:3998/` responde que a API está no ar, e o clone não contém a apostila, o vídeo, `dados/` nem `uploads/`. Encerrar o servidor e apagar a pasta temporária.

---

## Mudanças depois da revisão final

O código difere deste plano em seis pontos, todos com teste:

- a API escuta só em `127.0.0.1`, e o teste da porta ocupada usa o mesmo endereço;
- o banco espera até 2 segundos quando outro programa o está usando;
- se a gravação falhar, a imagem que acabou de ser guardada é apagada;
- as listas são ordenadas em português no JavaScript, no lugar de `COLLATE NOCASE`, por causa dos acentos;
- telefone com letras, como um ramal, é recusado;
- formulário malformado responde 400, e não 500.
