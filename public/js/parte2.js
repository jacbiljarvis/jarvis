/* PARTE 2: arranque Reactor ARC, visión automática y avisos propios. */
(function () {
  'use strict';
  const cap = window.Capacitor, nativo = cap && cap.isNativePlatform && cap.isNativePlatform();
  const plug = (n) => cap && cap.Plugins && cap.Plugins[n];
  const core = () => window.JARVIS_CORE, $ = (i) => document.getElementById(i);
  const M = window.JARVIS_M8, base = M.command;
  let pendiente = null, vence = 0, bajaAvisada = false;

  M.command = async (raw) => {
    const q = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\s*(oye )?jarvis[, ]*/, '').replace(/[.!]/g, '').trim();
    if (pendiente && Date.now() < vence) {
      if (/^(si\b|claro|dale|activa|conecta|hazlo)/.test(q)) {
        const p = pendiente; pendiente = null;
        try { await plug('JarvisListener').brillo({ sube: false }); } catch (_) {}
        if (p === 'ahorro') { document.body.classList.add('jv-ahorro'); return { say: 'Protocolo de ahorro activado' }; }
        return base('protocolo dormir');
      }
      if (/^no\b/.test(q)) { pendiente = null; return { say: 'Entendido' }; }
    }
    if (/\bque ves\b/.test(q) && core()) { // muestra la cámara y dispara sola
      const m8 = $('m8'); if (m8) m8.classList.add('off');
      core().open();
      setTimeout(() => { const c = document.querySelector('#jv-cam-v'); const b = $('jv-cam-shot'); if (b && c && c.srcObject) b.click(); }, 3500);
    }
    return base(raw);
  };

  const preguntar = (tipo, texto) => { pendiente = tipo; vence = Date.now() + 60000; core().say(texto); };
  async function bateria() {
    const s = nativo && plug('JarvisSystem');
    if (s) { const r = await s.stats(); return { n: r.battery, c: !!r.charging }; }
    const b = await navigator.getBattery(); return { n: Math.round(b.level * 100), c: b.charging };
  }
  async function vigilar() {
    if (document.hidden || !core() || window.JARVIS_LOCKED || (window.speechSynthesis && speechSynthesis.speaking)) return;
    try {
      const b = await bateria();
      if (b.c || b.n > 20) bajaAvisada = false;
      else if (b.n != null && !bajaAvisada) { bajaAvisada = true; return preguntar('ahorro', 'Batería al ' + b.n + '%. ¿Conecto protocolo de ahorro?'); }
    } catch (_) {}
    const d = new Date();
    if (d.getHours() === 23 && localStorage.getItem('jv_noche') !== d.toDateString()) {
      localStorage.setItem('jv_noche', d.toDateString());
      preguntar('dormir', 'Es tarde. ¿Activo protocolo dormir?');
    }
  }

  function bip() {
    try {
      const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain();
      o.frequency.value = 880; g.gain.value = 0.2; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.15);
    } catch (_) {}
  }
  function saludar(intentos) {
    const texto = 'Bienvenido de nuevo Toruño. Todos los sistemas en línea.';
    if (M.sigilo) return;
    const p = nativo && plug('JarvisListener');
    if (p) p.hablar({ text: texto, viernes: false }).catch(() => { if (intentos > 0) setTimeout(() => saludar(intentos - 1), 400); });
    else if (core() && document.querySelector('#jv.open')) core().say(texto);
  }
  document.addEventListener('DOMContentLoaded', () => {
    setInterval(vigilar, 30000);
    if (localStorage.getItem('jv_lock')) return;
    const d = document.createElement('div');
    d.innerHTML = `<style>
#arc{position:fixed;inset:0;z-index:2147483001;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px;color:#00e5ff;font:18px sans-serif;letter-spacing:normal}
#arc i{width:200px;height:200px;border-radius:50%;border:6px solid #00e5ff;background:radial-gradient(circle,#fff 0,#00e5ff 12%,transparent 45%);box-shadow:0 0 40px #00e5ff;animation:arc 1.4s ease-out both}
#arc b{animation:arct .3s 1.3s both}
@keyframes arc{0%,25%{transform:scale(.06);background-color:#00e5ff}100%{transform:scale(1)}}@keyframes arct{from{opacity:0}}
</style><div id="arc"><i></i><b>Sistemas en línea</b></div>`;
    document.body.append(...d.children);
    setTimeout(bip, 1400);
    setTimeout(() => saludar(5), 1650);
    setTimeout(() => $('arc').remove(), 2000);
  });
})();
