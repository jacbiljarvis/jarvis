/* Seguridad y respaldo: estado claro y acciones en un solo lugar (JARVIS_SEGURIDAD) */
(function () {
  'use strict';
  const $ = (i) => document.getElementById(i);
  const KEYS = 'jarvis_gemini_keys_v1';
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const when = (ts) => { if (!ts) return 'nunca'; const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };
  function idbSnap() {
    return new Promise((res) => {
      try { const q = indexedDB.open('jarvis_backup', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onerror = () => res(null);
        q.onsuccess = () => { try { const r = q.result.transaction('kv').objectStore('kv').get('snap'); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); } catch (_) { res(null); } }; } catch (_) { res(null); }
    });
  }
  const real = () => (J(KEYS, []) || []).filter((k) => typeof k === 'string' && k.trim() && k !== 'servidor');
  const back = document.createElement('div'); back.className = 'lvs-back'; back.id = 'sg-back';
  back.innerHTML = '<div class="lvs" role="dialog" aria-label="Seguridad y respaldo"><h3>Seguridad · respaldo</h3><div id="sg-rows"></div><div id="sg-msg" role="status" style="margin-top:8px;font-size:14px"></div><div class="row" style="margin-top:10px"><button class="b" id="sg-sync" type="button">Sincronizar teléfonos</button><button class="b" id="sg-dl" type="button">Descargar respaldo</button><button class="b ghost" id="sg-rs" type="button">Restaurar</button><button class="b ghost" id="sg-auto" type="button"></button></div><div class="row" style="margin-top:8px"><button class="b ghost" id="sg-kill" type="button">Borrar llaves del teléfono</button><button class="b ghost" id="sg-x" type="button">Cerrar</button></div></div>';
  document.body.appendChild(back);
  if (!window.JARVIS_SYNC) ['sg-sync', 'sg-auto'].forEach((i) => { $(i).style.display = 'none'; });
  let arm = false;
  async function render() {
    const snap = await idbSnap(), r = real(), gw = J('jarvis_gw_v1', null), onServer = (J(KEYS, []) || []).includes('servidor');
    const bk = localStorage.getItem('jarvis_bk_last'); let bkAt = Number(bk) > 1e12 ? Number(bk) : 0; if (!bkAt) { try { const o = JSON.parse(bk); bkAt = Number(o && (o.at || o.ts)) || 0; } catch (_) {} }
    const crm = J('jarvis_crm_v1', []), cobros = J('jarvis_cobros_v1', []).filter((c) => !c.paid), ventas = (J('jarvis_hud_state_v1', {}).proSales || []).length;
    const row = (ok, a, b) => `<div class="cl ${ok ? '' : 'due'}"><div class="row" style="justify-content:space-between"><strong>${esc(a)}</strong><span>${ok ? '✓' : '⚠'}</span></div><small>${esc(b)}</small></div>`;
    $('sg-rows').innerHTML = '<small style="display:block;margin-bottom:8px;color:var(--text-muted)"><strong>Costos:</strong> Jarvis no cobra nada. Para que Google tampoco cobre, cree sus llaves en AI Studio dentro de un proyecto <strong>sin facturación</strong> (etiqueta «Free tier»). Con facturación activa, Google cobra el uso. En el plan gratis, Google puede usar lo que se envíe para mejorar sus productos.</small>' +
      row(!r.length, 'Llaves de Gemini', onServer ? 'Guardadas en su servidor, no en el teléfono.' : r.length ? `${r.length} llave(s) guardada(s) en este teléfono.${window.JARVIS_GW ? ' Conecte su servidor para sacarlas de aquí.' : ''}` : 'No hay llaves en el teléfono.') +
      (window.JARVIS_GW ? row(!!(gw && gw.url), 'Servidor', gw && gw.url ? 'Conectado.' : 'No conectado. Sin él no hay respaldo en Drive.') : '') +
      row(!!snap, 'Copia interna', snap ? `Última copia ${when(snap.at)}. Se restaura sola si el navegador borra los datos.` : 'Todavía no hay copia.') +
      row(!!bkAt, 'Último respaldo guardado', bkAt ? `Hace ${when(bkAt).replace('hace ', '')}.` : 'Sin respaldo guardado todavía.') +
      `<small style="display:block;margin-top:8px;color:var(--text-muted)">Datos protegidos: ${crm.length} cliente(s) · ${cobros.length} cobro(s) pendiente(s) · ${ventas} venta(s). El archivo descargado no incluye sus llaves.</small>`;
    $('sg-kill').style.display = r.length ? '' : 'none'; $('sg-kill').textContent = arm ? '¿SEGURO? Toque DE NUEVO' : 'Borrar llaves del teléfono';
  }
  const open = () => { arm = false; autoLbl(); const er = localStorage.getItem('jv_sync_err'); $('sg-msg').textContent = er ? 'Última sincronización automática falló: ' + er : ''; render(); back.classList.add('open'); };
  $('sg-x').onclick = () => back.classList.remove('open'); back.addEventListener('click', (e) => { if (e.target === back) back.classList.remove('open'); });
  $('sg-sync').onclick = async () => {
    const m = $('sg-msg'); m.textContent = 'Sincronizando…';
    try {
      const r = await window.JARVIS_SYNC.sync(), parts = [r.cobros && r.cobros + ' cobro(s)', r.clientes && r.clientes + ' cliente(s)', r.ventas && r.ventas + ' venta(s)'].filter(Boolean);
      m.textContent = parts.length ? 'Listo: ' + parts.join(', ') + '. Reiniciando…' : 'Todo igual en ambos teléfonos. Respaldo actualizado.';
      if (r.changed) setTimeout(() => location.reload(), 1200); else render();
    } catch (e) { m.textContent = 'No se pudo: ' + ((e && e.message) || e); }
  };
  const autoLbl = () => { const on = window.JARVIS_SYNC && window.JARVIS_SYNC.autoOn(); $('sg-auto').textContent = 'Sincronización automática: ' + (on ? 'ON' : 'OFF'); };
  $('sg-auto').onclick = () => { const on = window.JARVIS_SYNC.autoOn(); localStorage.setItem('jv_sync_auto', on ? '0' : '1'); autoLbl(); };
  $('sg-dl').onclick = () => { const b = $('jv-s-bk'); if (b) b.click(); setTimeout(render, 600); };
  $('sg-rs').onclick = () => { const b = $('jv-s-rs'); if (b) b.click(); };
  $('sg-kill').onclick = () => { if (!arm) { arm = true; render(); return; } if (window.JARVIS_BORRAR) window.JARVIS_BORRAR(); };
  const anchor = $('jv-s-bk');
  if (anchor) { const b = document.createElement('button'); b.type = 'button'; b.className = 'jv-btn ghost'; b.id = 'jv-s-seg'; b.textContent = 'Seguridad y respaldo'; b.addEventListener('click', open); anchor.insertAdjacentElement('beforebegin', b); }
  window.JARVIS_SEGURIDAD = { open, render };
})();
