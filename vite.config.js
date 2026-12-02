import { defineConfig } from 'vite';

export default defineConfig({
  base: '/ragdoll-arena/',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'three-vendor': ['three'],
        },
      },
    },
  },
});
