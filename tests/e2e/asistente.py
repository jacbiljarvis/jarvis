import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); g=b.new_page(viewport={'width':390,'height':844}); err=[]; g.on('pageerror',lambda e:err.append(str(e)))
    g.add_init_script("localStorage.setItem('jarvis_sin_llaves','1')"); g.goto('http://localhost:4173/'); g.wait_for_timeout(2000)
    g.evaluate("window.JARVIS_ARC.asistente()"); H='#arc-host '
    g.locator(H+'.kk').first.fill('CLAVE-DE-PRUEBA-'+'x'*24); g.locator(H+'[data-a=aguardar]').click(); g.wait_for_timeout(500)
    ok1='Llaves guardadas' in g.locator(H+'main').inner_text()
    g.locator(H+'#atxt').fill('qué hora es'); g.locator(H+'[data-a=aenviar]').click(); g.wait_for_timeout(3000)
    t=g.locator(H+'main').inner_text(); g.screenshot(path='/tmp/as.png')
    ok2='qué hora es' in t and 'JARVIS\n' in t.upper()
    g.locator(H+'[data-a=aajustes]').click(); g.locator(H+'[data-aj=name]').fill('Jacbil'); g.locator(H+'[data-aj=name]').press('Tab'); g.wait_for_timeout(500); g.screenshot(path='/tmp/aj.png')
    ok3=g.evaluate("window.JARVIS_CORE.config().name")=='Jacbil'
    print('ajustes',ok3); assert ok3
    print('llaves',ok1,'chat',ok2,'errores',err); b.close(); assert ok1 and ok2 and not err
