import subprocess, sys, time
from playwright.sync_api import sync_playwright
p = subprocess.Popen('exec npx vite preview --port 4173 --strictPort', shell=True, stdout=subprocess.DEVNULL); time.sleep(3)
with sync_playwright() as w:
    g = w.chromium.launch().new_page(viewport={'width': 390, 'height': 800}); errs = []
    g.on('pageerror', lambda e: errs.append(str(e))); g.goto('http://localhost:4173/'); g.wait_for_timeout(2000)
    for t in ('Dinero', 'Vida'):
        g.evaluate("t => [...document.querySelectorAll('button')].filter(b => b.textContent === 'Ver más herramientas')[t === 'Vida' ? 0 : 1]", t)
    n = g.evaluate("""() => { let r = {}; const bs = [...document.querySelectorAll('button')].filter(b => b.textContent === 'Ver más herramientas');
      bs.forEach(b => { b.click(); document.querySelectorAll('.ex.on').forEach(o => { const f = [...o.querySelectorAll('.ex-ficha')]; let ok = 0;
        f.forEach(x => { x.click(); if (o.querySelector('.ex-tool.ex-on').offsetHeight > 0) ok++; o.querySelector('.ex-volver').click(); });
        r[o.id] = [ok, f.length]; o.classList.remove('on'); }); }); return r }""")
    g.evaluate("JARVIS_ACADEMIA.abrir()"); aca = g.is_visible('#aca .aca-barra')
    g.evaluate("document.querySelector('#aca').classList.remove('on'); JARVIS_SALUD.open(); document.getElementById('jvk')?.remove()")
    g.click('#sl-panel [data-a=run]', timeout=5000); g.wait_for_selector('#sl-panel .ex-cuenta', timeout=60000)
    g.screenshot(path='/tmp/d.png')
    if 'se interrumpió' in g.inner_text('#sl-panel'): errs.append('diagnóstico interrumpido')
    print('diagnostico bien', n, 'academia', aca, 'errores', errs)
p.terminate()
sys.exit(0 if aca and not errs and len(n) == 2 and all(a == b and b for a, b in n.values()) else 1)
