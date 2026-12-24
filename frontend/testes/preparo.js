// Liga uma cópia da API de verdade para cada arquivo de teste, com banco em memória.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, vi } from 'vitest';

async function portaLivre() {
  const servidor = net.createServer().listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  const { port } = servidor.address();
  servidor.close();
  await once(servidor, 'close');
  return port;
}

const uploads = fs.mkdtempSync(path.join(os.tmpdir(), 'estoque-telas-'));
const porta = await portaLivre();
const api = spawn(process.execPath, ['app.js'], {
  cwd: path.resolve(import.meta.dirname, '../../backend'),
  env: { ...process.env, PORTA: String(porta), BANCO: ':memory:', PASTA_UPLOADS: uploads },
});
let erro = '';
api.stderr.on('data', (parte) => { erro += parte; });
await Promise.race([
  once(api.stdout, 'data'),
  once(api, 'exit').then(() => {
    throw new Error(`A API não iniciou. Rode "npm install" na pasta backend e tente de novo.\n${erro}`);
  }),
]);
vi.stubEnv('VITE_API', `http://localhost:${porta}`);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

afterAll(async () => {
  api.kill();
  await once(api, 'exit');
  fs.rmSync(uploads, { recursive: true, force: true });
});
