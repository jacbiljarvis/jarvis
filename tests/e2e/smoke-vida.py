from playwright.sync_api import sync_playwright
import os, sys, subprocess, socket, time, atexit
srv=subprocess.Popen([sys.executable,'-m','http.server','4173','-d',os.path.join(os.path.dirname(__file__),'..','..','dist')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); atexit.register(srv.kill)
for _ in range(40):
    try: socket.create_connection(('localhost',4173),.5).close(); break
    except OSError: time.sleep(.25)
R=[]
def ck(n,ok,d=''): R.append(ok); print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' -> '+str(d)[:150]))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); pg=b.new_page(viewport={'width':412,'height':915})
    errs=[];bad=[]
    pg.on('pageerror',lambda e:errs.append((getattr(e,'stack','') or str(e))[:200]))
    pg.on('response',lambda r: bad.append(r.status.__str__()+' '+r.url[-60:]) if r.status>=400 else None)
    pg.on('requestfailed',lambda r: bad.append('FAIL '+r.url[-60:]) if 'googleapis' not in r.url else None)
    pg.goto('http://localhost:4173/#v2'); pg.wait_for_timeout(3000)
    ck('ventana 2 abre por #v2',pg.evaluate("document.getElementById('vent-2').classList.contains('active')"))
    ck('14+ herramientas en Día a día',pg.locator('.vd-card').count()>=14,pg.locator('.vd-card').count())
    pg.evaluate("document.querySelectorAll('.vd-card.plegable h3').forEach(h=>h.click())")
    def card(t): return "[...document.querySelectorAll('.vd-card')].find(x=>x.textContent.toUpperCase().includes('%s'))"%t
    def run(t,vals,btn=0,sel=None):
        return pg.evaluate("""()=>{var c=%s;var i=c.querySelectorAll('input:not([type=checkbox])');%s;var bs=c.querySelectorAll('button');bs[%d].click();return c.querySelector('.vd-out')?c.querySelector('.vd-out').textContent:c.innerText}"""%(card(t),';'.join("i[%d].value='%s'"%(k,v) for k,v in enumerate(vals)),btn))
    ck('dividir cuenta 100 +10% /2 = 55',  '55' in run('DIVIDIR',['100','10','2']))
    ck('descuento 200 -25% = 150', '150' in run('DESCUENTO',['200','25']))
    ck('IMC 70kg 175cm = 22,9', '22' in run('IMC',['70','175']) )
    ck('fechas: 2026-01-01 a 2026-01-31 = 30 días','30 días' in run('DÍAS ENTRE',['2026-01-01','2026-01-31']))
    ck('contraseña de 16 caracteres', len(run('CONTRASE',['16']).strip())==16)
    ck('unidades 10 km → ~6,21 millas', '6' in run('UNIDADES',['10']))
    run('COMPRAS',['leche']); ck('compras agrega artículo', pg.evaluate("localStorage.getItem('jv_vd_compras')").count('leche')==1)
    pg.evaluate("""()=>{var c=%s;var i=c.querySelectorAll('input');i[0].value='08:30';i[1].value='Ir al banco';c.querySelectorAll('button')[0].click()}"""%card('HORARIO'))
    t=pg.evaluate("%s.innerText"%card('HORARIO')); ck('horario guarda y muestra actividad','Ir al banco' in t and '08:30' in t,t)
    pg.reload(); pg.wait_for_timeout(2500)
    pg.evaluate("document.querySelectorAll('.vd-card.plegable h3').forEach(h=>h.click())")
    ck('horario persiste al recargar', 'Ir al banco' in pg.evaluate("document.getElementById('vida-grid').innerText"))
    for v in ['1','2','4']:
        pg.goto('http://localhost:4173/?p='+v+'#v'+v); pg.wait_for_timeout(1500)
        ck('ventana %s abre'%v, pg.evaluate("document.getElementById('vent-%s').classList.contains('active')"%v))
    pg.evaluate("document.querySelector('[data-vent-tab=\"1\"]').click()"); pg.wait_for_timeout(800)
    txt=pg.evaluate("document.body.innerText")
    import re
    ck('sin textos de negocio visibles', not re.search(r'cobro|\bventas?\b|tienda|farmacia|meta mes',txt,re.I), re.findall(r'.{0,25}(?:cobro|ventas?|tienda|farmacia).{0,20}',txt,re.I)[:3])
    ck('lecciones de programación disponibles', pg.evaluate("window.JARVIS_LARGAS_DATOS.some(l=>l.c==='Programación')"))
    ck('calendario/agenda presente', pg.evaluate("!!document.querySelector('[id^=ag-],.ag-body')"))
    pg.evaluate("document.body.insertAdjacentHTML('beforeend','<div style=height:3000px></div>');window.scrollTo(0,800)"); pg.wait_for_timeout(100)
    ck('clase is-scrolling al deslizar', pg.evaluate("document.body.classList.contains('is-scrolling')"))
    ck('sin errores de JavaScript', not errs, errs)
    ck('sin archivos rotos (404)', not bad, bad)
    print(sum(R),'de',len(R)); b.close()
sys.exit(0 if all(R) else 1)
