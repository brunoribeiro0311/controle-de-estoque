FACULDADE GRAN (https://faculdade.grancursosonline.com.br/)

Projeto Disciplina Projeto Integrador

# Controle de estoque

Sistema para cadastrar produtos e fornecedores e registrar quais fornecedores vendem cada produto. Este repositório tem, por enquanto, o backend: uma API em Node.js com banco de dados SQLite. O frontend em React será a próxima parte.

## Como rodar

Você precisa do [Node.js](https://nodejs.org/) 24 ou mais novo. No terminal, a partir da pasta do projeto:

```bash
cd backend
npm install
npm start
```

O terminal mostra `Servidor rodando em http://localhost:3000/`. Para parar, use `Ctrl + C`.

O banco é criado sozinho em `backend/dados/` e as imagens dos produtos ficam em `backend/uploads/`. As duas pastas ficam só no seu computador, fora do Git. Para começar do zero, pare o servidor e apague as duas.

## Como testar

Os testes automáticos usam um banco temporário e não mexem nos seus dados:

```bash
cd backend
npm test
```

Para testar pelo Postman:

1. Deixe o servidor rodando.
2. No Postman, clique em **Import** e escolha o arquivo `backend/postman/estoque.postman_collection.json`.
3. Rode as pastas na ordem. A última apaga o que as outras criaram.

## Endereços e regras

A lista de endereços da API, as mensagens e as regras de cada campo estão em [docs/desenho-backend.md](docs/desenho-backend.md).

A API não tem login. Por isso, ela só responde a pedidos feitos no próprio computador. Não a publique na internet.
