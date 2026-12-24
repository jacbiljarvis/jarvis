// Descarga Orbitron y Rajdhani a public/fonts para que la app los traiga dentro (sin internet).
// Uso: node scripts/fetch-fonts.mjs   (necesita internet UNA vez)
import fs from 'fs';
const fams = [['Orbitron', '400;500;600;700;800;900'], ['Rajdhani', '500;600;700']];
const ua = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
let css = '';
for (const [f, w] of fams) {
  const t = await (await fetch(`https://fonts.googleapis.com/css2?family=${f}:wght@${w}&display=swap`, { headers: { 'User-Agent': ua } })).text();
  for (const m of t.matchAll(/@font-face\s*{[^}]*}/g)) {
    const block = m[0]; if (!/latin(?!-ext)|U\+0000-00FF/.test(t.slice(Math.max(0, m.index - 30), m.index)) && /U\+0100/.test(block)) continue;
    const url = block.match(/url\((https:[^)]+\.woff2)\)/)[1];
    const weight = block.match(/font-weight:\s*(\d+)/)[1];
    const name = `${f}-${weight}.woff2`;
    fs.writeFileSync(`public/fonts/${name}`, Buffer.from(await (await fetch(url)).arrayBuffer()));
    css += `@font-face{font-family:'${f}';font-weight:${weight};font-style:normal;font-display:swap;src:url('/fonts/${name}') format('woff2');}\n`;
  }
}
fs.writeFileSync('public/fonts/fonts.css', css);
console.log('Fuentes listas en public/fonts');
