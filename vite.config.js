import fs from 'fs';
import path from 'path';
import { loadEnv } from 'vite';

const JARVIX_STATIC_FILES = [
  'style.css',
  'app.js',
  'dia3.js',
  'reactor.js',
  'encendido.js',
  'manifest.json',
  'service-worker.js',
  'icon-192.png',
  'icon-512.png',
  'reactor.jpg',
  'mini.jpg',
  'chat.jpg',
  'imagen.jpg',
  'energia.jpg',
];

// Lee las llaves de .env (o de las variables de entorno) al compilar. No quedan escritas en el código fuente,
// pero SÍ quedan dentro de dist/ y del APK: no comparta ese APK.
function llaves(env) {
  const v = (k) => (env[k] || '').trim();
  const datos = { PRO_SERVER: v('PRO_SERVER') };
  const source = `window.JARVIS_ENV = ${JSON.stringify(datos)};\n`;
  return {
    name: 'jarvis-llaves',
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'env-llaves.js', source }); },
    configureServer(s) { s.middlewares.use('/env-llaves.js', (_, res) => { res.setHeader('Content-Type', 'text/javascript'); res.end(source); }); },
  };
}

// Copia los archivos estáticos de la raíz JARVIX a dist/ para mantener compatibilidad con Vite/Capacitor Android
function jarvixAssets() {
  return {
    name: 'jarvix-static-assets',
    writeBundle(options) {
      const outDir = options.dir || path.resolve(process.cwd(), 'dist');
      for (const file of JARVIX_STATIC_FILES) {
        const src = path.resolve(process.cwd(), file);
        const dest = path.join(outDir, file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, dest);
        }
      }
    },
  };
}

export default ({ mode }) => ({
  base: './',
  build: { outDir: 'dist', emptyOutDir: true },
  plugins: [llaves(loadEnv(mode, process.cwd(), '')), jarvixAssets()],
});
