# Plano de construção da versão online

> **Para quem executar com um agente:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development ou superpowers:executing-plans para executar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhamento.

**Objetivo:** publicar o controle de estoque na Cloudflare, com senha, usando o mesmo código da versão do computador.

**Arquitetura:** um Worker confere a senha, entrega as telas já montadas e repassa `/api` a um Durable Object. Nele roda a API do backend, com Express, sobre o SQLite do próprio objeto. Ao montar, o Vite troca `banco.js` e `arquivos.js` pelos da pasta `online/src`.

**Tecnologias:** `cf` 1.4, plugin da Cloudflare para o Vite 2.2, Vite 8. Nos testes, o executor do próprio Node.js e o `@cloudflare/test-server`, que abre o projeto montado no motor da Cloudflare.

**Desenho:** [desenho-online.md](desenho-online.md). Quem executa lê os dois.

## Regras gerais

- Dependências, só na pasta `online` e só de desenvolvimento: `cf@^1.4.0`, `@cloudflare/vite-plugin@^2.2.3`, `@cloudflare/test-server@^0.3.2` e `vite@^8.4.6`. Backend e frontend não ganham nenhuma.
- A versão do computador não muda para quem a usa: os 49 testes do backend e os 45 das telas continuam passando.
- Arquivos, funções, variáveis e textos em português, com aspas simples e ponto e vírgula. Comentário só onde o código não se explica sozinho.
- A senha, o número da conta e o e-mail nunca entram no Git nem aparecem nos registros.
- Antes de qualquer comando que fale com a Cloudflare, `cf auth whoami` precisa mostrar a conta do dono do projeto. O Wrangler não é usado.
- Nada de `git add .`: arquivos e pastas são sempre citados pelo nome. Cada commit termina com a linha `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Pontos que o desenho não detalha e que mais podem falhar

1. Robôs enviam formulários a endereços ao acaso. Isso não pode gastar as tentativas e trancar quem sabe a senha (Tarefa 3).
2. Um link como `//outro-site.com` não pode levar a outro site depois da entrada (Tarefa 3).
3. Clicar duas vezes em Entrar, ou entrar em duas abas, não pode dar erro (Tarefa 3).
4. Publicado sem senha, o site não pode abrir (Tarefa 3).
5. Voltar no navegador depois de Sair não pode mostrar os dados (Tarefa 3 e conferência final).
6. Uma foto grande pedida por um aparelho lento não pode ficar inteira na memória (Tarefa 2).
7. As telas publicadas não podem procurar a API em `localhost` (Tarefa 4).
8. Publicar de novo não pode apagar os dados (conferência final).

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `backend/src/tabelas.js` | As tabelas, usadas pelas duas versões |
| `backend/src/arquivos.js` | Guarda, publica e apaga imagens na pasta do computador |
| `online/cloudflare.config.ts` | O que a Cloudflare precisa saber: nome, senha, telas e banco |
| `online/vite.config.js` | Monta o projeto e troca os dois arquivos do backend |
| `online/src/worker.js` | Recebe os pedidos: senha, telas e API |
| `online/src/senha.js` | Confere a senha, limita tentativas e cria a sessão |
| `online/src/entrar.html` | Página que pede a senha |
| `online/src/estoque.js` | A API do backend dentro do Durable Object |
| `online/src/banco.js`, `online/src/arquivos.js` | Dados e imagens no banco da Cloudflare |
| `online/testes/` | `apoio.js`, `usar-online.js` e um arquivo de teste por assunto |
| `frontend/.env.online` | O que muda nas telas |

---

### Tarefa 1: Separar no backend o que guarda os dados

**Arquivos:**
- Criar: `backend/src/tabelas.js`, `backend/src/arquivos.js`, `backend/testes/comum.js`, `backend/testes/pasta.test.js`
- Alterar: `backend/src/banco.js`, `backend/src/imagens.js`, `backend/src/aplicacao.js`, `backend/src/controllers/produtoController.js`, `backend/testes/apoio.js`, `backend/testes/imagem.test.js`, `backend/testes/associacao.test.js`

**Interfaces:**
- Produz: `tabelas.js` exporta o texto SQL das três tabelas.
- Produz: `arquivos.js` exporta `publicar` (tratador do Express para `/uploads`), `guardar(buffer, tipo): string` (devolve `/uploads/<uuid>.<tipo>`) e `apagar(caminho)`.
- Produz: `imagens.js` passa a exportar só `receber` e `tipoDaImagem`.
- Produz: `comum.js` exporta `fornecedor(mudancas)`, `produto(mudancas)`, `formulario(campos, arquivo, nome)`, `PNG` e `enviar(endereco, metodo, corpo, cabecalhos): Promise<{ status, corpo, cabecalhos }>`. O `apoio.js` os repassa.

É uma reorganização: nenhum comportamento muda, e os testes que já existem são a prova.

- [x] **Passo 1: Rodar os testes antes de mexer**

Em `backend/`: `npm test`. Esperado: 49 passam.

- [x] **Passo 2: Separar o código**

`aplicacao.js` troca `express.static(imagens.PASTA)` por `arquivos.publicar`. O controller de produto chama `arquivos.guardar` e `arquivos.apagar`.

- [x] **Passo 3: Preparar os testes para as duas versões**

Consultar o banco pode demorar na versão online. Por isso, os testes usam `await limparBanco()` e `await arquivosGuardados()`.

Vão de `imagem.test.js` para `pasta.test.js`, sem mudar, os dois testes que mexem direto na pasta e no banco do computador: `excluir apaga a imagem, mesmo que o arquivo já tenha sumido` e `se o banco não gravar, a imagem nova não fica na pasta e a atual continua`.

- [x] **Passo 4: Rodar e ver passar**

`npm test` em `backend/`: 49 passam. `npm test` em `frontend/`: 45 passam.

- [x] **Passo 5: Commit**

`git add backend/src backend/testes` e `git commit -m "refactor: separa no backend o que guarda dados e imagens"`.

---

### Tarefa 2: A API na Cloudflare

**Arquivos:**
- Criar: `online/package.json`, `online/cloudflare.config.ts`, `online/vite.config.js`, `online/src/banco.js`, `online/src/arquivos.js`, `online/src/estoque.js`, `online/src/worker.js`
- Alterar: `.gitignore` (acrescentar `online/.env`, `online/.cloudflare/` e `online/telas/`)
- Testar: `online/testes/apoio.js`, `online/testes/usar-online.js`, `online/testes/imagens.test.js`

**Interfaces:**
- Consome: tudo o que a Tarefa 1 produz.
- Produz: `banco.js` exporta `conectar({ sql })` e `prepare(texto)`, que devolve `all(...valores)`, `get(...valores)` e `run(...valores): { changes }`. Aceita `?` e `:nome`, como os controllers usam.
- Produz: `arquivos.js` exporta `publicar`, `guardar` e `apagar`, como o do backend, e `abrir(caminho): Response | null`.
- Produz: `estoque.js` exporta a classe `Estoque`. O objeto usado é sempre o de nome `estoque`.
- Produz: o Worker responde `/api/<caminho>` com a resposta da API para `/<caminho>`.
- Produz em `apoio.js`: as mesmas funções do `apoio.js` do backend, mais `abrirPagina(caminho, opcoes): Promise<Response>`, que não segue redirecionamentos, e `consultar(sql, ...valores): Promise<object[]>`, que lê o banco online.

Os comandos de `package.json`:

```json
{
  "telas": "npm --prefix ../frontend run build -- --mode online --outDir ../online/telas --emptyOutDir",
  "montar": "npm run telas && cf build",
  "start": "npm run montar && vite preview --open",
  "test": "npm run montar && node --import ./testes/usar-online.js --test \"testes/*.test.js\" \"../backend/testes/{fornecedor,produto,associacao,imagem}.test.js\"",
  "publicar": "npm run telas && cf deploy --secrets-file .env"
}
```

- [x] **Passo 1: Escrever os testes**

`usar-online.js` registra, com `registerHooks`, a troca do `./apoio` pedido pelos testes do backend pelo desta pasta.

Em `imagens.test.js`:

```js
test('uma foto de 5 MB volta igual e fica guardada no navegador', async () => {
  const foto = Buffer.concat([PNG, randomBytes(5 * 1024 * 1024 - PNG.length)]);
  const { imagem } = (await pedir('POST', '/produtos', formulario(produto(), foto))).corpo.produto;
  const resposta = await abrirPagina(`/api${imagem}`);
  assert.equal(resposta.status, 200);
  assert.equal(resposta.headers.get('content-type'), 'image/png');
  assert.match(resposta.headers.get('cache-control'), /^private, max-age=\d+, immutable$/);
  assert.ok(Buffer.from(await resposta.arrayBuffer()).equals(foto));
});

test('se o banco não gravar, a imagem nova não fica guardada e a atual continua', async (t) => {
  const { id, imagem } = (await pedir('POST', '/produtos', formulario(produto(), PNG))).corpo.produto;
  for (const acao of ['INSERT', 'UPDATE']) {
    await consultar(`CREATE TRIGGER falha_${acao} BEFORE ${acao} ON produtos BEGIN SELECT RAISE(ABORT, 'falha de teste'); END`);
    t.after(() => consultar(`DROP TRIGGER falha_${acao}`));
  }
  const cadastro = await pedir('POST', '/produtos', formulario(produto({ codigoBarras: '111' }), PNG));
  const edicao = await pedir('PUT', `/produtos/${id}`, formulario(produto(), PNG));
  assert.deepEqual([cadastro.status, edicao.status], [500, 500]);
  assert.deepEqual(await arquivosGuardados(), [path.basename(imagem)]);
});

test('a imagem é lida do banco aos poucos, no ritmo de quem recebe', async () => {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('CREATE TABLE imagens (nome TEXT PRIMARY KEY, conteudo BLOB NOT NULL) STRICT');
  let partes = 0;
  conectar({
    sql: {
      exec(comando, ...valores) {
        if (comando.includes('substr')) partes += 1;
        const linhas = sqlite.prepare(comando).all(...valores);
        return { toArray: () => linhas, one: () => linhas[0] };
      },
    },
  });
  const leitor = abrir(guardar(Buffer.alloc(3 * 1024 * 1024, 7), 'png')).body.getReader();
  await leitor.read();
  assert.ok(partes <= 2, `leu ${partes} partes de uma vez`);
});
```

- [x] **Passo 2: Rodar e ver falhar**

Em `online/`: `npm install` e `npm test`. Esperado: a montagem falha, porque o Worker ainda não existe.

- [x] **Passo 3: Implementar**

Em `cloudflare.config.ts`: nome `controle-de-estoque`, `compatibilityDate: '2026-12-17'`, `assets` com `notFoundHandling: 'single-page-application'` e `runWorkerFirst: ['/*', '!/assets/*', '!/icone.svg']`, `env` com `SENHA` (`bindings.secret()`), `TELAS` (`bindings.assets()`) e `ESTOQUE` (`bindings.durableObject`), `exports` com `Estoque` em `storage: 'sqlite'` e `observability: { enabled: true }`.

Em `vite.config.js`: `publicDir: 'telas'` e dois `resolve.alias`, `/^\.{1,2}\/banco$/` e `/^\.{1,2}\/arquivos$/`, que apontam para `online/src`.

Em `estoque.js`: a API chama `listen(3000)` uma vez, ao carregar. A classe cria as tabelas e `imagens (nome TEXT PRIMARY KEY, conteudo BLOB NOT NULL) STRICT`, liga o `banco.js` ao seu armazenamento e responde com `handleAsNodeRequest(3000, pedido)`. Antes disso, um pedido de `/uploads/` tenta `abrir`: pelo Express, a imagem inteira iria para a memória, mesmo com o aparelho parado.

Em `arquivos.js`, `abrir` devolve um `ReadableStream` que, a cada `pull`, lê 256 KB com `substr(conteudo, inicio, tamanho)`.

No Worker, o cabeçalho `Origin` é tirado antes de chamar a API, que só conhece os endereços do computador. A conferência entra na Tarefa 3.

- [x] **Passo 4: Rodar e ver passar**

`npm test`. Esperado: 38 passam (3 novos e 35 do backend).

- [x] **Passo 5: Commit**

`git add online .gitignore`, conferindo antes com `git status` que `.env`, `telas` e `.cloudflare` ficaram de fora, e `git commit -m "feat: API do backend roda na Cloudflare"`.

---

### Tarefa 3: A senha

**Arquivos:**
- Criar: `online/src/senha.js`, `online/src/entrar.html`
- Alterar: `online/src/worker.js`, `online/src/estoque.js`, `online/testes/apoio.js`
- Testar: `online/testes/senha.test.js`, `online/testes/entrada.test.js`, `online/testes/falhas.test.js`

**Interfaces:**
- Produz: `senha.js` exporta `DURACAO` (12 horas, em segundos), `criarPorteiro(): (tentativa, senha) => 'certa' | 'errada' | 'esperar'`, `criarSessao(senha): string` e `sessaoValida(sessao: string | undefined, senha): boolean`.
- Produz: a classe `Estoque` ganha `tentarSenha(tentativa)`, que devolve o que o porteiro responde.
- Produz: cookie `__Host-sessao`, com `Path=/; HttpOnly; Secure; SameSite=Lax`.
- Produz em `apoio.js`: `SENHA`; `iniciar()` entra com ela, e `pedir` leva o cookie. `abrirPagina` só leva com `{ dentro: true }`.

Textos exatos:

| Situação | Código | Texto |
|---|---|---|
| Senha errada | 401 | Senha incorreta. |
| Tentativas demais | 429 | Muitas tentativas. Espere um minuto e tente de novo. |
| API sem entrada válida | 401 | Sua entrada terminou. Entre de novo em outra aba e repita, ou recarregue esta página. |
| Pedido de outro site | 403 | Este site não pode usar a API. |
| Site sem senha definida | 503 | Falta definir a senha deste site. |
| Durable Object fora do ar | 503 | O site está reiniciando. Espere um instante e tente de novo. |

- [x] **Passo 1: Escrever os testes**

Em `senha.test.js`, com o relógio simulado (`mock.timers`):

```js
test('a sessão vale por 12 horas e só para a senha com que foi criada', () => {
  mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const sessao = criarSessao('certa');
  assert.equal(sessaoValida(sessao, 'certa'), true);
  assert.equal(sessaoValida(sessao, 'outra'), false);
  mock.timers.tick(12 * 60 * 60 * 1000 - 1);
  assert.equal(sessaoValida(sessao, 'certa'), true);
  mock.timers.tick(1);
  assert.equal(sessaoValida(sessao, 'certa'), false);
});

test('sessão inventada ou alterada não vale', () => {
  const [fim, assinatura] = criarSessao('certa').split('.');
  for (const sessao of [undefined, '', 'x', fim, `${fim}.`, `.${assinatura}`, `${Number(fim) + 1}.${assinatura}`, `Infinity.${assinatura}`]) {
    assert.equal(sessaoValida(sessao, 'certa'), false, String(sessao));
  }
});

test('depois de 20 senhas erradas em um minuto, nem a certa entra até ele passar', () => {
  mock.timers.enable({ apis: ['Date'] });
  const conferir = criarPorteiro();
  for (let vez = 0; vez < 20; vez += 1) assert.equal(conferir('errada', 'certa'), 'errada');
  assert.equal(conferir('certa', 'certa'), 'esperar');
  mock.timers.tick(60 * 1000);
  assert.equal(conferir('certa', 'certa'), 'certa');
});

test('acertar a senha não gasta tentativas', () => {
  const conferir = criarPorteiro();
  for (let vez = 0; vez < 50; vez += 1) assert.equal(conferir('certa', 'certa'), 'certa');
});
```

Em `entrada.test.js`:

- `sem entrar, qualquer página mostra o pedido de senha`: `/`, `/produtos`, `/index.html`, `/api` e `/nao-existe` respondem 401 com `type="password"` e sem `id="root"`.
- `sem entrar, a API não mostra nem muda dados`: `GET /api/produtos`, `GET` da imagem, `POST`, `PUT` e `DELETE` respondem 401 com o texto da tabela, e o produto continua igual.
- `a senha certa abre a página pedida`: `POST /produtos/7?x=1` responde 303 para o mesmo endereço e com o cookie; `GET /produtos/7` com ele responde 200 com `id="root"`.
- `espaços em volta da senha não atrapalham`: teclados de celular os acrescentam.
- `entrar de novo, já tendo entrado, funciona`: 303.
- `depois de entrar, ninguém é levado a outro site`: `POST //exemplo.com.br/x` responde 303 para o próprio endereço.
- `a senha errada volta ao pedido, com o aviso`: 401, `Senha incorreta.` e nenhum cookie.
- `um envio sem senha não gasta tentativas`: 25 `POST /wp-login.php` e, depois, a senha certa responde 303.
- `depois de 20 senhas erradas, pede para esperar`: 429 com o texto da tabela, e quem já entrou continua usando a API.
- `Sair encerra a entrada no navegador`: `POST /sair` responde 303 para `/`, com o cookie vazio e `Max-Age=0`.
- `outro site não usa a API nem envia a senha`: `Origin` `https://exemplo.com.br` ou `null` recebe 403; o do próprio site é aceito.
- `na internet, http passa para https`: `http://estoque.exemplo.com.br/produtos?x=1` responde 301 para o mesmo endereço com `https`.
- `na internet, as telas usam a API`: com o `Origin` do próprio site, em `https`, um cadastro responde 201. Em `localhost`, a API aceitaria o `Origin`, e a falha não apareceria.
- `as páginas saem protegidas`: `Cache-Control: no-store`, `X-Robots-Tag: noindex` e `frame-ancestors 'none'` na política de conteúdo.

Em `falhas.test.js`, cada um com seu servidor:

- `sem senha definida, nada abre`: com `SENHA` vazia, `/` e `/api/produtos` respondem 503.
- `se a API cair, a resposta explica`: com um Durable Object que sempre falha, `/api/produtos` responde 503 em JSON, e a entrada, 503 na página da senha.

- [x] **Passo 2: Rodar e ver falhar**

`npm test`. Esperado: `senha.test.js` falha por não achar o módulo; os outros, por receberem 200 no lugar de 401.

- [x] **Passo 3: Implementar**

A comparação da senha e a da assinatura usam `timingSafeEqual` sobre o SHA-256 dos dois lados. A sessão é `<fim em milissegundos>.<HMAC-SHA256 do fim, com a senha como chave>`. O porteiro guarda os horários dos erros na memória do Durable Object.

A ordem no Worker: `http` para `https` (menos em `localhost` e `127.0.0.1`), senha definida, `Origin`, API, envio de formulário (`/sair` ou senha) e, por fim, a página. Toda resposta leva `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options` e `X-Robots-Tag`.

`entrar.html` usa as cores de `frontend/src/estilos.css`, tem rótulo no campo, começa com o cursor nele e mostra o aviso com `role="alert"`, ligado ao campo.

- [x] **Passo 4: Rodar e ver passar**

`npm test`. Esperado: 58 passam.

- [x] **Passo 5: Commit**

`git add online/src online/testes` e `git commit -m "feat: versão online pede senha"`.

---

### Tarefa 4: As telas

**Arquivos:**
- Criar: `frontend/.env.online`
- Alterar: `frontend/src/api.js`, `frontend/src/App.jsx`, `frontend/src/estilos.css`
- Testar: `frontend/testes/aplicacao.test.jsx`, `online/testes/entrada.test.js`

**Interfaces:**
- Produz: `VITE_API=/api`, `VITE_DICA=Confira a sua internet e tente de novo.` e `VITE_SAIR=/sair`. Sem eles, valem os da versão do computador, e não há botão Sair.

- [x] **Passo 1: Escrever os testes**

Em `aplicacao.test.jsx`:

```js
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
```

Em `entrada.test.js`: `as telas procuram a API no próprio site`: nenhum arquivo de `telas/assets` contém `localhost:3000`, e um deles contém `/api`.

- [x] **Passo 2: Rodar e ver falhar**

`npm test` em `frontend/` e em `online/`. Esperado: os três novos falham.

- [x] **Passo 3: Implementar**

O botão fica no cabeçalho, dentro de um formulário, para funcionar sem código extra.

- [x] **Passo 4: Rodar e ver passar**

Esperado: 47 em `frontend/` e 59 em `online/`.

- [x] **Passo 5: Commit**

`git add frontend/.env.online frontend/src frontend/testes online/testes` e `git commit -m "feat: telas da versão online"`.

---

### Tarefa 5: Instruções

**Arquivos:**
- Criar: `online/.env.exemplo`
- Alterar: `README.md`, `docs/desenho-backend.md`, `docs/desenho-frontend.md`

- [x] **Passo 1: Escrever**

`.env.exemplo` explica `SENHA` (longa e sem o sinal `$`, que o `cf` interpreta) e `CLOUDFLARE_ACCOUNT_ID`.

O README ganha a seção "Versão online": o que é, como experimentar no computador, publicar, trocar a senha e rodar os testes. O aviso de não publicar a API passa a valer só para a versão do computador. Os dois desenhos apontam para este em "Fora do escopo".

- [x] **Passo 2: Conferir os comandos num clone limpo**

Seguir o README do começo ao fim, menos a publicação. Esperado: tudo funciona sem passos extras.

- [x] **Passo 3: Commit**

`git add README.md docs online/.env.exemplo` e `git commit -m "docs: instruções da versão online"`.

---

## Conferência final

- [x] Os testes das três pastas passam num clone limpo.
- [x] No Edge e no Chrome, com `npm start` em `online/`: entrar, cadastrar com foto, associar, excluir, Sair e voltar. Nenhum erro no console, inclusive da política de conteúdo. Também em largura de celular.
- [x] A coleção do Postman passa na versão do computador.
- [x] `git diff main` não mostra senha, número de conta, e-mail nem dado pessoal.
- [x] Revisão do código inteiro antes de juntar à `main`.

O que a conferência mudou:

- Um teste novo cadastra com o endereço da internet, porque em `localhost` a falta de uma linha do Worker não aparecia.
- Uma foto excluída enquanto alguém a baixa deixa uma mensagem clara no registro, com teste. A versão online fica com 60 testes.
- No celular, o botão Sair fica ao lado do nome do sistema.
- `previewUrls: false` impede que uma versão antiga do site continue aberta com a senha antiga.

## Publicação

- [x] `cf auth whoami` mostra a conta certa.
- [x] `npm run publicar` termina sem erro.
- [x] No endereço publicado: pedido de senha, entrada, cadastro, foto de 5 MB, várias fotos grandes ao mesmo tempo e Sair.
- [x] Publicar de novo e ver que os dados continuam lá.
- [x] Cadastrar os exemplos.

O que a publicação mudou:

- Um endereço que não existe dentro de `/assets/` abria as telas, sem dados, para quem não tinha entrado. Era efeito de `notFoundHandling`. Sem essa opção, ele responde 404, e o próprio Worker entrega a página das telas a quem entrou. A versão online fica com 61 testes.
- Os exemplos são os mesmos das imagens do README. Foram cadastrados pelo site, e não por código do projeto.
