import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      // Three.js em arquivo separado: o navegador guarda em cache e ele não muda a cada ajuste no site
      output: { manualChunks: { three: ['three'] } },
    },
  },
});
