/* V12 · crea archivos PDF y Word (.docx) sin librerías */
(() => {
  'use strict';
  const W = { n: [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 761, 556, 500, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 500, 611, 500, 500, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 500, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500], b: [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 761, 556, 500, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 500, 611, 500, 500, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 500, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556] };
  const CP = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
  const code = (c) => { const n = c.charCodeAt(0); if ((n >= 32 && n < 127) || (n >= 160 && n < 256)) return n; const i = CP.indexOf(c); return i >= 0 ? 128 + i : 63; };
  // Texto de Gemini -> bloques {t: h1|h2|li|p, s}
  const parse = (txt) => String(txt || '').replace(/```\w*/g, '').split(/\r?\n/).map((l) => l.trim().replace(/\*\*|__|`/g, '')).filter(Boolean).map((l) => {
    let m;
    if ((m = l.match(/^#\s+(.*)/))) return { t: 'h1', s: m[1] };
    if ((m = l.match(/^#{2,6}\s+(.*)/))) return { t: 'h2', s: m[1] };
    if ((m = l.match(/^[-*•]\s+(.*)/))) return { t: 'li', s: m[1] };
    return { t: 'p', s: l };
  });
  const bytes = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);

  function pdf(blocks) {
    const PW = 612, PH = 792, M = 64, pages = [[]];
    let y = PH - M;
    const width = (s, f, sz) => Array.from(s).reduce((a, c) => a + W[f][code(c) - 32], 0) * sz / 1000;
    const wrap = (s, f, sz, max) => {
      const out = []; let line = '';
      for (let word of s.split(/\s+/)) {
        const tryL = line ? line + ' ' + word : word;
        if (width(tryL, f, sz) <= max) { line = tryL; continue; }
        if (line) out.push(line);
        while (width(word, f, sz) > max) { let i = word.length - 1; while (i > 1 && width(word.slice(0, i), f, sz) > max) i--; out.push(word.slice(0, i)); word = word.slice(i); }
        line = word;
      }
      if (line) out.push(line);
      return out;
    };
    const esc = (s) => Array.from(s).map((c) => String.fromCharCode(code(c))).join('').replace(/[\\()]/g, '\\$&');
    const put = (s, f, sz, x) => pages[pages.length - 1].push(`BT /${f === 'b' ? 'F2' : 'F1'} ${sz} Tf ${x} ${y.toFixed(1)} Td (${esc(s)}) Tj ET`);
    for (const b of blocks) {
      const f = b.t[0] === 'h' ? 'b' : 'n', sz = b.t === 'h1' ? 18 : b.t === 'h2' ? 13.5 : 11.5, ind = b.t === 'li' ? 16 : 0, lh = sz * 1.45;
      if (b.t[0] === 'h') { y -= 8; if (y < M + 60) { pages.push([]); y = PH - M; } }
      wrap(b.s, f, sz, PW - 2 * M - ind).forEach((line, i) => {
        y -= lh;
        if (y < M) { pages.push([]); y = PH - M - lh; }
        if (b.t === 'li' && !i) put('•', 'n', sz, M + 3);
        put(line, f, sz, M + ind);
      });
      y -= b.t === 'li' ? 2 : 7;
    }
    const obj = ['<< /Type /Catalog /Pages 2 0 R >>', '',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
    const kids = [];
    for (const p of pages) {
      const c = p.join('\n'), n = obj.length + 1;
      kids.push(n + ' 0 R');
      obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${n + 1} 0 R >>`, `<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
    }
    obj[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
    let out = '%PDF-1.4\n'; const off = [];
    obj.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const x = out.length;
    out += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n` + off.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
    return bytes(out);
  }

  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = (d) => { let c = 0xffffffff; for (const x of d) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) { // sin compresión: suficiente para un .docx
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    const rec = (len, fill) => { const a = new Uint8Array(len), v = new DataView(a.buffer); fill(v); return a; };
    for (const [name, text] of files) {
      const n = enc.encode(name), d = enc.encode(text), c = crc(d);
      const common = (v, at) => { v.setUint16(at, 20, true); v.setUint16(at + 2, 0x800, true); v.setUint16(at + 8, 33, true); v.setUint32(at + 10, c, true); v.setUint32(at + 14, d.length, true); v.setUint32(at + 18, d.length, true); v.setUint16(at + 22, n.length, true); };
      parts.push(rec(30, (v) => { v.setUint32(0, 0x04034b50, true); common(v, 4); }), n, d);
      cen.push(rec(46, (v) => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, off, true); }), n);
      off += 30 + n.length + d.length;
    }
    const size = cen.reduce((a, p) => a + p.length, 0);
    const end = rec(22, (v) => { v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, off, true); });
    const all = [...parts, ...cen, end], out = new Uint8Array(all.reduce((a, p) => a + p.length, 0));
    let i = 0; for (const p of all) { out.set(p, i); i += p.length; }
    return out;
  }
  function docx(blocks) {
    const x = (s) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const body = blocks.map((b) => {
      const head = b.t[0] === 'h', sz = b.t === 'h1' ? 36 : b.t === 'h2' ? 28 : 22;
      return `<w:p><w:pPr><w:spacing w:before="${head ? 200 : 0}" w:after="120"/>${b.t === 'li' ? '<w:ind w:left="567" w:hanging="283"/>' : ''}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${head ? '<w:b/>' : ''}<w:sz w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${x((b.t === 'li' ? '•  ' : '') + b.s)}</w:t></w:r></w:p>`;
    }).join('');
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    return zip([
      ['[Content_Types].xml', H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
      ['_rels/.rels', H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/document.xml', H + `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>`],
    ]);
  }
  const api = { parse, pdf, docx };
  if (typeof window !== 'undefined') window.JARVIS_FILES = api; else module.exports = api;
})();
