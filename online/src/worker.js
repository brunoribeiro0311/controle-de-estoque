// Recebe todos os pedidos do site: entrega as telas e repassa à API o que começa com /api.
export { Estoque } from './estoque.js';

export default {
  fetch(pedido, env) {
    const url = new URL(pedido.url);
    return url.pathname.startsWith('/api/') ? chamarApi(pedido, url, env) : env.TELAS.fetch(pedido);
  },
};

function chamarApi(pedido, url, env) {
  url.pathname = url.pathname.slice('/api'.length);
  const repassado = new Request(url, pedido);
  repassado.headers.delete('Origin'); // a API só conhece os endereços do computador
  return env.ESTOQUE.getByName('estoque').fetch(repassado);
}
