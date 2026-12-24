import { loadEnv } from 'vite';

// Lee las llaves de .env (o de las variables de entorno) al compilar. No quedan escritas en el código fuente,
// pero SÍ quedan dentro de dist/ y del APK: no comparta ese APK.
function llaves(env) {
  const v = (k) => (env[k] || '').trim();
  // Versión de venta: dentro del APK solo va la dirección del servidor, nunca una llave.
  const datos = { PRO_SERVER: v('PRO_SERVER') };
  const source = `window.JARVIS_ENV = ${JSON.stringify(datos)};\n`;
  return {
    name: 'jarvis-llaves',
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'env-llaves.js', source }); },
    configureServer(s) { s.middlewares.use('/env-llaves.js', (_, res) => { res.setHeader('Content-Type', 'text/javascript'); res.end(source); }); },
  };
}

export default ({ mode }) => ({ build: { outDir: 'dist', emptyOutDir: true }, plugins: [llaves(loadEnv(mode, process.cwd(), ''))] });
