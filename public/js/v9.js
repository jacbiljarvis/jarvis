/* Rutinas, consejo, modos, reactor y avisos con la app abierta. Solo lee datos propios; nunca las llaves. */
(() => {
  const T = window.JARVIS_TOTAL, C = window.JARVIS_CEREBRO, R = window.JARVIS_RETO; if (!T || !C) return;
  const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const poner = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const hace = (n, a = new Date()) => new Date(a.getFullYear(), a.getMonth(), a.getDate() - n);
  const plano = (t) => String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9: ]/g, '').trim();
  const tasa = () => 1;
  const gastos = () => (window.JARVIS_GASTOS ? window.JARVIS_GASTOS.list() : []).filter((g) => g && g.usd > 0);
  function rutinas() {
    const tres = (hecho) => [[0, 1, 2], [1, 2, 3]].some((v) => v.every((n) => hecho(R.dia(hace(n)))));
    const c = leer('jarvis_v4_reto', {}).done || {}, agua = leer('jarvis_v4_agua', {}).n || {}, lec = Object.values(leer('jarvis_largas_fechas', {}));
    const cand = [['hacer su Reto', (d) => c[d]], ['tomar agua', (d) => agua[d] > 0], ['estudiar una lección', (d) => lec.includes(d)]];
    leer('jv_vd_hab', []).forEach((h) => h && h.t && cand.push([`cumplir «${h.t}»`, (d) => (h.days || []).includes(d)]));
    [...new Set(gastos().map((g) => g.k).filter(Boolean))].forEach((k) => cand.push([`gastar en ${k}`, (d) => gastos().some((g) => g.k === k && R.dia(new Date(g.t)) === d)]));
    const nuevas = cand.filter(([, f]) => tres(f)).map(([n]) => n);
    const antes = leer('jarvis_rutinas', {}), hoy = R.dia(new Date()), limite = R.dia(hace(30)), r = {};
    if (!Array.isArray(antes)) Object.entries(antes).forEach(([n, f]) => { if (f >= limite) r[n] = f; });
    nuevas.forEach((n) => { r[n] = hoy; });
    poner('jarvis_rutinas', r);
    return Object.keys(r);
  }
  function consejo(ahora = new Date()) {
    // El ingreso y los gastos se comparan en la moneda del ingreso; la otra moneda se menciona aparte, sin convertir.
    const nio = Number(leer('jarvis_ingreso_nio', 0)), ingreso = nio || Number(leer('jarvis_ingreso', 0));
    const ini = new Date(ahora.getFullYear(), ahora.getMonth(), 1).getTime();
    const mes = (window.JARVIS_GASTOS ? window.JARVIS_GASTOS.list() : []).filter((g) => g.t >= ini && g.t <= ahora.getTime());
    if (!mes.length) return 'Señor, no tengo ese dato: no hay gastos anotados este mes.';
    const suma = (k) => Math.round(mes.reduce((s, g) => s + (g[k] || 0), 0)), usd = suma('usd'), cor = suma('nio');
    const todo = window.jvPlata(usd, cor);
    if (!ingreso) return `Señor, este mes lleva ${todo}. No tengo su ingreso; dígame «mi ingreso mensual es» y la cantidad.`;
    const total = nio ? cor : usd, fmt = (n) => (nio ? window.jvPlata(0, n) : window.jvPlata(n, 0));
    const otra = (nio ? usd : cor) ? ` Aparte, gastó ${nio ? window.jvPlata(usd, 0) : window.jvPlata(0, cor)}.` : '';
    if (total > ingreso) return `Señor, ya gastó ${fmt(total)}, más que su ingreso de ${fmt(ingreso)}.${otra}`;
    if (ahora.getDate() < 7) return `Señor, lleva ${fmt(total)} de ${fmt(ingreso)}. Es pronto para proyectar el mes.${otra}`;
    const fin = Math.round(total / ahora.getDate() * new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0).getDate());
    return (fin > ingreso ? `Señor, si sigue gastando así, no llega a fin de mes: proyecto ${fmt(fin)} y su ingreso es ${fmt(ingreso)}.` : `Señor, a este ritmo gastará ${fmt(fin)} de ${fmt(ingreso)}. Va bien.`) + otra;
  }
  const MODOS = { serio: 'Responda sobrio y directo.', divertido: 'Responda con humor amable.', entrenador: 'Responda como entrenador exigente y respetuoso, con un siguiente paso concreto.' };
  const modo = () => (MODOS[leer('jarvis_modo', '')] ? leer('jarvis_modo', '') : 'serio');
  const cambiar = (m) => { poner('jarvis_modo', m); return { serio: 'Modo serio activado, Señor.', divertido: 'Modo divertido activado, Señor. Prometo portarme casi bien.', entrenador: 'Modo entrenador activado, Señor. A trabajar.' }[m]; };
  const orden = C.command, ctx = C.contexto;
  const U = { un: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 };
  function numero(t) {
    let total = 0, n = 0;
    for (const w of t.split(' ')) {
      if (/^\d+$/.test(w)) n += Number(w); else if (U[w]) n += U[w];
      else if (w === 'mil') { total += (n || 1) * 1000; n = 0; } else if (w === 'millon' || w === 'millones') { total = (total + (n || 1)) * 1e6; n = 0; }
      else if (!['y', 'de', 'dolares'].includes(w)) return 0;
    }
    return total + n;
  }
  C.command = (raw, ...x) => {
    const q = plano(raw); let m;
    if ((m = q.match(/modo (serio|divertido|entrenador)$/))) return { say: cambiar(m[1]) };
    if ((m = q.match(/^mi ingreso mensual es (.+)$/))) {
      const cord = /cordobas?|pesos/.test(m[1]), v = numero(m[1].replace(/\b(de )?(cordobas?|pesos)\b/, '').trim());
      const ok = v && poner(cord ? 'jarvis_ingreso_nio' : 'jarvis_ingreso', v);
      if (ok) localStorage.removeItem(cord ? 'jarvis_ingreso' : 'jarvis_ingreso_nio');
      return { say: ok ? `Ingreso guardado, Señor: ${cord ? window.jvPlata(0, v) : window.jvPlata(v, 0)}.` : 'Señor, no entendí la cantidad.' };
    }
    if (/aconsejeme|deme un consejo|llego a fin de mes/.test(q)) return { say: consejo() };
    if (/mis rutinas/.test(q)) { const r = rutinas(); return { say: r.length ? `Señor, sus rutinas: ${r.join(', ')}.` : 'Señor, no tengo ese dato todavía.' }; }
    return orden(raw, ...x);
  };
  C.contexto = (...x) => { const b = ctx(...x); return b ? `${b}\nESTILO (trate siempre de Señor): ${MODOS[modo()]}\nRUTINAS: ${rutinas().join(', ')}\nCONSEJO DE GASTO: ${consejo()}` : b; };
  /* Control de montos por voz o texto: absurdos se rechazan, grandes se confirman. */
  const sinControl = C.command;
  let porConfirmar = null;
  C.command = (raw, ...x) => {
    const s = String(raw), q = plano(s);
    if (porConfirmar && Date.now() - porConfirmar.t < 120000) {
      const p = porConfirmar; porConfirmar = null;
      if (/^(si )?(confirmo|confirmar)$/.test(q)) return sinControl(p.cmd, ...p.x);
      if (/^(no|cancelar|cancela)$/.test(q)) return { say: 'No lo guardé, Señor.' };
    }
    const verbo = /gast[eé]|\bdebo\b|pagu[eé]|cobr[eé]|me pagaron|me pag[oó]|me debe|ahorr[eé]|apart[eé]|junt[eé]|abon[eé]|meta|mi ingreso mensual es/i.exec(s);
    const f = verbo && window.jvFrase(s, verbo.index + verbo[0].length);
    if (!f || !(f.v > 0)) return sinControl(raw, ...x);
    const ingreso = /ingreso mensual/i.test(verbo[0]), t = Number(leer('jarvis_hud_state_v1', {}).exchangeRate) || 36.5;
    const cord = /c\$|c[oó]rdoba|peso/i.test(s.slice(f.ini, f.fin)), usd = cord ? f.v / t : f.v; // usd solo para avisar de cifras exageradas
    if (usd >= 1e9) return { say: 'Señor, ese monto es absurdo' };
    // Deja la cantidad en cifras para que la entienda el resto de Jarvis.
    const cifra = String(ingreso ? Math.round(f.v) : Math.round(f.v * 100) / 100) + (cord ? ' cordobas' : '');
    const cmd = s.slice(0, f.ini) + cifra + s.slice(f.fin);
    if (usd >= 1e7 - 0.01) { porConfirmar = { cmd, x, t: Date.now() }; return { say: `Señor, son ${cord ? f.v.toLocaleString('en-US') + ' córdobas' : 'US$ ' + Math.round(f.v).toLocaleString('en-US')}. Diga «confirmo» para guardarlo, o «cancelar».` }; }
    return sinControl(cmd, ...x);
  };
  const tarjeta = () => { const r = rutinas(); return (r.length ? `Señor, noto que lleva 3 días seguidos en: ${r.join(', ')}. ` : '') + (gastos().length ? consejo() : ''); };
  const enviados = {};
  setInterval(() => {
    const d = new Date(), h = d.getHours(), k = R.dia(d) + h;
    if ((window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) || (h !== 7 && h !== 19) || enviados[k] || !window.Notification || Notification.permission !== 'granted') return;
    enviados[k] = 1;
    try { new Notification(h === 7 ? 'Buenos días, Señor' : 'Señor, ¿qué hizo hoy?', { body: h === 7 ? T.manana('') : 'Abra JARVIS y anótelo.' }); } catch (_) {}
  }, 30000);
  setInterval(() => {
    const host = [...document.body.children].find((e) => e.shadowRoot && e.shadowRoot.querySelector('nav')); if (!host) return;
    const b = host.shadowRoot.querySelector('#voz-estado'), J = window.JARVIS_CORE;
    if (b) b.classList.toggle('habla', !!((window.speechSynthesis && speechSynthesis.speaking) || (J && J.state() === 'speak')));
  }, 200);
  window.JARVIS_V9 = { rutinas, consejo, modo, cambiar, tarjeta };
})();
