// As funções que os controllers usam do node:sqlite, sobre o banco da Cloudflare.
let sql;

export function conectar(armazenamento) {
  sql = armazenamento.sql;
}

export function prepare(texto) {
  // O banco da Cloudflare só aceita "?". Os controllers também usam ":nome".
  const nomes = [];
  const comando = texto.replace(/:(\w+)/g, (_, nome) => {
    nomes.push(nome);
    return '?';
  });
  const executar = (valores) => sql.exec(comando, ...(nomes.length ? nomes.map((nome) => valores[0][nome]) : valores));
  return {
    all: (...valores) => executar(valores).toArray(),
    get: (...valores) => executar(valores).toArray()[0],
    run: (...valores) => {
      executar(valores);
      return { changes: sql.exec('SELECT changes() AS total').one().total };
    },
  };
}
