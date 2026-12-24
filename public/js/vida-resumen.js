/* Vida: cálculo sobre datos reales. Tarea: {t, d, c (creada ms), f (hecha ms)}. Hábito: {t, days:['AAAA-MM-DD']}. */
(function (g) {
  'use strict';
  const p2 = (n) => String(n).padStart(2, '0');
  const dia = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  function resumen(tareas, habitos, ahora) {
    const n = new Date(ahora), hoy = dia(n);
    const desde = {
      dia: hoy,
      semana: dia(new Date(n.getFullYear(), n.getMonth(), n.getDate() - 6)),
      mes: dia(new Date(n.getFullYear(), n.getMonth(), 1))
    };
    const T = (Array.isArray(tareas) ? tareas : []).filter((x) => x && x.t);
    const H = (Array.isArray(habitos) ? habitos : []).filter((x) => x && x.t).map((h) => ({ ...h, days: Array.isArray(h.days) ? h.days : [] }));
    const periodo = {};
    Object.keys(desde).forEach((k) => {
      const en = (s) => s >= desde[k] && s <= hoy;
      const hechas = T.filter((x) => x.d && x.f && en(dia(new Date(x.f))));
      const marcas = H.map((h) => ({ t: h.t, n: h.days.filter(en).length })).filter((h) => h.n);
      periodo[k] = { hechas, marcas, total: hechas.length + marcas.reduce((s, h) => s + h.n, 0) };
    });
    const eventos = [];
    T.forEach((x) => {
      const ms = x.d ? x.f : x.c;
      eventos.push({ tipo: 'tarea', t: x.t, fecha: ms ? dia(new Date(ms)) : '', estado: x.d ? 'Hecha' : 'Pendiente' });
    });
    H.forEach((h) => h.days.forEach((f) => eventos.push({ tipo: 'habito', t: h.t, fecha: f, estado: 'Cumplido' })));
    eventos.sort((a, b) => b.fecha.localeCompare(a.fecha));
    return {
      hoy, periodo, eventos,
      pendientes: T.filter((x) => !x.d),
      habitos: H.map((h) => ({ t: h.t, hoy: h.days.includes(hoy) })),
      vacio: !T.length && !H.length
    };
  }
  g.JARVIS_VIDA = { resumen, dia };
})(globalThis);
