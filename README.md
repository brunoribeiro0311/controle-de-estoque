FACULDADE GRAN (https://faculdade.grancursosonline.com.br/)

Projeto Disciplina Projeto Integrador

# Controle de estoque

Sistema para cadastrar produtos e fornecedores e registrar quais fornecedores vendem cada produto. Tem duas partes: as telas, em React, e uma API em Node.js com banco de dados SQLite.

![Lista de produtos com imagem, código de barras, categoria, quantidade, preço e validade](docs/imagens/produtos.png)

Com ele, você pode:

- cadastrar, editar e excluir produtos, com imagem, e fornecedores;
- associar fornecedores a um produto e desassociar;
- ver os fornecedores de um produto ou os produtos de um fornecedor.

![Associação de fornecedores a um produto](docs/imagens/associacao.png)

## Como rodar

Você precisa do [Node.js](https://nodejs.org/) 24 ou mais novo. A API e as telas rodam ao mesmo tempo, cada uma em um terminal. O `npm install` só é necessário na primeira vez.

**Terminal 1: a API.** A partir da pasta do projeto:

```bash
cd backend
npm install
npm start
```

Quando ela está pronta, aparece `Servidor rodando em http://localhost:3000/`.

**Terminal 2: as telas.** Também a partir da pasta do projeto:

```bash
cd frontend
npm install
npm start
```

O navegador abre sozinho em `http://localhost:5173/`. Para parar, use `Ctrl + C` em cada terminal.

Se as telas avisarem que não foi possível falar com a API, confira se o terminal 1 continua aberto e sem erro.

O banco é criado sozinho em `backend/dados/` e as imagens dos produtos ficam em `backend/uploads/`. As duas pastas ficam só no seu computador, fora do Git. Para começar do zero, pare a API e apague as duas.

## Versão online

O mesmo sistema também funciona na internet, pelo computador ou pelo celular, no plano gratuito da [Cloudflare](https://www.cloudflare.com/). Ele pede uma senha para entrar e guarda os dados lá, separados dos do seu computador. O que essa versão tem de próprio fica na pasta `online`; o resto do código é o mesmo.

**Para experimentar no computador**, rode `npm install` nas pastas `backend`, `frontend` e `online`. Depois, na pasta `online`:

1. Copie o arquivo `.env.exemplo` com o nome `.env` e escolha uma senha nele.
2. Rode `npm start`. O navegador abre em `http://localhost:4173/`.

**Para publicar na sua conta**, ainda na pasta `online`:

1. Rode `npx cf auth login` e entre na sua conta da Cloudflare.
2. Rode `npx cf auth whoami` e copie o número da conta para `CLOUDFLARE_ACCOUNT_ID`, no `.env`.
3. Rode `npm run publicar`. No fim, aparece o endereço do site. Na primeira vez, o comando pode pedir um nome para a sua conta, que faz parte do endereço.

Publicar de novo atualiza o site e mantém os dados. Para trocar a senha, mude o `.env` e publique de novo: todos precisarão entrar outra vez.

**Para mostrar o sistema sem pedir senha**, rode `npm run publicar:avaliacao`. Ele publica uma cópia separada, com endereço e dados próprios, e não mexe no site. Quem tiver o endereço dela pode mudar e excluir tudo: use só dados de exemplo.

## Como testar

Os testes automáticos usam um banco temporário e não mexem nos seus dados. Rode `npm install` nas três pastas antes: os das telas usam a API de verdade, e os da versão online, as telas e a API.

```bash
cd backend
npm test
```

```bash
cd frontend
npm test
```

```bash
cd online
npm test
```

Nos testes das telas, linhas como `409 (Conflict)` são recusas provocadas de propósito. O que vale é o resultado no fim.

Para testar a API pelo Postman:

1. Deixe a API rodando.
2. No Postman, clique em **Import** e escolha o arquivo `backend/postman/estoque.postman_collection.json`.
3. Rode as pastas na ordem. A última apaga o que as outras criaram.

## Como o projeto foi pensado

- [Desenho do frontend](docs/desenho-frontend.md): as páginas e as regras das telas.
- [Desenho do backend](docs/desenho-backend.md): os endereços da API, as mensagens e as regras de cada campo.
- [Desenho da versão online](docs/desenho-online.md): a senha, as imagens e os limites.

Na versão do computador, a API não tem senha. Por isso, ela só responde a pedidos feitos no próprio computador. Não a publique na internet: para isso existe a versão online.
