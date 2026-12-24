/* Resumen de gastos reales. Cada gasto: {id, t (ms), usd, k (categoría)}. */
(function (g) {
  'use strict';
  function resumen(lista, tasa, ahora) {
    const d = new Date(ahora), hoy = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const semana = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 6).getTime(), mes = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    const val = (lista || []).filter(x => x && (x.usd > 0 || x.nio > 0));
    const suma = a => Math.round(a.reduce((s, x) => s + (x.usd || 0) * tasa, 0) * 100) / 100;
    const sumaN = a => Math.round(a.reduce((s, x) => s + (x.nio || 0), 0) * 100) / 100;
    const delMes = val.filter(x => x.t >= mes), cat = {};
    delMes.forEach(x => { const k = String(x.k || '').trim() || 'Gasto'; (cat[k] = cat[k] || []).push(x); });
    return { hoy: suma(val.filter(x => x.t >= hoy)), semana: suma(val.filter(x => x.t >= semana)), mes: suma(delMes), total: val.length,
      hoyN: sumaN(val.filter(x => x.t >= hoy)), semanaN: sumaN(val.filter(x => x.t >= semana)), mesN: sumaN(delMes),
      categorias: Object.keys(cat).map(k => ({ k, c: suma(cat[k]), n: sumaN(cat[k]) })).sort((a, b) => (b.c + b.n / 36.5) - (a.c + a.n / 36.5)),
      historial: val.slice().sort((a, b) => b.t - a.t) };
  }
  g.JARVIS_RESUMEN = resumen;
})(globalThis);
