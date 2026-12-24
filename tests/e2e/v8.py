import os, sys, subprocess, time, atexit
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(__file__),'..','..')
srv=subprocess.Popen([sys.executable,'-m','http.server','4175','-d',os.path.join(ROOT,'dist')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); atexit.register(srv.kill); time.sleep(1)
R=[]
def ck(n,ok,d=''): R.append(bool(ok)); print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' -> '+str(d)[:700]))
with sync_playwright() as p:
    pg=p.chromium.launch(args=['--no-sandbox']).new_page(viewport={'width':412,'height':915}); errs=[]
    pg.on('pageerror',lambda e:errs.append(getattr(e,'stack',None) or str(e)))
    pg.goto('http://localhost:4175/'); pg.wait_for_timeout(1500); pg.wait_for_timeout(1500); pg.evaluate("JARVIS_COFRE.crear('482915')")
    ck('sin datos lo dice', pg.evaluate("JARVIS_TOTAL.relato(7)")=='Señor, no tengo ese dato todavía.')
    pg.evaluate("""()=>{const T=Date.now(),d=n=>JARVIS_RETO.dia(new Date(T-n*864e5));
    JARVIS_GASTOS.add({id:'a',t:T,usd:10,k:'comida'});JARVIS_GASTOS.add({id:'b',t:T-9*864e5,usd:1,k:'bus'});
    localStorage.setItem('jv_vd_hab',JSON.stringify([{t:'Leer',days:[d(1)]}]));
    localStorage.setItem('jarvis_v4_reto',JSON.stringify({start:d(4),activo:true,done:{[d(4)]:1}}));
    localStorage.setItem('jarvis_largas_fechas',JSON.stringify({'Lección X':d(0)}));}""")
    r=pg.evaluate("JARVIS_TOTAL.relato(7)"); ck('relato une gasto, hábito, reto y lección', all(x in r for x in ['C$ 366','Leer (1)','1 día','Lección X']), r)
    a=' '.join(pg.evaluate("JARVIS_TOTAL.avisos()")); ck('tres avisos con datos', 'gastó más' in a and '3 días' in a and 'Leer' in a, a)
    o=pg.evaluate("JARVIS_CEREBRO.command('¿Qué hice esta semana, Señor?')"); ck('orden de la semana', o and 'Leer' in o['say'], o)
    ck('diario guarda', 'Guardado' in pg.evaluate("JARVIS_CEREBRO.command('mi día: vendí una app')")['say'] and 'vendí una app' in pg.evaluate("JARVIS_TOTAL.relato(1)"))
    q="(s)=>{const r=[...document.body.querySelectorAll('*')].find(e=>e.shadowRoot&&e.shadowRoot.querySelector('nav')).shadowRoot;r.querySelector(s).click()}"
    pg.evaluate("()=>{window.n=0;JARVIS_CORE.listenOnce=async()=>++window.n<3;window.c='';JARVIS_CORE.dispatch=async t=>{window.c=t}}")
    pg.evaluate(q,'main [data-a=voz]'); pg.wait_for_timeout(500); ck('conversación sigue sin tocar y para con silencio', pg.evaluate('window.n')==3, pg.evaluate('window.n'))
    pg.evaluate(q,'main [data-a=camara]'); pg.wait_for_timeout(300); ck('botón de cámara pide visión', pg.evaluate('window.c')=='mira esto')
    ck('sin errores', not errs, errs)
print(sum(R),'de',len(R)); sys.exit(0 if all(R) else 1)
