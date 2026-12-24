// Faz os testes do backend usarem o apoio desta pasta no lugar do deles.
import { registerHooks } from 'node:module';
import path from 'node:path';

const apoio = path.join(import.meta.dirname, 'apoio.js');

registerHooks({
  resolve: (nome, contexto, seguinte) => seguinte(nome === './apoio' ? apoio : nome, contexto),
});
