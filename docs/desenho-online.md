# Desenho da versão online

Aprovado em 24/12/2026.

## O que é e para que serve

É o mesmo controle de estoque, aberto pelo navegador em qualquer lugar e protegido por senha. Serve para mostrar o projeto a quem não vai instalá-lo, como o professor ou um recrutador, e para usá-lo pelo celular.

A versão do computador continua igual. Cada uma tem os seus próprios dados.

## Objetivos

- Abrir as telas e a API num endereço só, como `controle-de-estoque.<conta>.workers.dev`.
- Pedir a senha antes de mostrar ou mudar qualquer dado.
- Guardar os dados de forma permanente, sem custo e sem o site dormir.
- Usar as mesmas telas, regras e mensagens da versão do computador, sem copiar código.
- Publicar com um comando: `npm run publicar`.

O projeto falha, mesmo funcionando, se uma mudança na Fase 3 precisar ser feita duas vezes, uma para cada versão.

## Fora do escopo

Um login para cada pessoa, recuperação de senha, cópia de segurança para baixar e envio dos dados de uma versão para a outra. O domínio próprio vem depois e não muda o código.

## Caminhos considerados

| Caminho | A favor | Contra |
|---|---|---|
| **Cloudflare, com a API num Durable Object (escolhido)** | Grátis, não dorme, guarda dados e imagens no mesmo banco e roda a API quase sem mudança | A parte que guarda os dados só funciona na Cloudflare |
| Cloudflare, com os serviços D1 e KV | São os mais usados lá para banco e arquivos | Os controllers teriam de ser reescritos, e cada pedido teria só 10 ms de processamento, o que pode não bastar para receber uma imagem |
| Hospedagem de Node.js, como o Render | O código não muda | No plano gratuito, o site dorme sem uso e perde os dados ao reiniciar |
| Túnel até o computador | O código não muda | Só funciona com o computador ligado |

## Como funciona

```text
Navegador ──> Worker ──────────────> Durable Object
              confere a senha        API do backend
              entrega as telas       banco com os dados e as imagens
```

O **Worker** recebe todos os pedidos e repassa à API o que começa com `/api`. O **Durable Object** é um programa com banco próprio. Há um só, então todos veem o mesmo estoque.

- **O que é igual:** regras, controllers, mensagens e telas. O código é lido das pastas `backend` e `frontend`.
- **O que troca:** no backend, só dois arquivos sabem onde as coisas ficam guardadas, `banco.js` e `arquivos.js`. Na versão online, entram no lugar deles os de mesmo nome da pasta `online/src`. As tabelas são as mesmas, em `tabelas.js`.
- **O que muda nas telas:** o endereço da API, a dica de quando ela não responde e o botão Sair. Os três ficam em `frontend/.env.online`.

## Senha

- Sem ter entrado, qualquer página mostra o pedido de senha no lugar. Depois de entrar, abre a página pedida.
- A senha é uma só, para todos. Ela fica guardada na Cloudflare e em `online/.env`, que não vai para o GitHub.
- A entrada vale por 12 horas naquele navegador, ou até clicar em Sair. Trocar a senha encerra todas as entradas.
- Depois de 20 senhas erradas em um minuto, somando todo mundo, é preciso esperar. Quem já entrou não é afetado.
- Se a entrada terminar no meio de um cadastro, a tela avisa e mantém o que foi digitado.
- Pedidos vindos de outro site são recusados, como na versão do computador.

O código das telas sai sem senha, porque já é público no GitHub. Os dados e as imagens, não.

## Cópia para a avaliação

O professor precisa chamar os serviços pelo Insomnia, sem autenticação. Para isso existe uma segunda publicação, `estoque-avaliacao`: o mesmo código, sem senha, com endereço e dados próprios. O site com senha não muda.

- Quem a publica é o comando `npm run publicar:avaliacao`. Só ele dispensa a senha: se ela faltar no site, o site continua fechado.
- Quem tiver o endereço pode mudar e excluir tudo. Por isso, ela só guarda dados de exemplo, e o endereço completo não aparece neste repositório.
- As telas são as mesmas, sem o botão Sair. O que muda nelas fica em `frontend/.env.avaliacao`.
- Depois da nota, ela pode ser apagada na Cloudflare, sem afetar o site.

## Imagens

Valem as mesmas regras: JPG, PNG ou WebP de até 5 MB. Elas ficam no banco, junto dos produtos. Cada uma é enviada em partes, no ritmo de quem recebe, porque várias fotos grandes ao mesmo tempo não caberiam na memória.

## Decisões técnicas

- **Ferramentas:** `cf`, o programa oficial da Cloudflare, e o Vite, que já monta as telas.
- **Entrada:** um cookie com o horário em que ela termina e uma assinatura feita com a senha. Quem não sabe a senha não consegue fabricar um.
- **Conta certa:** `online/.env` guarda o número da conta da Cloudflare. Se o login do computador for de outra conta, a publicação falha.
- **Testes:** os de produto, fornecedor, associação e imagem são os mesmos arquivos do backend, rodados no motor da Cloudflare. A senha, a cópia para a avaliação e as fotos grandes têm testes próprios.

## Limites conhecidos

- O plano gratuito aceita 100 mil pedidos por dia e 5 GB de dados. O site e a cópia para a avaliação dividem esses limites. Se o do dia acabar, os dois param até as 21h de Brasília, sem cobrança.
- Quem descobrir a senha pode ver, mudar e excluir tudo. Por isso, ela deve ser longa.
- Alguém pode errar a senha de propósito, sem parar, para impedir novas entradas.
- As fotos não são reduzidas. Numa rede lenta, uma lista com muitas fotos grandes demora a aparecer.

## Origem das decisões

A apostila não pede a publicação na internet, mas a entrega do backend pede: os serviços na nuvem, sem autenticação. Daí vem a cópia para a avaliação. O resto foram decisões deste projeto: a hospedagem, a senha única, as 12 horas de duração e o limite de senhas erradas.
