# Desenho do backend

Aprovado em 23/12/2026.

## O que é e para que serve

É a API do sistema de controle de estoque do Projeto Integrador. Ela guarda fornecedores e produtos, associa uns aos outros e atende às [telas em React](desenho-frontend.md).

O backend serve para entregar a Fase 2 da disciplina, compor o portfólio no GitHub e ser o ponto de partida da Fase 3, quando o código será adaptado para uma empresa real.

## Objetivos

- Atender aos nove cenários da apostila, com as mensagens no texto exato.
- Permitir cadastrar, listar, ver, editar e excluir fornecedores e produtos.
- Associar e desassociar fornecedores de um produto, com consulta nos dois sentidos.
- Instalar e rodar com dois comandos: `npm install` e `npm start`.

O projeto falha, mesmo funcionando, se o código for difícil de entender e adaptar.

## Fora do escopo

Login, entrada e saída de estoque e publicação na internet, porque a apostila não pede. Sem login, qualquer pessoa com acesso à API pode apagar os dados, então ela atende só ao próprio computador. Pelo navegador, ela recusa pedidos de outros sites.

A publicação na internet veio depois, com senha, e tem um [desenho próprio](desenho-online.md).

## Caminhos considerados

| Caminho | A favor | Contra |
|---|---|---|
| **Express com JavaScript (escolhido)** | Simples de ler e de adaptar na Fase 3; continua o `app.js` da apostila | A organização das pastas fica por nossa conta |
| NestJS com TypeScript | Sugestão opcional da apostila; traz a estrutura pronta e pesa mais no portfólio | Exige dominar vários conceitos próprios antes de adaptar o código |
| Node.js sem biblioteca | Nada para instalar | Rotas, leitura de formulários e envio de imagem teriam de ser escritos à mão |

## Endereços

| Endereço | GET | POST | PUT | DELETE |
|---|---|---|---|---|
| `/fornecedores` | Lista | Cadastra | | |
| `/fornecedores/:id` | Mostra | | Edita | Exclui |
| `/fornecedores/:id/produtos` | Produtos que ele fornece | | | |
| `/produtos` | Lista | Cadastra | | |
| `/produtos/:id` | Mostra | | Edita | Exclui |
| `/produtos/:id/fornecedores` | Fornecedores associados | Associa | | |
| `/produtos/:id/fornecedores/:fornecedorId` | | | | Desassocia |

As listas vêm em ordem alfabética.

## Como enviar os dados

- **Fornecedor:** em JSON.
- **Produto:** em JSON ou, para mandar a imagem junto, em formulário (`multipart/form-data`), com o arquivo no campo `imagem`.
- **Imagem ao editar:** sem o campo `imagem`, a atual continua. Para tirá-la, envie `removerImagem` com o valor `true`. Se vier também uma imagem nova, vale a nova.
- **Associação:** em JSON, com o número do fornecedor: `{ "fornecedorId": 1 }`.
- **Preço e data:** o preço usa ponto (`19.90`) e a data segue o formato `AAAA-MM-DD`. Se a pessoa digitar de outro jeito, a tela converte antes de enviar.

## Respostas

Toda resposta de cadastro, edição, exclusão ou erro traz uma `mensagem`. Quando há campos inválidos, a resposta traz também `erros`, com o nome de cada campo e o que corrigir. É isso que permite à tela mostrar o erro ao lado do campo.

```json
{
  "mensagem": "Verifique os campos informados.",
  "erros": { "cnpj": "CNPJ inválido.", "email": "E-mail inválido." }
}
```

| Situação | Código |
|---|---|
| Cadastrou ou associou | 201 |
| Listou, mostrou, editou, excluiu ou desassociou | 200 |
| Campo inválido ou em branco | 400 |
| Pedido feito por outro site aberto no navegador | 403 |
| Registro não encontrado | 404 |
| CNPJ, código de barras ou associação repetidos | 409 |

As mensagens definidas pela apostila:

- Fornecedor cadastrado com sucesso!
- Fornecedor com esse CNPJ já está cadastrado!
- Produto cadastrado com sucesso!
- Produto com este código de barras já está cadastrado!
- Fornecedor associado com sucesso ao produto!
- Fornecedor já está associado a este produto!
- Fornecedor desassociado com sucesso!

## Regras

**Fornecedor.** Todos os campos são obrigatórios: `nome`, `cnpj`, `endereco`, `telefone`, `email` e `contato`.

- O CNPJ tem os dígitos verificadores conferidos. São aceitos o formato só com números e o que inclui letras, emitido desde julho de 2026.
- CNPJ e telefone são guardados sem pontuação. Assim, o mesmo CNPJ digitado com e sem pontos conta como repetido.
- O telefone tem DDD e 8 ou 9 dígitos, para aceitar fixo e celular. Com ramal, é recusado, para os dígitos não se misturarem.

**Produto.** São obrigatórios `nome`, `descricao` e `categoria`.

- `codigoBarras` é opcional, só com números, e não pode se repetir.
- `preco` é opcional, a partir de zero e com até duas casas decimais.
- `quantidade` é um número inteiro a partir de zero. Em branco, vale zero.
- `dataValidade` é opcional e aceita datas passadas, porque pode haver produto vencido no estoque.
- `categoria` aceita qualquer texto. A lista de opções e o campo "Outro" ficam na tela.
- `imagem` é opcional: JPG, PNG ou WebP de até 5 MB.

**Associação.** Um produto pode ter vários fornecedores e um fornecedor, vários produtos. O mesmo par não se repete.

**Exclusão.** Excluir um produto ou fornecedor apaga também as associações dele, mas nunca o que está do outro lado. Excluir um produto apaga a imagem dele.

## Decisões técnicas

- **Banco:** o SQLite que já vem no Node.js, a partir da versão 24. Os dados ficam em `backend/dados/estoque.db`.
- **Imagens:** ficam na pasta `backend/uploads`.
- **Repositório:** um só, com as pastas `backend` e `frontend`.
- **Organização:** os três controllers pedidos pela apostila ficam separados das regras de validação, que não dependem do Express. Na Fase 3, dá para trocar as regras sem mexer no resto.
- **Testes automáticos:** um para cada cenário da apostila, mais os das regras acima, com o executor de testes do próprio Node.js.
- **Postman:** uma coleção pronta para importar, com todos os endereços.
- **Fora do Git:** a apostila, o vídeo da aula, o banco e as imagens enviadas.

## Limites conhecidos

- No Windows, se outro programa já usa a porta 3000 em todas as redes, a API abre sem avisar do conflito. Abrir a própria API duas vezes continua dando o aviso.
- O DDD não é conferido, só a quantidade de dígitos. Por isso, um 0800 também é aceito.
- Um fornecedor enviado como formulário, e não em JSON, recebe a resposta de que todos os campos estão em branco.
- Se outro programa estiver usando o arquivo da imagem, excluir o produto responde com erro 500, embora o cadastro já tenha sido excluído. A imagem fica na pasta.
- Um texto com mais de 1 MB no formulário de produto é recusado com a mensagem de erro da imagem.

## Origem das decisões

A apostila deixa pontos em aberto, e o professor disse na aula que completar o que não está claro é desejado. Foram decisões deste projeto: preço e código de barras opcionais, a conferência dos dígitos do CNPJ, o telefone celular, os limites da imagem, a data de validade passada e o que acontece na exclusão.
