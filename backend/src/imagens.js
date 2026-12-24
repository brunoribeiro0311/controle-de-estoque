const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const multer = require('multer');

const PASTA = process.env.PASTA_UPLOADS || path.join(__dirname, '..', 'uploads');
fs.mkdirSync(PASTA, { recursive: true });

// A imagem fica em memória até o cadastro ser aceito; só então vai para a pasta.
const receberArquivo = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
}).single('imagem');

// Formulário malformado é erro de quem enviou, mas o Multer não informa o status.
function receber(req, res, next) {
  receberArquivo(req, res, (erro) => {
    if (erro && !erro.status) erro.status = 400;
    next(erro);
  });
}

// O nome do arquivo pode mentir; os primeiros bytes dizem o formato de verdade.
function tipoDaImagem(buffer) {
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'png';
  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function guardar(buffer, tipo) {
  const nome = `${randomUUID()}.${tipo}`;
  fs.writeFileSync(path.join(PASTA, nome), buffer);
  return `/uploads/${nome}`;
}

function apagar(caminho) {
  fs.rmSync(path.join(PASTA, path.basename(caminho)), { force: true });
}

module.exports = { PASTA, receber, tipoDaImagem, guardar, apagar };
