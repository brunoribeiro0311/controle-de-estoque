import { bindings, defineConfig, exports } from 'cf/config';

// "npm run publicar" atualiza o site, que pede senha. "npm run publicar:avaliacao" atualiza
// a cópia para o professor: sem senha, com endereço e dados próprios.
export default defineConfig(({ mode }) => {
  const avaliacao = mode === 'avaliacao';
  const name = avaliacao ? 'estoque-avaliacao' : 'controle-de-estoque';

  return {
    worker: {
      name,
      entrypoint: './src/worker.js',
      compatibilityDate: '2026-12-17',
      assets: {
        // O código das telas sai direto. Todo o resto passa antes pelo Worker.
        runWorkerFirst: ['/*', '!/assets/*', '!/icone.svg'],
      },
      env: {
        ABERTA: bindings.text(avaliacao ? 'sim' : 'não'),
        ...(!avaliacao && { SENHA: bindings.secret() }),
        TELAS: bindings.assets(),
        ESTOQUE: bindings.durableObject({ worker: name, exportName: 'Estoque' }),
      },
      exports: { Estoque: exports.durableObject({ storage: 'sqlite' }) },
      observability: { enabled: true },
      // Um endereço para cada versão deixaria as antigas abertas, com a senha antiga.
      previewUrls: false,
    },
  };
});
