// Lista, objeto ou valor ausente viram texto vazio e caem na regra de campo em branco.
function texto(valor) {
  return typeof valor === 'string' || typeof valor === 'number' ? String(valor).trim() : '';
}

// Para usar em sort(). O SQLite poria "Água" depois de "Zebra".
function porNome(a, b) {
  return a.nome.localeCompare(b.nome, 'pt-BR');
}

module.exports = { texto, porNome };
