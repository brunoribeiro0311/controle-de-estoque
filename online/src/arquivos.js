// Guarda as imagens no banco, porque na Cloudflare não há pasta para elas.
import { prepare } from './banco.js';

const TIPOS = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const PARTE = 256 * 1024;

// Quem entrega as imagens é o estoque.js. À API só chega o pedido de uma que não existe.
export const publicar = (req, res, next) => next();

export function guardar(buffer, tipo) {
  const nome = `${crypto.randomUUID()}.${tipo}`;
  prepare('INSERT INTO imagens (nome, conteudo) VALUES (?, ?)').run(nome, buffer);
  return `/uploads/${nome}`;
}

export function apagar(caminho) {
  prepare('DELETE FROM imagens WHERE nome = ?').run(nomeDe(caminho));
}

export function abrir(caminho) {
  const nome = nomeDe(caminho);
  const imagem = prepare('SELECT length(conteudo) AS tamanho FROM imagens WHERE nome = ?').get(nome);
  if (!imagem) return null;

  // Várias fotos grandes ao mesmo tempo não caberiam na memória. Cada parte só é lida
  // quando quem pediu já recebeu a anterior.
  let inicio = 1; // o SQLite conta a partir de 1
  const partes = new ReadableStream({
    pull(controle) {
      const linha = prepare('SELECT substr(conteudo, ?, ?) AS parte FROM imagens WHERE nome = ?').get(inicio, PARTE, nome);
      if (!linha) throw new Error('A imagem foi excluída enquanto era enviada.');
      controle.enqueue(new Uint8Array(linha.parte));
      inicio += PARTE;
      if (inicio > imagem.tamanho) controle.close();
    },
  });
  // O nome muda a cada imagem nova. Por isso, o navegador pode guardar cada uma para sempre.
  return new Response(partes, {
    headers: { 'Content-Type': TIPOS[nome.split('.').pop()], 'Cache-Control': 'private, max-age=31536000, immutable' },
  });
}

function nomeDe(caminho) {
  return caminho.split('/').pop();
}
