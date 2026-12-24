import { bindings, defineConfig, exports } from 'cf/config';

const name = 'controle-de-estoque';

export default defineConfig({
  worker: {
    name,
    entrypoint: './src/worker.js',
    compatibilityDate: '2026-12-17',
    assets: {
      // Endereços como /produtos/7 são das telas: abrem o index.html.
      notFoundHandling: 'single-page-application',
      // O código das telas sai direto. Todo o resto passa antes pelo Worker.
      runWorkerFirst: ['/*', '!/assets/*', '!/icone.svg'],
    },
    env: {
      SENHA: bindings.secret(),
      TELAS: bindings.assets(),
      ESTOQUE: bindings.durableObject({ worker: name, exportName: 'Estoque' }),
    },
    exports: { Estoque: exports.durableObject({ storage: 'sqlite' }) },
    observability: { enabled: true },
    // Um endereço para cada versão deixaria as antigas abertas, com a senha antiga.
    previewUrls: false,
  },
});
