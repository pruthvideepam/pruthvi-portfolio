import { defineConfig } from 'vite';

const work = ['tempnotepad', 'smart-queue', 'nif-inventory', 'shortest-path'];

export default defineConfig({
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 800,
    rollupOptions: { input: ['index.html', ...work.map((p) => `work/${p}/index.html`)] },
  },
});
