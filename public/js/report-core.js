/* Reporte semanal con datos reales (lógica pura, probada con node --test) */
(function (root) {
  'use strict';
  const DAY = 864e5, p2 = (n) => String(n).padStart(2, '0');
  const dk = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const weekStart = (now) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }; // lunes
  const sum = (a) => a.reduce((s, x) => s + (Number(x.usd) || 0), 0);
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  /** in: { sales:[{ts,usd}], cobros:[{usd,paid,paidAt,due}], clientes:[{name,stage,last,born}], goalUsd, now } */
  function build(inp) {
    const now = inp.now || Date.now(), ws = weekStart(now), pw = ws - 7 * DAY, n = new Date(now);
    const sales = Array.isArray(inp.sales) ? inp.sales : [], cobros = Array.isArray(inp.cobros) ? inp.cobros : [], cli = Array.isArray(inp.clientes) ? inp.clientes : [];
    const wk = sales.filter((s) => s.ts >= ws && s.ts < ws + 7 * DAY), prev = sales.filter((s) => s.ts >= pw && s.ts < ws);
    const wkUsd = sum(wk), prevUsd = sum(prev), byDay = {};
    wk.forEach((s) => { const k = new Date(s.ts).getDay(); byDay[k] = (byDay[k] || 0) + (Number(s.usd) || 0); });
    const bestK = Object.keys(byDay).sort((a, b) => byDay[b] - byDay[a])[0];
    const monthUsd = sum(sales.filter((s) => { const d = new Date(s.ts); return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth(); }));
    const dim = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate(), elapsed = Math.max(1, n.getDate());
    const goal = Number(inp.goalUsd) || 0, proj = monthUsd / elapsed * dim;
    const open = cobros.filter((c) => !c.paid), overdue = open.filter((c) => c.due && new Date(c.due + 'T00:00:00').getTime() < new Date(now).setHours(0, 0, 0, 0));
    const paidWk = cobros.filter((c) => c.paid && c.paidAt >= ws);
    const active = cli.filter((c) => !['cliente', 'cerrado', 'perdido'].includes(String(c.stage || '').toLowerCase()));
    const sinContacto = active.filter((c) => !c.last || now - c.last > 7 * DAY);
    const r = {
      weekUsd: wkUsd, weekCount: wk.length, prevUsd, deltaPct: prevUsd > 0 ? Math.round((wkUsd - prevUsd) / prevUsd * 100) : null,
      bestDay: bestK == null ? null : { name: DIAS[bestK], usd: byDay[bestK] },
      monthUsd, goal, goalPct: goal > 0 ? Math.round(monthUsd / goal * 100) : null, projection: Math.round(proj), onTrack: goal > 0 ? proj >= goal : null,
      pendingUsd: sum(open), pendingCount: open.length, overdueUsd: sum(overdue), overdueCount: overdue.length, paidWeekUsd: sum(paidWk), paidWeekCount: paidWk.length,
      newClients: cli.filter((c) => c.born >= ws).length, sinContacto: sinContacto.length, sinContactoNames: sinContacto.slice(0, 3).map((c) => String(c.name).split(' ')[0]),
    };
    r.text = toText(r); r.say = toSay(r); return r;
  }
  const $ = (n) => '$' + Math.round(n).toLocaleString('en-US');
  function toText(r) {
    const L = ['Reporte semanal j.A.R.V.I.S.'];
    L.push(`Ventas: ${$(r.weekUsd)} (${r.weekCount})` + (r.deltaPct == null ? '' : `, ${r.deltaPct >= 0 ? '+' : ''}${r.deltaPct}% vs semana pasada`));
    if (r.bestDay) L.push(`Mejor día: ${r.bestDay.name} (${$(r.bestDay.usd)})`);
    if (r.goal > 0) L.push(`Mes: ${$(r.monthUsd)} de ${$(r.goal)} (${r.goalPct}%). Proyección: ${$(r.projection)} ${r.onTrack ? '✓ en camino' : '⚠ por debajo de la meta'}`);
    L.push(`Cobros: ${$(r.paidWeekUsd)} cobrado esta semana; por cobrar ${$(r.pendingUsd)}` + (r.overdueCount ? `, ${r.overdueCount} atrasado(s) (${$(r.overdueUsd)})` : ''));
    L.push(`Clientes: ${r.newClients} nuevo(s); ${r.sinContacto} sin contactar en 7 días` + (r.sinContactoNames.length ? ` (${r.sinContactoNames.join(', ')})` : ''));
    return L.join('\n');
  }
  function toSay(r) {
    let s = r.weekCount ? `Esta semana vendió ${Math.round(r.weekUsd)} dólares en ${r.weekCount} venta${r.weekCount > 1 ? 's' : ''}` : 'Esta semana no registró ventas';
    if (r.deltaPct != null) s += `, ${Math.abs(r.deltaPct)} por ciento ${r.deltaPct >= 0 ? 'más' : 'menos'} que la anterior`;
    s += '. ';
    if (r.goal > 0) s += r.onTrack ? `Al ritmo actual cierra el mes en ${r.projection} dólares, en camino a la meta. ` : `Al ritmo actual cierra el mes en ${r.projection} dólares, por debajo de la meta de ${Math.round(r.goal)}. `;
    if (r.pendingCount) s += `Por cobrar ${Math.round(r.pendingUsd)} dólares${r.overdueCount ? `, ${r.overdueCount} atrasado${r.overdueCount > 1 ? 's' : ''}` : ''}. `;
    if (r.sinContacto) s += `${r.sinContacto} cliente${r.sinContacto > 1 ? 's' : ''} sin contactar.`;
    return s.trim();
  }
  const api = { build, weekStart, toText, toSay };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JARVIS_REPORT_CORE = api;
})(typeof self !== 'undefined' ? self : this);
