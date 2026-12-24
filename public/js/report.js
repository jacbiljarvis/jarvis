/* Reporte semanal: pantalla, voz y WhatsApp (JARVIS_REPORT) */
(function () {
  'use strict';
  const $ = (i) => document.getElementById(i), RC = window.JARVIS_REPORT_CORE;
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function build() { const h = J('jarvis_hud_state_v1', {}); return RC.build({ sales: h.proSales, cobros: J('jarvis_cobros_v1', []), clientes: J('jarvis_crm_v1', []), goalUsd: h.proGoalUsd, now: Date.now() }); }
  const back = document.createElement('div'); back.className = 'lvs-back'; back.id = 'rp-back';
  back.innerHTML = '<div class="lvs" role="dialog" aria-label="Reporte semanal"><h3>Reporte semanal</h3><div id="rp-body"></div><div class="row" style="margin-top:10px"><button class="b" id="rp-wa" type="button">Compartir por whatsapp</button><button class="b ghost" id="rp-say" type="button">Leer en voz</button></div><div class="row" style="margin-top:8px"><button class="b ghost" id="rp-x" type="button">Cerrar</button></div></div>';
  document.body.appendChild(back);
  let cur = null;
  function open() {
    cur = build(); const L = cur.text.split('\n').slice(1);
    $('rp-body').innerHTML = L.map((l) => { const i = l.indexOf(':'); return `<div class="cl ${/⚠|atrasad/.test(l) ? 'due' : ''}"><strong>${esc(l.slice(0, i))}</strong><br><small>${esc(l.slice(i + 1).trim())}</small></div>`; }).join('');
    back.classList.add('open');
  }
  $('rp-x').onclick = () => back.classList.remove('open'); back.addEventListener('click', (e) => { if (e.target === back) back.classList.remove('open'); });
  $('rp-wa').onclick = () => { const w = window.open('https://wa.me/?text=' + encodeURIComponent((cur || build()).text), '_blank', 'noopener,noreferrer'); if (!w) location.href = 'https://wa.me/?text=' + encodeURIComponent((cur || build()).text); };
  $('rp-say').onclick = () => { try { window.JARVIS_CORE.say((cur || build()).say); } catch (_) {} };
  const anchor = $('jv-s-bk');
  if (anchor) { const b = document.createElement('button'); b.type = 'button'; b.className = 'jv-btn ghost'; b.id = 'jv-s-rep'; b.textContent = 'Reporte semanal'; b.addEventListener('click', open); anchor.insertAdjacentElement('beforebegin', b); }
  const voice = (q, raw, N) => (/\b(reporte|resumen|informe)\b.*\bsemana\b|\bcomo voy (esta )?semana\b|\breporte semanal\b|\bsemanal\b/.test(q) ? (open(), { say: build().say }) : null);
  window.JARVIS_REPORT = { open, build, voice };
})();
