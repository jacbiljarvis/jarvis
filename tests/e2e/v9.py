import os, sys, subprocess, time, atexit, json
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(__file__),'..','..')
srv=subprocess.Popen([sys.executable,'-m','http.server','4176','-d',os.path.join(ROOT,'dist')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); atexit.register(srv.kill); time.sleep(1)
R=[]
def ck(n,ok,d=''): R.append(bool(ok)); print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' -> '+str(d)[:300]))
Q="(s)=>{const r=[...document.body.children].find(e=>e.shadowRoot&&e.shadowRoot.querySelector('nav')).shadowRoot;const b=r.querySelector(s);if(b)b.click();return !!b}"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    c=b.new_context(permissions=['camera'],viewport={'width':412,'height':915}); pg=c.new_page(); errs=[]; sent=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    def gem(route):
        sent.append(route.request.post_data or ''); route.fulfill(status=200,content_type='application/json',body=json.dumps({'candidates':[{'content':{'parts':[{'text':'Veo una taza azul, Señor.'}]},'finishReason':'STOP'}]}))
    c.route('**/generativelanguage.googleapis.com/**',gem)
    pg.goto('http://localhost:4176/'); pg.evaluate("localStorage.setItem('jarvis_gemini_keys_v1',JSON.stringify(['CLAVE-SECRETA-PRUEBA']))"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate(Q,'main [data-a=camara]'); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('#jv-cam-shot').click()"); pg.wait_for_timeout(2500)
    out=pg.evaluate("document.querySelector('#jv-cam-out').innerText"); ck('cámara: foto y respuesta en texto (IA simulada)', 'taza azul' in out, out)
    ck('las llaves no van en el contenido enviado', sent and not any('CLAVE-SECRETA' in s for s in sent), len(sent))
    pg.evaluate("document.querySelector('#jv-cam-x').click()")
    pg.evaluate("""()=>{const d=n=>JARVIS_RETO.dia(new Date(Date.now()-n*864e5));localStorage.setItem('jarvis_v4_reto',JSON.stringify({start:d(2),activo:true,done:{[d(0)]:1,[d(1)]:1,[d(2)]:1}}));JARVIS_GASTOS.add({id:'z',t:Date.now(),usd:10,k:'comida'})}""")
    ck('rutina de 3 días', 'hacer su Reto' in pg.evaluate("JARVIS_V9.rutinas()"))
    say=lambda t: pg.evaluate("t=>JARVIS_CEREBRO.command(t).say",t)
    ck('sin ingreso lo dice', 'No tengo su ingreso' in say('aconséjeme'))
    say('mi ingreso mensual es 100'); ck('consejo con ingreso', 'más que su ingreso' in say('aconséjeme'))
    for m in ['serio','divertido','entrenador']:
        say('modo '+m); ck('modo '+m+' por orden', pg.evaluate("JARVIS_V9.modo()")==m)
    pg.evaluate(Q,'nav [data-s=inicio]'); pg.wait_for_timeout(400)
    ck('modo por botón', pg.evaluate(Q,'main [data-a=mserio]') and pg.evaluate("JARVIS_V9.modo()")=='serio')
    ctx=pg.evaluate("JARVIS_CEREBRO.contexto('hola')"); ck('contexto sin llaves', 'CLAVE-SECRETA' not in ctx)
    pg.evaluate("JARVIS_CORE.state=()=>'speak'"); pg.wait_for_timeout(500)
    ck('reactor se mueve al hablar', pg.evaluate("!![...document.body.children].find(e=>e.shadowRoot&&e.shadowRoot.querySelector('nav')).shadowRoot.querySelector('.habla')"))
    for t in ['abre youtube','pon música de salsa']:
        r=pg.evaluate("t=>JSON.stringify(JARVIS_CORE._test.localIntent(t))",t); ck('entiende: '+t, r and r!='null', r)
    ck('sin errores', not errs, errs)
print(sum(R),'de',len(R)); sys.exit(0 if all(R) else 1)
