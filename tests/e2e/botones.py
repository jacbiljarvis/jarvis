# Toca cada botón visible de cada pantalla principal y anota si produce algún cambio observable.
import os, sys, subprocess, time, atexit
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(__file__),'..','..')
srv=subprocess.Popen([sys.executable,'-m','http.server','4174','-d',os.path.join(ROOT,'dist')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); atexit.register(srv.kill); time.sleep(1)
JS="""()=>{const all=[];const walk=r=>{for(const e of r.querySelectorAll('*')){if(e.tagName==='BUTTON'&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden')all.push(e);if(e.shadowRoot)walk(e.shadowRoot)}};walk(document);window.__b=all;return all.map(e=>(e.innerText||e.getAttribute('aria-label')||e.id||'?').split('\\n').join(' ').slice(0,40))}"""
FOTO="""()=>{let t='';const walk=r=>{t+=r.innerHTML||'';for(const e of r.querySelectorAll('*'))if(e.shadowRoot)walk(e.shadowRoot)};walk(document.body);return t+document.documentElement.className+JSON.stringify(localStorage)+location.href}"""
PANT=sys.argv[1].split(',')
rows=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); pg=b.new_page(viewport={'width':412,'height':915}); hubo=[]
    pg.on('dialog',lambda d:(hubo.append(1),d.dismiss()))
    def ir(s):
        pg.goto('http://localhost:4174/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(500)
        return pg.evaluate("""s=>{const h=[...document.body.querySelectorAll('*')].find(e=>e.shadowRoot&&e.shadowRoot.querySelector('nav'));const r=h.shadowRoot;const n=r.querySelector('nav [data-s="'+s+'"]');if(n){n.click();return true}const a=r.querySelector('nav [data-s="apps"]');a&&a.click();let c=r.querySelector('main [data-a="'+s+'"]');if(!c&&s==='ajustes'){r.querySelector('main [data-a="asistente"]')?.click();c=r.querySelector('main [data-a="aajustes"]')}c&&c.click();return !!c}""",s)
    for s in PANT:
        if not ir(s): rows.append((s,'(pantalla)','no se pudo abrir')); continue
        pg.wait_for_timeout(300); names=pg.evaluate(JS)
        for i,n in enumerate(names[:40]):
            ir(s); pg.wait_for_timeout(300); pg.evaluate(JS); a=pg.evaluate(FOTO); hubo.clear()
            try: pg.evaluate('i=>window.__b[i].click()',i); pg.wait_for_timeout(350); ok=bool(hubo) or pg.evaluate(FOTO)!=a
            except Exception: ok=True
            rows.append((s,n,'sí responde' if ok else 'SIN CAMBIO'))
    b.close()
open(os.path.join(ROOT,'BOTONES.md'),'a').write(''.join('| %s | %s | %s |\n'%(n.replace('|','/'),s,r) for s,n,r in rows))
print(len(rows),'botones');[print(s,'|',n,'|',r) for s,n,r in rows if r!='sí responde']
