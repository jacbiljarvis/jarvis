from playwright.sync_api import sync_playwright
R=[]
def ck(n,ok): R.append(bool(ok)); print(('BIEN ' if ok else 'FALLA ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); g=b.new_page(viewport={'width':390,'height':844}); err=[]
    g.add_init_script("localStorage.setItem('jarvis_sin_llaves','1')"); g.on('pageerror',lambda e:err.append(str(e)))
    g.goto('http://localhost:4173/'); g.wait_for_timeout(2500); H='#arc-host '
    main=lambda:g.locator(H+'main').inner_text(); btn=lambda s:g.locator(H+s).first.click()
    btn('nav button[data-s=apps]'); btn('[data-a=reto]'); ck('vacío','Sin datos aún, Señor' in main())
    btn('[data-a=rempezar]'); ck('empieza','Racha: 0 días' in main())
    btn('[data-a=rhoy]'); ck('marca hoy','Racha: 1 día' in main())
    for k in ['dia','semana','mes']: btn('[data-rper=%s]'%k); ck(k,'10 minutos cumplidos' in main())
    g.screenshot(path='/tmp/reto.png')
    btn('[data-rv=historial]'); ck('historial','HISTORIAL' in main()); btn('[data-a=reto]')
    btn('nav button[data-s=perfil]'); ck('perfil','Racha 1' in main())
    g.reload(); g.wait_for_timeout(2000); btn('nav button[data-s=perfil]'); ck('persiste','Racha 1' in main())
    btn('[data-a=reto]'); btn('[data-rdel]'); ck('confirma','¿Seguro?' in main()); btn('[data-rdel]'); ck('borra','Racha: 0 días' in main())
    btn('nav button[data-s=apps]'); btn('[data-a=aprender]'); g.wait_for_timeout(1200); g.screenshot(path='/tmp/aprender.png')
    ck('sin errores',not err); print(err)
print(sum(R),'bien',len(R)-sum(R),'fallas')
