import path from 'node:path';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';

const daqui = (arquivo) => path.join(import.meta.dirname, 'src', arquivo);

export default defineConfig({
  publicDir: 'telas',
  resolve: {
    // Só estes dois arquivos do backend sabem onde as coisas ficam guardadas.
    alias: [
      { find: /^\.{1,2}\/banco$/, replacement: daqui('banco.js') },
      { find: /^\.{1,2}\/arquivos$/, replacement: daqui('arquivos.js') },
    ],
  },
  plugins: [cloudflare()],
});
