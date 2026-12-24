// A API do backend dentro de um Durable Object, que guarda os dados e as imagens.
import { handleAsNodeRequest } from 'cloudflare:node';
import { DurableObject } from 'cloudflare:workers';
import aplicacao from '../../backend/src/aplicacao.js';
import tabelas from '../../backend/src/tabelas.js';
import { abrir } from './arquivos.js';
import { conectar } from './banco.js';
import { criarPorteiro } from './senha.js';

const PORTA = 3000; // só identifica a API aqui dentro; nenhuma porta fica aberta
aplicacao.listen(PORTA);

export class Estoque extends DurableObject {
  #conferir = criarPorteiro();

  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(tabelas);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS imagens (nome TEXT PRIMARY KEY, conteudo BLOB NOT NULL) STRICT');
    conectar(ctx.storage);
  }

  // Fica aqui porque este objeto é um só: soma as senhas erradas de todo mundo.
  tentarSenha(tentativa) {
    return this.#conferir(tentativa, this.env.SENHA);
  }

  fetch(pedido) {
    const { pathname } = new URL(pedido.url);
    // Pelo Express, a imagem inteira iria para a memória, mesmo com o aparelho parado.
    const imagem = pathname.startsWith('/uploads/') && abrir(pathname);
    return imagem || handleAsNodeRequest(PORTA, pedido);
  }
}
