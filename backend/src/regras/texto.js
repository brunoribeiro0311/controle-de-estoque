// Lista, objeto ou valor ausente viram texto vazio e caem na regra de campo em branco.
function texto(valor) {
  return typeof valor === 'string' || typeof valor === 'number' ? String(valor).trim() : '';
}

module.exports = { texto };
