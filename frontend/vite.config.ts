import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const htmlEntry = path.resolve(__dirname, 'html/index.html');

function htmlFolderPlugin(): Plugin {
  return {
    name: 'tuimu-html-folder',
    enforce: 'post',
    configureServer(server) {
      server.watcher.add(htmlEntry);
      server.watcher.on('change', (filePath) => {
        if (path.resolve(filePath) === htmlEntry) {
          server.ws.send({ type: 'full-reload' });
        }
      });
      return () => {
        server.middlewares.use(async (req, res, next) => {
          const method = req.method ?? 'GET';
          if (method !== 'GET' && method !== 'HEAD') {
            next();
            return;
          }
          const rawUrl = req.originalUrl || req.url || '/';
          const pathname = rawUrl.split('?')[0];
          if (
            pathname.startsWith('/api') ||
            pathname.startsWith('/@') ||
            pathname.startsWith('/src/') ||
            pathname.startsWith('/node_modules/')
          ) {
            next();
            return;
          }
          const lastSegment = pathname.slice(pathname.lastIndexOf('/') + 1);
          const isHtmlPath =
            pathname === '/' || pathname === '/index.html' || !lastSegment.includes('.');
          const accept = typeof req.headers.accept === 'string' ? req.headers.accept : '';
          const wantsHtml = !accept || accept.includes('text/html') || accept.includes('*/*');
          if (!isHtmlPath || !wantsHtml) {
            next();
            return;
          }
          try {
            const template = fs.readFileSync(htmlEntry, 'utf-8');
            const transformed = await server.transformIndexHtml(rawUrl, template, req.originalUrl);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(transformed);
          } catch (err) {
            next(err);
          }
        });
      };
    },
    generateBundle(_options, bundle) {
      for (const key of Object.keys(bundle)) {
        if (key.replace(/\\/g, '/') === 'html/index.html') {
          const entry = bundle[key];
          delete bundle[key];
          entry.fileName = 'index.html';
          bundle['index.html'] = entry;
          break;
        }
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), htmlFolderPlugin()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      input: htmlEntry,
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-three': ['three'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
});

