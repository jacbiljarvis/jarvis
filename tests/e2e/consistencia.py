"""Recorre las pantallas y revisa letra, tamaño, inglés y el botón Hablar con voz simulada."""
import subprocess, time, re, sys
from playwright.sync_api import sync_playwright
INGLES = re.compile(r"\b(tap|speak|save|cancel|back|close|settings|loading|delete|done|today|start|stop|send|home|profile|health|test|british|english|ok google|hud|offline|online|reset|chat)\b", re.I)
STUB = """window.__rec=0;window.__dicho=[];
class R{start(){window.__rec++;setTimeout(()=>{this.onstart&&this.onstart();this.onend&&this.onend()},100)}stop(){this.onend&&this.onend()}abort(){}}
window.SpeechRecognition=window.webkitSpeechRecognition=R;
speechSynthesis.speak=u=>{window.__dicho.push(u.lang);setTimeout(()=>u.onend&&u.onend(),50)};"""
LEER = """() => { const out=[]; const ver=(r)=>{ for(const e of r.querySelectorAll('*')){ if(e.shadowRoot) ver(e.shadowRoot);
 const t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').trim() || e.placeholder || (e.tagName==='SELECT'?e.selectedOptions[0]?.text:'');
 if(!t||['STYLE','SCRIPT','OPTION','TITLE'].includes(e.tagName)) continue; const b=e.getBoundingClientRect(), s=getComputedStyle(e);
 if(!b.width||!b.height||s.visibility==='hidden'||b.right<=0||b.left>=innerWidth) continue;
 const h=(e.getRootNode().elementFromPoint||document.elementFromPoint).bind(e.getRootNode());
 if(b.top>=0&&b.bottom<=innerHeight){const x=h(b.x+b.width/2,b.y+b.height/2); if(x&&!e.contains(x)&&!x.contains(e)) continue;}
 out.push([t.slice(0,60), s.fontFamily.split(',')[0].replace(/"/g,''), parseFloat(s.fontSize)]) } }; ver(document); return out }"""
p = subprocess.Popen('exec npx vite preview --port 4173 --strictPort', shell=True, stdout=subprocess.DEVNULL); time.sleep(3)
malos = {}; errs = []
with sync_playwright() as w:
    g = w.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']).new_context(viewport={'width': 390, 'height': 800}, permissions=['microphone']).new_page(); g.on('pageerror', lambda e: errs.append(str(e)))
    g.add_init_script(STUB); g.goto('http://localhost:4173/'); g.wait_for_timeout(1500)
    def revisar(n):
        g.wait_for_timeout(300)
        for t, f, s in g.evaluate(LEER):
            why = [x for x, c in (('letra ' + f, f != 'ArcInter' and f != 'monospace'), ('tamaño', s < 12), ('inglés', bool(INGLES.search(t)))) if c]
            if why: malos.setdefault(n, []).append((t[:40], why))
    revisar('llaves'); g.get_by_text('Entrar sin llaves').click(); g.wait_for_timeout(800)
    for s in ('inicio', 'apps', 'modos', 'alertas', 'perfil'):
        g.locator(f'#arc-host nav button[data-s={s}]').click(); revisar(s)
    g.locator('#arc-host nav button[data-s=apps]').click()
    acc = g.evaluate("[...document.querySelector('#arc-host').shadowRoot.querySelectorAll('main [data-a]')].map(b=>b.dataset.a)")
    for a in acc:
        g.locator('#arc-host nav button[data-s=apps]').click(); g.locator(f'#arc-host main [data-a={a}]').first.click(); revisar(a)
        if g.locator('#cf.on').count(): g.locator('#cf-x').click()
        if a == 'asistente':
            g.locator('#arc-host main [data-a=aajustes]').click(); revisar('ajustes')
            g.locator('#arc-host main [data-a=aprobar]').click(); g.wait_for_timeout(1000); voz = g.evaluate('__dicho')
        if a == 'salud':
            fichas = g.locator('#ex-salud .ex-ficha'); total = fichas.count()
            for i in range(total):
                fichas.nth(i).click(); revisar('salud-' + str(i)); g.locator('#ex-salud .ex-volver').click()
            print('salud', total)
        g.evaluate("document.querySelectorAll('.ex.on,#aca.on').forEach(o=>o.classList.remove('on'))")
        if not g.evaluate("document.documentElement.classList.contains('arc-on')"): g.go_back(); g.wait_for_timeout(300)
    for b, i in (('masdinero', 'ex-dinero'), ('masvida', 'ex-vida')):
        g.evaluate("b => b === 'masdinero' ? document.getElementById('in-mas-d').click() : document.querySelector('#vent-2 .in-mas').click()", b)
        fichas = g.locator('#' + i + ' .ex-ficha'); print(i, fichas.count())
        for k in range(fichas.count()):
            fichas.nth(k).click(); revisar(i + str(k)); g.locator('#' + i + ' .ex-volver').click()
        g.locator('#' + i + ' .ex-volver').click()
    for k, v in malos.items(): print(k, len(v), v[:5])
    n = w.chromium.launch().new_page(); n.on('pageerror', lambda e: errs.append(str(e)))
    n.add_init_script("window.__rec=0;window.Capacitor={isNativePlatform:()=>true,registerPlugin:()=>new Proxy({},{get:(_,k)=>k==='then'?undefined:async()=>{if(k==='start')window.__rec++;return {granted:true,mic:true}}})};")
    n.goto('http://localhost:4173/'); n.wait_for_timeout(2500)
    n.evaluate("document.getElementById('jvk')?.remove(); JARVIS_ARC.asistente()"); n.wait_for_timeout(500); antes = n.evaluate('__rec')
    n.locator('#arc-host main [data-a=ahablar]').click(); n.wait_for_timeout(1500); rec = n.evaluate('__rec') - antes
    print('accesos', acc, 'escuchas', rec, 'voz', voz, 'errores', errs)
    for k, v in malos.items(): print(k, len(v), v[:5])
p.terminate(); sys.exit(1 if malos or errs or rec < 1 or not voz else 0)
