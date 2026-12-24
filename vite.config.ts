import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Inject the boot guard as a classic script so it still runs if the app module fails to load or parse.
const bootGuard = {
  name: 'inject-boot-guard',
  transformIndexHtml: {
    order: 'post' as const,
    handler: () => [
      { tag: 'script', attrs: { src: './boot-guard.js' }, injectTo: 'body-prepend' as const },
    ],
  },
};

export default defineConfig({
  base: '/dino-drop/',
  plugins: [react(), bootGuard],
  build: {
    target: ['es2019', 'safari13'],
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          matter: ['matter-js'],
        },
      },
    },
  },
});
