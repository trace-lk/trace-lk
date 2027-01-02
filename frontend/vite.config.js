import { seoPages } from './scripts/seoPages.js';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Unified TRACE Projects Frontend (Events, Spaces, Community, Innovation Academy, Projects)
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendTarget = env.VITE_BACKEND_URL || 'http://localhost:5000';

  return {
    plugins: [react(), seoPages(), bundledMedia()],
    optimizeDeps: {
      include: ['react-markdown', 'dompurify'],
    },
    build: {
      rolldownOptions: {
        output: {
          minify: mode === 'production' ? { compress: { dropConsole: true, dropDebugger: true } } : false,
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('react-router') || id.includes('@remix-run')) {
                return 'vendor-router';
              }
              if (id.includes('react-dom') || id.includes('/react/') || id.includes('\\react\\') || id.includes('scheduler')) {
                return 'vendor-react';
              }
              if (id.includes('axios')) {
                return 'vendor-axios';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              if (id.includes('dompurify')) {
                return 'vendor-sanitize';
              }
              return 'vendor';
            }
          },
        },
      },
      chunkSizeWarningLimit: 800,
      cssCodeSplit: true,
    },
    server: {
      host: '0.0.0.0',
      port: 4000,
      fs: { allow: [fileURLToPath(new URL('./', import.meta.url))] },
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: true,
          timeout: 300000,
          proxyTimeout: 300000,
        },
        '/uploads': {
          target: backendTarget,
          bypass(req) {
            const file = bundledImages.get(req.url.split('?')[0]);
            if (file) return '/static-media/' + file;
          },
          changeOrigin: true,
          secure: true,
        },
      },
    },
  };
});

// A fixed manifest keeps historical URLs working without exposing runtime storage.
const mediaRoot = new URL('./static-media/', import.meta.url);
const bundledImages = new Map(readdirSync(mediaRoot, { recursive: true })
  .map(file => file.replaceAll('\\', '/'))
  .filter(file => /^(?:venues\/)?[\w-]+\.(?:jpe?g|png|webp)$/i.test(file))
  .map(file => ['/uploads/' + file, file]));

function bundledMedia() {
  return {
    name: 'bundled-event-media',
    apply: 'build',
    generateBundle() {
      for (const [url, file] of bundledImages) {
        this.emitFile({
          type: 'asset',
          fileName: url.slice(1),
          source: readFileSync(new URL(file, mediaRoot)),
        });
      }
    },
  };
}
