/* El PIN ya no bloquea la app: solo Bóveda y Diario (ver cofre.js). */
(() => {
  'use strict';
  const C = window.JARVIS_COFRE, open = () => C.ver('pin');
  const voice = (q, raw, N) => (C.existe() && /\bbloque(a|ar)(te|me)?\b/.test(q) && !/desbloque/.test(q) ? (C.cerrar(), { say: `Bóveda y Diario cerrados, ${N}.` }) : null);
  window.JARVIS_LOCK = { lock: C.cerrar, open, enabled: C.existe, voice, isLocked: () => false };
  const anchor = document.getElementById('jv-s-bk');
  if (anchor) { const b = document.createElement('button'); b.type = 'button'; b.className = 'jv-btn ghost'; b.id = 'jv-s-lock'; b.textContent = 'PIN de Bóveda y Diario'; b.onclick = open; anchor.insertAdjacentElement('beforebegin', b); }
})();
