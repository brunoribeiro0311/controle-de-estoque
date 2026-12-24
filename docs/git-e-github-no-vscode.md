# Git e GitHub no VS Code

Resumo do vídeo que a apostila indica para ligar o VS Code ao GitHub: [Trabalhando com Git e Github no VsCode em 2022](https://www.youtube.com/watch?v=7cNP3AE49Bg), de Thiago Veigah (18min41s, julho de 2022).

O vídeo mostra como criar um repositório, publicá-lo no GitHub e trabalhar com branches usando só os botões do VS Code, sem terminal. O horário em cada passo abre o vídeo naquele trecho.

Duas marcas indicam o que foi acrescentado ao conteúdo do vídeo, conferido em dezembro de 2026 no VS Code 1.148 e na documentação oficial:

- **Não está no vídeo:** algo que falta e pode travar você.
- **Mudou:** algo que hoje aparece diferente.

## Antes de começar

1. Tenha o Git instalado e uma conta no GitHub, já conectada no navegador. O VS Code aproveita esse login.

2. **Não está no vídeo:** diga ao Git seu nome e e-mail. Sem isso, o primeiro commit falha com o erro `Make sure you configure your "user.name" and "user.email" in git`. Entrar na conta do GitHub não resolve. No terminal:

   ```
   git config --global user.name "Seu Nome"
   git config --global user.email "ID+usuario@users.noreply.github.com"
   ```

   Num repositório público, esse e-mail fica visível em todos os commits. Para não expor o seu, use o endereço que o GitHub fornece: em **Settings > Emails**, ative **Keep my email addresses private**. Ele tem o formato do exemplo acima.

3. **Não está no vídeo:** crie o arquivo `.gitignore` na raiz do projeto antes do primeiro commit. O que estiver listado nele fica fora do repositório. A apostila e o vídeo da aula precisam estar na lista: são material da faculdade, e a apostila traz dados pessoais no rodapé:

   ```
   # Material da faculdade: não publicar
   Apostila*.md
   *.mp4

   # Dependências do Node
   node_modules/
   ```

## Passo a passo

### 1. Abrir a pasta do projeto ([2:24](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=144s))

Clique com o botão direito na pasta e escolha **Abrir com Code**. Se a opção não aparecer, abra o VS Code e use **File > Open Folder**.

### 2. Conectar a conta do GitHub ([4:26](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=266s))

No canto inferior esquerdo, clique em **Accounts > Sign in to Sync Settings > Sign in with GitHub**. Autorize no navegador e clique em **Open** quando o VS Code perguntar.

**Mudou:** o item agora se chama **Backup and Sync Settings...**. Você pode pular este passo: ele também liga a sincronização das configurações do editor, e a publicação (passo 5) pede o login sozinha.

### 3. Criar o repositório local ([6:08](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=368s))

Abra o **Source Control** na barra lateral (`Ctrl+Shift+G`) e clique em **Initialize Repository**. O repositório existe só na sua máquina por enquanto.

Os arquivos aparecem em **Changes** com a letter **U**, de arquivo novo que o Git ainda não acompanha. Confira se a apostila e o vídeo da aula não estão nessa lista.

### 4. Fazer o primeiro commit ([6:46](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=406s))

Escreva a mensagem no campo acima do botão (no vídeo, `initial commit`) e clique em **Commit**. A seta ao lado do botão oferece três opções:

| Opção | O que faz |
|---|---|
| **Commit** | Salva só na sua máquina |
| **Commit & Push** | Salva e envia ao GitHub |
| **Commit & Sync** | Salva, traz as novidades do GitHub e envia as suas |

Se você esquecer a mensagem, o VS Code abre um arquivo chamado `COMMIT_EDITMSG`. Feche esse arquivo para cancelar e tente de novo ([11:28](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=688s)).

**Não está no vídeo:** na primeira vez, o VS Code avisa que não há nada separado para o commit (`There are no staged changes to commit`) e pergunta se deve incluir tudo. Responda **Yes**.

### 5. Publicar no GitHub ([7:55](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=475s))

1. Clique em **Publish Branch**.
2. Clique em **Allow** para permitir o login e em **Open** ao voltar do navegador.
3. Digite o nome do repositório no campo que abre no topo.
4. Escolha **Publish to GitHub public repository** ou **private repository**. A apostila sugere público, para o projeto contar no seu portfólio.
5. No aviso de sucesso, clique em **Open on GitHub** para conferir.

### 6. Trazer alterações do GitHub ([9:15](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=555s))

O vídeo edita um arquivo direto no site, pelo ícone de lápis e o botão **Commit changes**, e depois traz a mudança para o VS Code com **Sync Changes** ([10:05](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=605s)). A dica é sincronizar sempre antes de começar a trabalhar, para receber o que outra pessoa tenha mudado.

**Mudou:** no vídeo, o botão **Sync Changes** está sempre visível. Hoje ele só aparece quando o VS Code já sabe que há algo a enviar ou receber, e ele não verifica o GitHub sozinho. Se o botão não estiver lá, clique nas setas circulares ao lado do nome da branch, no canto inferior esquerdo.

### 7. Enviar suas alterações ([10:45](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=645s))

1. Edite e salve. O arquivo aparece em **Changes** com a letra **M**, de modificado.
2. Clique no nome dele para comparar o antes e o depois.
3. Escreva a mensagem e use **Commit & Push**.

O vídeo recomenda commits frequentes, porque eles formam um histórico ao qual você pode voltar. Também dá para fazer vários commits e enviar todos de uma vez.

As mensagens do vídeo usam prefixos, como `refactor: alter index.html` e `feature: create style.css`. O padrão mais conhecido para isso, o Conventional Commits, usa `feat:` em vez de `feature:`.

### 8. Descartar ou separar alterações ([12:52](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=772s))

Passe o mouse sobre o arquivo em **Changes**:

- **Discard Changes** (seta curva) desfaz o que você mudou desde o último commit.
- **Stage Changes** (sinal de **+**) separa o arquivo para o próximo commit ([13:13](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=793s)). Quando há arquivos separados, o commit leva só eles.

**Não está no vídeo:** cuidado com o **Discard Changes**. As edições descartadas não vão para a Lixeira e, num arquivo novo (letra **U**), o descarte apaga o arquivo.

### 9. Criar uma branch ([14:09](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=849s))

Uma branch é uma linha de trabalho separada, que não mexe na principal (`main`).

1. Clique no nome da branch, no canto inferior esquerdo, e em **Create new branch...**.
2. Digite o nome (no vídeo, `developer`) e tecle Enter. Você já passa a trabalhar nela.
3. Faça as alterações e use **Commit & Push**. O VS Code avisa que a branch ainda não existe no GitHub e pergunta se quer publicá-la. Confirme.

### 10. Juntar a branch na principal ([16:09](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=969s))

O pull request é o pedido para levar as alterações de uma branch para outra.

1. Na página do repositório no GitHub, clique em **Compare & pull request**. Se o botão não aparecer, atualize a página.
2. Confira a direção (`base: main` recebendo de `compare: developer`) e clique em **Create pull request**.
3. Revise o que mudou, clique em **Merge pull request** e depois em **Confirm merge**.

### 11. Atualizar a principal na sua máquina ([17:00](https://www.youtube.com/watch?v=7cNP3AE49Bg&t=1020s))

Clique no nome da branch, no canto inferior esquerdo, e escolha `main`. Ela ainda está sem as novidades, porque a junção aconteceu no GitHub. Sincronize como no passo 6 e os arquivos chegam.

## Os mesmos passos no terminal

O vídeo não usa o terminal, mas a apostila usa. As equivalências:

| No VS Code | No terminal |
|---|---|
| Initialize Repository | `git init -b main` |
| Stage Changes | `git add <arquivo>`, ou `git add .` para todos |
| Commit | `git commit -m "mensagem"` |
| Push | `git push` |
| Sync Changes | `git pull` e depois `git push` |
| Create new branch | `git switch -c <nome>` |
| Trocar de branch | `git switch <nome>` |
| Publicar uma branch nova | `git push -u origin <nome>` |
| Discard Changes | `git restore <arquivo>` |

O `-b main` é necessário porque, sem ele, o Git no terminal pode chamar a branch principal de `master`, enquanto o VS Code usa `main`.

## Ordem para este projeto

1. Configurar nome e e-mail no Git.
2. Criar o `.gitignore` com a apostila e o vídeo da aula na lista.
3. Criar o `README.md` com o texto que a apostila pede.
4. Fazer os passos 3, 4 e 5 e conferir no GitHub se a apostila e o vídeo ficaram de fora.
5. A cada parte que funcionar, repetir o passo 7.
