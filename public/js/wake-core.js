/* Detección tolerante de la palabra «Jarvis» (lógica pura, probada con node --test) */
(function (root) {
  'use strict';
  const TARGET = 'jarvis';
  const EXACT = new Set(['jarvis', 'yarvis', 'jarbis', 'yarbis', 'harvis', 'charvis', 'jervis', 'yervis', 'jarvi', 'garvis', 'darvis', 'jarviz', 'yarvi', 'jarvin', 'jarvic', 'iarvis']);
  function lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  }
  // Un token cuenta si es una variante conocida o suena casi igual (distancia ≤ 2, empieza con sonido parecido y lleva «r» + «v/b»).
  function isWakeToken(t) {
    if (EXACT.has(t)) return true;
    if (t.length < 5 || t.length > 8) return false;
    if (!/^(j|y|h|g|d|c|i|ch|z)/.test(t) || !/a|e/.test(t.slice(1, 3)) || !/r/.test(t.slice(1, 4)) || !/[vb]/.test(t.slice(2, 5))) return false;
    return lev(t, TARGET) <= 2;
  }
  /** Devuelve {index, end} (sobre el texto ya en minúsculas y sin tildes) o null. */
  function find(folded) {
    const re = /[a-z0-9]+/g, toks = []; let m;
    while ((m = re.exec(folded))) toks.push({ t: m[0], i: m.index, e: m.index + m[0].length });
    for (let k = 0; k < toks.length; k++) {
      if (isWakeToken(toks[k].t)) return { index: toks[k].i, end: toks[k].e };
      const nx = toks[k + 1];       // «yar vis», «jar bis»: dos fragmentos cortos que juntos suenan a Jarvis
      if (nx && toks[k].t.length <= 4 && nx.t.length <= 4 && isWakeToken(toks[k].t + nx.t)) return { index: toks[k].i, end: nx.e };
    }
    return null;
  }
  const api = { find, isWakeToken, lev };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JARVIS_WAKE = api;
})(typeof self !== 'undefined' ? self : this);
