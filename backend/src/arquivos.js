// Guarda as imagens numa pasta. Na versão online, quem faz isso é online/src/arquivos.js.
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const express = require('express');

const PASTA = process.env.PASTA_UPLOADS || path.join(__dirname, '..', 'uploads');
fs.mkdirSync(PASTA, { recursive: true });

const publicar = express.static(PASTA);

function guardar(buffer, tipo) {
  const nome = `${randomUUID()}.${tipo}`;
  fs.writeFileSync(path.join(PASTA, nome), buffer);
  return `/uploads/${nome}`;
}

function apagar(caminho) {
  fs.rmSync(path.join(PASTA, path.basename(caminho)), { force: true });
}

module.exports = { publicar, guardar, apagar };
