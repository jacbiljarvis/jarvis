import os,sys,subprocess,time,atexit
from playwright.sync_api import sync_playwright
D=os.path.join(os.path.dirname(__file__),'..','..','dist')
s=subprocess.Popen([sys.executable,'-m','http.server','4190','-d',D],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);atexit.register(s.kill);time.sleep(1)
R=[]
def ck(n,o): R.append(bool(o));print('PASS' if o else 'FAIL',n)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    g=b.new_context(permissions=['camera']).new_page();e=[];g.on('pageerror',lambda x:e.append(str(x)))
    g.goto('http://localhost:4190/');g.wait_for_timeout(2000);J=g.evaluate
    ck('v10 cargado',J("!!window.JARVIS_V10"))
    ck('botones en Ajustes',J("[document,...[...document.body.children].map(e=>e.shadowRoot).filter(Boolean)].some(r=>r.querySelector('#jv-sheet-set')?.textContent.includes('Respaldar mi J.A.R.V.I.S.'))"))
    ck('respaldo y restauración, sin llaves',J("()=>{localStorage.setItem('jv_x','1');localStorage.setItem('jarvis_gemini_keys_v1','SECRETA');const f=JARVIS_V10.armar();localStorage.removeItem('jv_x');JARVIS_V10.aplicar(f);return localStorage.getItem('jv_x')==='1'&&!f.includes('SECRETA')}"))
    ck('archiva diario de +90 días',J("()=>{const d=n=>JARVIS_RETO.dia(new Date(Date.now()-n*864e5));localStorage.setItem('jarvis_diario',JSON.stringify([{f:d(120),t:'viejo'},{f:d(1),t:'nuevo'}]));JARVIS_V10.archivar();return JSON.parse(localStorage.getItem('jarvis_diario')).length===1&&localStorage.getItem('jarvis_diario_archivo').includes('viejo')}"))
    ck('diario pide PIN',J("JARVIS_CEREBRO.command('qué hice ayer').say").startswith('Señor, primero cree su PIN'))
    ck('resumen',J("JARVIS_CEREBRO.command('resumen del domingo').say").startswith('Señor, su semana'))
    ck('domingo sin respaldo avisa',J("JARVIS_V10.tocaRespaldo(new Date(2026,11,27))"))
    J("JARVIS_V10.diagnostico()");g.wait_for_selector('text=en verde',timeout=60000)
    t=g.inner_text('#cf')
    ck('diagnóstico muestra 5 resultados',all(x in t for x in['Voz','Cámara','Notificaciones','Memoria','Respaldo']))
    ck('sin errores de página',not e)
print(f'{sum(R)}/{len(R)}');sys.exit(0 if all(R) else 1)
