import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleLocalApiRequest } from './server/localBridge.mjs';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'taskfollowup-local-git-bridge',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.startsWith('/api/local/')) {
            handleLocalApiRequest(req, res).catch(next);
            return;
          }
          next();
        });
      },
    },
  ],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
