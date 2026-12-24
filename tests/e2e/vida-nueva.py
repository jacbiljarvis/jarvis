from playwright.sync_api import sync_playwright
R=[]
def ck(n,ok): R.append(bool(ok)); print(('BIEN ' if ok else 'FALLA ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); g=b.new_page(viewport={'width':390,'height':844}); err=[]
    g.add_init_script("localStorage.setItem('jarvis_sin_llaves','1')")
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto('http://localhost:4173/'); g.wait_for_timeout(2500)
    H='#arc-host '
    main=lambda:g.locator(H+'main').inner_text()
    btn=lambda s:g.locator(H+s).first.click()
    btn('nav button[data-s=perfil]'); btn('[data-a=vida]')
    ck('vida vacía','Sin datos aún, Señor' in main())
    btn('[data-a=vnuevo]'); btn('[data-a=vguardar]'); ck('rechaza vacío','Escriba un nombre' in main())
    g.locator(H+'#vnom').fill('Pagar luz'); btn('[data-a=vguardar]'); ck('guarda tarea','Pagar luz' in main())
    btn('[data-a=vnuevo]'); btn('[data-tipo=habito]'); g.locator(H+'#vnom').fill('Leer'); btn('[data-a=vguardar]'); ck('guarda hábito','Leer' in main())
    btn('[data-vok=p0]'); btn('[data-vok=h0]'); ck('cuenta 2 cumplidos',g.locator(H+'[data-per=dia] b').inner_text()=='2')
    for k in ['semana','mes','dia']:
        btn('[data-per=%s]'%k); ck('periodo '+k,'Pagar luz' in main())
    g.screenshot(path='/tmp/vida.png')
    btn('[data-vv=historial]'); ck('historial','Cumplido' in main() and 'Hecha' in main()); btn('[data-vv=resumen]')
    btn('[data-vdel=p0]'); ck('pide confirmar','¿Seguro?' in main() and 'Pagar luz' in main())
    btn('[data-vdel=p0]'); ck('borra','Pagar luz' not in main())
    btn('nav button[data-s=perfil]'); ck('perfil real','1 de 1 hábitos hoy' in main())
    g.reload(); g.wait_for_timeout(2000); btn('nav button[data-s=perfil]'); ck('persiste','1 de 1 hábitos hoy' in main())
    btn('[data-a=vida]'); btn('[data-a=masvida]'); g.wait_for_timeout(500); ck('herramientas abre',g.locator('#ex-vida .ex-ficha:visible').count()>=4)
    g.screenshot(path='/tmp/herr.png'); g.locator('#ex-vida .ex-ficha').first.click(); ck('tarjeta se despliega',g.locator('#ex-vida .ex-tool.ex-on:visible').count()==1)
    g.locator('#ex-vida .ex-volver').click(); g.locator('#ex-vida .ex-volver').click(); g.wait_for_timeout(500); ck('volver regresa',g.locator(H+'main').is_visible())
    for d in ['reto','aprender']:
        btn('nav button[data-s=apps]'); btn('[data-a=%s]'%d); g.wait_for_timeout(800); g.screenshot(path='/tmp/%s.png'%d)
        g.go_back(); g.wait_for_timeout(600)
    ck('atrás cierra Academia', g.locator('#larga').count()==0 and 'APRENDER' not in main())
    btn('nav button[data-s=apps]'); btn('[data-a=aprender]'); g.wait_for_timeout(500); ck('Academia abre otra vez', 'APRENDER' in main()); g.go_back(); g.wait_for_timeout(600)
    btn('nav button[data-s=perfil]'); btn('[data-a=vida]'); btn('[data-a=masvida]'); g.wait_for_timeout(500); g.screenshot(path='/tmp/herr.png')
    g.locator('#ex-vida .ex-volver').click(); g.wait_for_timeout(500)
    ck('sin errores',not err); print(err[:3]); print(sum(R),'de',len(R)); b.close()
