import os, sys, subprocess, time, atexit, json
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(__file__),'..','..')
srv=subprocess.Popen([sys.executable,'-m','http.server','4178','-d',os.path.join(ROOT,'dist')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); atexit.register(srv.kill); time.sleep(1)
R=[]
def ck(n,ok,d=''): R.append(bool(ok)); print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' -> '+str(d)[:300]))
MSG='Señor, respaldo creado y cifrado con su PIN. Guárdelo en un lugar seguro.'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    c=b.new_context(permissions=['camera','notifications'],viewport={'width':412,'height':915},accept_downloads=True); g=c.new_page(); E=g.evaluate; err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.add_init_script("localStorage.setItem('jarvis_sin_llaves','1')")
    g.goto('http://localhost:4178/'); g.wait_for_timeout(2000)
    E("()=>{localStorage.setItem('jarvis_diario',JSON.stringify([{f:JARVIS_RETO.dia(new Date()),t:'DIARIOSECRETO'}]));localStorage.setItem('jv_lock',JSON.stringify({}))}")
    A='#arc-host '; tap=lambda s:g.locator(A+s).first.click()
    apps=lambda:(E("JARVIS_COFRE.cerrar()"), g.goto('http://localhost:4178/'), g.wait_for_timeout(1500), tap('nav button[data-s=apps]'))
    apps(); tap('[data-a=dinero]'); ck('sin PIN SÍ entra a Dinero','DINERO' in g.locator(A+'main').inner_text().upper())
    for s in ['vida','reto','salud','aprender','asistente']:
        apps(); tap('.grid [data-a=%s]'%s); g.wait_for_timeout(300); ck('sin PIN entra a '+s, not g.locator('#cf.on').count())
    # crear PIN desde la pantalla
    apps(); tap('[data-a=boveda]'); ck('pide crear PIN','CREE SU PIN' in g.inner_text('#cf'))
    g.fill('#cf-p','4821'); g.fill('#cf-p2','4821'); g.click('#cf-ok'); g.wait_for_timeout(500); ck('rechaza PIN de 4','de 6 a 8' in g.inner_text('#cf-msg'))
    g.fill('#cf-p','482915'); g.fill('#cf-p2','482915'); g.click('#cf-ok'); g.wait_for_selector('#cf-p2',state='detached'); 
    ls=lambda:E("JSON.stringify(Object.assign({},localStorage))")
    ck('diario viejo migrado, sin copia legible','DIARIOSECRETO' not in ls(), ls())
    g.fill('#cf-p','482915'); g.click('#cf-ok'); g.wait_for_selector('#cf-add')
    g.fill('#cf-t','Banco'); g.fill('#cf-n','BOVEDASECRETA'); g.click('#cf-add'); g.wait_for_selector('.i'); ck('Bóveda guarda y muestra','BOVEDASECRETA' in g.inner_text('#cf'))
    ck('Bóveda cifrada en la memoria','BOVEDASECRETA' not in ls() and '482915' not in ls())
    g.click('#cf-x'); apps(); tap('[data-a=boveda]'); ck('ataque: entrar a Bóveda sin PIN','BOVEDASECRETA' not in g.inner_text('#cf') and g.locator('#cf-add').count()==0)
    g.click('#cf-x'); tap('[data-a=verdiario]'); ck('ataque: entrar a Diario sin PIN','DIARIOSECRETO' not in g.inner_text('#cf'))
    for i in range(3):
        g.fill('#cf-p','000000'); g.click('#cf-ok'); g.wait_for_function("!document.querySelector('#cf-ok').disabled")
    g.fill('#cf-p','482915'); g.click('#cf-ok'); g.wait_for_timeout(500); ck('3 fallos: bloqueo aun con PIN bueno','Espere' in g.inner_text('#cf-msg') and not g.locator('#cf-add').count())
    w=E("JSON.parse(localStorage.getItem('jv_lock_fail')).until-Date.now()"); ck('bloqueo de 1 minuto',40000<w<=60000,w)
    E("localStorage.removeItem('jv_lock_fail')"); g.fill('#cf-p','482915'); g.click('#cf-ok'); g.wait_for_selector('#cf-add'); ck('Diario muestra con PIN','DIARIOSECRETO' in g.inner_text('#cf'))
    ck('el Diario no va a la IA', 'DIARIOSECRETO' not in E("JARVIS_CEREBRO.contexto()||''"))
    E("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
    ck('al salir de la app se cierra', not E("JARVIS_COFRE.abierto()") and not g.locator('#cf.on').count())
    # respaldo
    apps(); tap('[data-a=config]'); ck('Diagnóstico visible en Configuración',g.locator('#cf-diag').is_visible())
    g.click('#cf >> text=Respaldar mi J.A.R.V.I.S.'); g.fill('#cf-p','482915')
    with g.expect_download() as d: g.click('#cf-ok')
    txt=open(d.value.path()).read(); g.wait_for_timeout(300); ck('mensaje exacto',MSG in g.inner_text('#cf-msg'))
    ck('archivo sin texto legible',not any(x in txt for x in ['DIARIOSECRETO','BOVEDASECRETA','jarvis_','482915']) and set(json.loads(txt))=={'jarvis','s','iv','c'})
    R2=lambda pin:E("async a=>{try{await JARVIS_COFRE.restaurar(a[0],a[1]);return 'ABRIO'}catch(e){return e.message}}",[txt,pin])
    ck('ataque: abrir respaldo sin PIN',R2('')!='ABRIO'); ck('ataque: PIN equivocado',R2('111111')!='ABRIO')
    bad=json.loads(txt); bad['c']=('A' if bad['c'][0]!='A' else 'B')+bad['c'][1:]; 
    E("localStorage.removeItem('jv_lock_fail')"); ck('archivo alterado se rechaza',E("async t=>{try{await JARVIS_COFRE.restaurar(t,'482915');return false}catch(e){return true}}",json.dumps(bad)))
    E("localStorage.clear()"); ck('restaura en teléfono limpio',R2('482915')=='ABRIO' and E("async()=>{await JARVIS_COFRE.abrir('482915');return JARVIS_COFRE.diario()[0].t}")=='DIARIOSECRETO')
    ck('no queda botón que saque texto plano', E("()=>{const b=document.getElementById('jv-s-bk')||[...document.body.children].map(e=>e.shadowRoot?.querySelector('#jv-s-bk')).find(Boolean);b.click();return !!document.querySelector('#cf.on #cf-p')}"))
    # APK simulado: el archivo pasa por el plugin nativo
    n=c.new_page(); n.add_init_script("window.__f=[];window.Capacitor={isNativePlatform:()=>true,registerPlugin:()=>new Proxy({},{get:()=>async()=>({})}),Plugins:{JarvisFiles:{save:async o=>{window.__f.push(o);return{where:'Descargas/'+o.name}}}}}")
    n.goto('http://localhost:4178/'); n.wait_for_timeout(2000)
    n.evaluate("JARVIS_COFRE.ver('respaldo')"); n.fill('#cf-p','482915'); n.click('#cf-ok'); n.wait_for_function("window.__f.length>0")
    import base64
    f=base64.b64decode(n.evaluate("window.__f[0].data")).decode(); ck('APK (simulado): guarda por JarvisFiles, cifrado','"jarvis":11' in f and 'DIARIOSECRETO' not in f)
    n.close()
    E("JARVIS_COFRE.ver('diag')"); g.wait_for_selector('text=en verde',timeout=60000); t=g.inner_text('#cf')
    ck('diagnóstico: 5 resultados',all(x in t for x in ['Voz:','Cámara:','Notificaciones:','Memoria:','Respaldo:']),t); print(t)
    g.screenshot(path='/tmp/diag.png')
    ck('sin errores de página',not err,err)
print(f'{sum(R)}/{len(R)}'); sys.exit(0 if all(R) else 1)
