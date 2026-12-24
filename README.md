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

## Como testar

Os testes automáticos usam um banco temporário e não mexem nos seus dados. Os das telas usam a API de verdade, então rode `npm install` nas duas pastas antes.

```bash
cd backend
npm test
```

```bash
cd frontend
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

A API não tem login. Por isso, ela só responde a pedidos feitos no próprio computador. Não a publique na internet.
