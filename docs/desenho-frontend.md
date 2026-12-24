# Desenho do frontend

Aprovado em 24/12/2026.

## O que é e para que serve

São as telas do controle de estoque, em React. Elas usam a [API](desenho-backend.md) para cadastrar fornecedores e produtos e associar uns aos outros.

O frontend completa a Fase 2 da disciplina, entra no portfólio e, com o backend, é o ponto de partida da Fase 3.

## Objetivos

- Atender pelas telas aos nove cenários da apostila, com os títulos, campos, botões e mensagens no texto exato.
- Cadastrar, listar, editar e excluir fornecedores e produtos.
- Associar e desassociar fornecedores de um produto, com consulta nos dois sentidos.
- Instalar e rodar com dois comandos: `npm install` e `npm start`.

Vale aqui o mesmo critério do backend: o projeto falha, mesmo funcionando, se o código for difícil de entender e adaptar.

## Fora do escopo

Login, busca, paginação e publicação na internet. O uso pelo celular também fica fora, porque a API atende só ao próprio computador.

A publicação na internet e o uso pelo celular vieram depois, com senha, e têm um [desenho próprio](desenho-online.md).

## Caminhos considerados

| Caminho | A favor | Contra |
|---|---|---|
| **React com Vite (escolhido)** | É indicado pelo site do React para criar um projeto do zero, e o código das telas é o mesmo React do curso | Não é o comando que está na apostila |
| `create-react-app` | É o que a apostila manda usar | A equipe do React o [descontinuou para projetos novos](https://react.dev/blog/2025/02/14/sunsetting-create-react-app) em fevereiro de 2025 |
| Next.js | Sugestão opcional da apostila | Traz um segundo servidor, sem necessidade, porque a API já existe |

## Páginas

O menu tem três itens, um para cada página pedida pela apostila: Produtos, Fornecedores e Associação.

| Página | Endereço | O que mostra |
|---|---|---|
| Produtos | `/produtos` | Lista com imagem, nome, código de barras, categoria, quantidade, preço e validade. Cada linha tem Fornecedores, Editar e Excluir |
| Cadastro de Produto | `/produtos/novo` e `/produtos/:id` | Formulário para cadastrar ou editar |
| Fornecedores | `/fornecedores` | Lista com nome, CNPJ, telefone, e-mail e contato. Cada linha tem Produtos, Editar e Excluir |
| Cadastro de Fornecedor | `/fornecedores/novo` e `/fornecedores/:id` | Formulário para cadastrar ou editar |
| Associação por produto | `/associacao/produto/:id` | Dados do produto, escolha do fornecedor e fornecedores associados |
| Associação por fornecedor | `/associacao/fornecedor/:id` | Dados do fornecedor e produtos que ele fornece |

A página inicial é a lista de produtos.

## Regras das telas

**Validação.** Quem valida é a API. A tela mostra cada erro junto do campo e leva o cursor ao primeiro deles. O que foi digitado continua no formulário.

**Mensagens.** Depois de salvar, a pessoa volta para a lista, que mostra a mensagem de sucesso e o cadastro. Quando algo é recusado, a mensagem aparece perto do botão. Se a API estiver desligada, a tela diz isso em vez de ficar parada.

**CNPJ e telefone.** Ganham pontuação enquanto são digitados. O CNPJ aceita letras. Texto com letras no telefone, como um ramal, fica como foi digitado, para a API recusar em vez de virar outro número.

**Preço e quantidade.** São opcionais. A apostila cita o preço na Fase 2, mas não o põe no formulário. Ele aceita `19,90`, `1.234,56` e `19.90`. A quantidade é um número inteiro e também aceita o ponto de milhar, como em `1.000`.

**Categoria.** Eletrônicos, Alimentos, Vestuário e Outro. Ao escolher Outro, aparece um campo para escrever a categoria.

**Validade.** Usa o campo de data do navegador, que não mostra o texto de exemplo da apostila. Por isso, "Selecione a data de validade" aparece logo abaixo dele. Uma data digitada pela metade é recusada, em vez de ser gravada como vazia.

**Imagem.** Pode ser enviada, trocada e removida.

**Exclusão.** Pede confirmação e avisa que as associações também serão apagadas. Desassociar não pede, porque basta associar de novo.

**Associação.** A lista de escolha mostra todos os fornecedores, inclusive os já associados. Sem isso, o cenário da associação repetida não poderia acontecer. O botão só funciona com um fornecedor escolhido.

**Clique duplo.** Vale só o primeiro clique. Ao desassociar, a linha some e a de baixo sobe; sem essa regra, o segundo clique desassociaria também o fornecedor seguinte.

## Mudanças na API

- **Só as telas podem usá-la pelo navegador.** Pedidos vindos de outro site recebem o código 403. O Postman continua funcionando.
- **O navegador não guarda as respostas com dados.** Assim, as listas mostram sempre a situação atual.
- **A imagem de um produto pode ser removida.** Ao editar, o campo `removerImagem` com o valor `true` apaga a imagem atual. Se uma imagem nova vier junto, vale a nova.

## Decisões técnicas

- **Bibliotecas:** React e React Router, que cuida dos endereços das páginas. O visual usa CSS próprio.
- **Endereço da API:** `http://localhost:3000`, definido num lugar só, em `frontend/src/api.js`.
- **Testes automáticos:** abrem as telas num navegador simulado e usam a API de verdade, com um banco temporário. Por isso, precisam do backend instalado.

## Limites conhecidos

- Sair de um formulário descarta o que foi digitado, sem perguntar.
- Se duas janelas editarem o mesmo cadastro, vale o que for salvo por último.
- Em janelas estreitas, as tabelas rolam para o lado para mostrar os botões.

## Origem das decisões

A apostila define os campos, os textos e os cenários. Foram decisões deste projeto: a troca do `create-react-app` pelo Vite, o campo de preço, a remoção da imagem, a volta à lista depois de salvar e a consulta por fornecedor em página própria.
