import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['testes/**/*.test.{js,jsx}'],
    environment: 'happy-dom',
    // O mesmo endereço do "npm start", para a API reconhecer as telas.
    environmentOptions: { happyDOM: { url: 'http://localhost:5173' } },
    setupFiles: './testes/preparo.js',
    testTimeout: 15000,
  },
});
