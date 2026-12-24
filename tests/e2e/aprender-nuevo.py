from playwright.sync_api import sync_playwright
R=[]
def ck(n,ok): R.append(bool(ok)); print(('BIEN ' if ok else 'FALLA ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); g=b.new_page(viewport={'width':390,'height':844}); err=[]
    g.add_init_script("localStorage.setItem('jarvis_sin_llaves','1')"); g.on('pageerror',lambda e:err.append(str(e)))
    g.goto('http://localhost:4173/'); g.wait_for_timeout(2500); H='#arc-host '
    main=lambda:g.locator(H+'main').inner_text(); btn=lambda s:g.locator(H+s).first.click()
    btn('nav button[data-s=perfil]'); ck('perfil vacío',g.locator(H+'[data-a=lempezar]').count()==1)
    btn('nav button[data-s=apps]'); btn('[data-a=aprender]'); ck('vacío','Sin datos aún, Señor' in main())
    ck('barra visible',g.locator(H+'nav').is_visible()); ck('sin pantalla vieja',g.locator('#larga').count()==0)
    g.screenshot(path='/tmp/a1.png'); btn('[data-lec]'); ck('abre lección','TEORÍA' in main().upper()); ck('barra en lección',g.locator(H+'nav').is_visible())
    g.locator(H+'#lnota').fill('mi respuesta')
    for n in range(g.locator(H+'[data-q][data-k="0"]').count()): g.locator(H+'[data-q="%d"][data-k="0"]'%n).click()
    ck('completa','Lección hecha' in main()); g.screenshot(path='/tmp/a2.png')
    btn('[data-lv=resumen]'); ck('racha','1 día' in main()); btn('[data-lv=historial]'); ck('historial','HISTORIAL' in main())
    btn('nav button[data-s=perfil]'); ck('perfil real','Aprender: 1 de' in main())
    g.reload(); g.wait_for_timeout(2000); btn('nav button[data-s=perfil]'); ck('persiste','Aprender: 1 de' in main())
    ck('letra 12+',g.evaluate("[...document.getElementById('arc-host').shadowRoot.querySelectorAll('button,p,small,b')].every(e=>parseFloat(getComputedStyle(e).fontSize)>=12)"))
    ck('sin errores',not err); print(err)
print(sum(R),'bien',len(R)-sum(R),'fallas')
