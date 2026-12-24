// Carga un script del navegador (public/js/*.js) en un entorno aislado de Node.
import vm from 'node:vm'; import fs from 'node:fs'; import { webcrypto } from 'node:crypto';
export function load(file, extra = {}) {
  const sb = { crypto: webcrypto, btoa, atob, TextEncoder, Uint8Array, console, ...extra }; sb.self = sb;
  vm.runInNewContext(fs.readFileSync(new URL('../../public/js/' + file, import.meta.url), 'utf8'), sb);
  return sb;
}
