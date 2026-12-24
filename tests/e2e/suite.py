#!/usr/bin/env python3
"""Pruebas de punta a punta de Jarvis en un navegador real (Chromium, pantalla de celular).
Uso:  pip install playwright && playwright install chromium && npm run build && npm run test:e2e
Arranca su propio servidor de vista previa. Sale con código 1 si algo falla."""
import asyncio, base64, json, socket, subprocess, sys, time, os
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); URL = 'http://localhost:4173/'
results = []
def check(name, ok, detail=''):
    results.append((name, bool(ok))); print(('  PASS ' if ok else '  FAIL ') + name + ('' if ok else f'  -> {detail}'))

def start_server():
    if not os.path.isdir(os.path.join(ROOT, 'dist')): sys.exit('Falta dist/: ejecute npm run build antes.')
    p = subprocess.Popen((['npx', 'vite', 'preview', '--port', '4173', '--strictPort'] if os.path.isdir(os.path.join(ROOT, 'node_modules')) else [sys.executable, '-m', 'http.server', '4173', '-d', 'dist']), cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(60):
        try: socket.create_connection(('localhost', 4173), 0.5).close(); return p
        except OSError: time.sleep(0.5)
    p.kill(); sys.exit('El servidor de prueba no arrancó.')

NATIVE = """window.__sched=null;window.Capacitor={isNativePlatform:()=>true,registerPlugin:()=>({start:async()=>{},stop:async()=>{},setAppVisible:async()=>{},getPending:async()=>({has:false}),addListener:()=>{},status:async()=>({running:true,mic:true,recognizer:true,battery:false,autostart:true}),restart:async()=>{},requestBatteryExemption:async()=>{},scheduleReminders:async(o)=>{window.__sched=o.items;return {count:o.items.length}}})};"""
GW = """localStorage.setItem('jarvis_gw_v1',JSON.stringify({url:'https://mock.test',token:'abcdefghijklmnopqrstuvwxyz'}));localStorage.setItem('jarvis_gemini_keys_v1',JSON.stringify(['servidor','','']));"""
store = {'snap': None}
async def mock_gw(r):
    u, m = r.request.url, r.request.method
    if u.endswith('/api/backup') and m == 'PUT': store['snap'] = {'jarvis': 1, 'at': 'x', 'data': json.loads(r.request.post_data)['data']}; return await r.fulfill(status=200, content_type='application/json', body='{"ok":true}')
    if u.endswith('/api/backup/latest'): return await r.fulfill(status=404 if not store['snap'] else 200, content_type='application/json', body=json.dumps(store['snap'] or {'error': 'no hay'}))
    await r.fulfill(status=200, content_type='application/json', body='{"ok":true,"gemini":true,"drive":true}')

async def main():
    srv = start_server()
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
            errs = []
            async def page(init=None, route=None, perms=True):
                ctx = await b.new_context(viewport={'width': 390, 'height': 844}, permissions=['microphone'] if perms else [])
                if init: await ctx.add_init_script(init)
                if route: await ctx.route('https://mock.test/**', route)
                pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:160])); await pg.goto(URL); await pg.wait_for_timeout(1700); return pg
            async def hud(pg): await pg.evaluate("document.querySelector('#jv-c-hud').click()"); await pg.wait_for_timeout(1200)

            print('\n[HUD]')
            pg = await page(); await hud(pg)
            check('app carga sin errores de JS', not errs, errs)
            check('fondo negro', await pg.evaluate("getComputedStyle(document.body).backgroundColor") == 'rgb(0, 0, 0)')
            check('fuente Inter dentro de la app', await pg.evaluate("document.fonts.check('300 16px ArcInter')"))
            ok = True
            for v in (2, 4, 1):
                await pg.evaluate(f"document.querySelector('[data-vent-tab=\"{v}\"]').click()"); await pg.wait_for_timeout(450)
                ok &= await pg.evaluate(f"document.getElementById('vent-{v}').classList.contains('active')")
            check('el dock cambia las 4 ventanas', ok)
            for w in (360, 390, 430):
                await pg.set_viewport_size({'width': w, 'height': 844}); await pg.wait_for_timeout(300)
                n = await pg.evaluate("[...document.querySelectorAll('.vent-pane.active button,.vent-pane.active .hud-panel')].filter(e=>e.getBoundingClientRect().right>innerWidth+.5).length")
                check(f'sin desborde horizontal a {w}px', n == 0, n)
            await pg.set_viewport_size({'width': 390, 'height': 844})
            c = await page(); check('pantalla nueva activa por defecto', await c.evaluate("document.documentElement.classList.contains('arc-on')")); await c.close()
            q = await page(); await q.goto(URL + '?v=2#v2'); await q.wait_for_timeout(3000)
            check('el enlace #v2 abre la ventana 2', await q.evaluate("document.getElementById('vent-2').classList.contains('active')"))

            print('\n[Llaves de Gemini]')
            kp = await page("localStorage.setItem('jarvis_sin_llaves','1')"); await hud(kp)
            await kp.evaluate("window.JARVIS_ARC.asistente()"); kk = kp.locator('#arc-host .kk')
            check('hay 5 casillas de llaves', await kk.count() == 5)
            for i in range(1, 6): await kk.nth(i-1).fill(f'KEY{i}-' + 'x' * 30)
            await kp.locator('#arc-host [data-a=aguardar]').click(); await kp.wait_for_timeout(800)
            saved = await kp.evaluate("JSON.parse(localStorage.getItem('jarvis_gemini_keys_v1')||'[]')")
            check('se guardan las 5 llaves en orden', len(saved) == 5 and all(saved[i].startswith(f'KEY{i+1}-') for i in range(5)), saved)
            used = []
            async def tts5(r):
                import re as _re; k = _re.search(r'key=([^&]+)', r.request.url).group(1); used.append(k[:4])
                if k.startswith('KEY5'): return await r.fulfill(status=200, content_type='application/json', body=json.dumps({'candidates': [{'content': {'parts': [{'inlineData': {'mimeType': 'audio/pcm', 'data': base64.b64encode(bytes(9600)).decode()}}]}}]}))
                await r.fulfill(status=429, body='{}')
            c5 = await b.new_context(viewport={'width': 390, 'height': 844}); await c5.add_init_script("localStorage.setItem('jarvis_gemini_keys_v1',JSON.stringify(['KEY1-x','KEY2-x','KEY3-x','KEY4-x','KEY5-x']))"); await c5.route('https://generativelanguage.googleapis.com/**', tts5)
            p5 = await c5.new_page(); await p5.goto(URL); await p5.wait_for_timeout(1500); await p5.mouse.click(200, 400); await p5.evaluate("window.JARVIS_CORE.say('Probando las cinco llaves.')"); await p5.wait_for_timeout(2500)
            check('si fallan las 4 primeras, usa la quinta', used[:5] == ['KEY1', 'KEY2', 'KEY3', 'KEY4', 'KEY5'], used); await c5.close(); await kp.close()
            print('\n[Micrófono y voz]')
            pg = await page(NATIVE); await hud(pg)
            await pg.evaluate("document.querySelector('.jv-rd.br').click()"); await pg.wait_for_timeout(700)
            await pg.evaluate("document.querySelector('#jv-diag [data-a=fix]').click()"); await pg.wait_for_timeout(2300); t = await pg.inner_text('#jv-diag')
            check('diagnóstico: AUTOARREGLAR y estado nativo', 'AUTOARREGLAR' in t and 'Escucha nativa' in t and 'Reinicios del vigilante' in t)
            items = await pg.evaluate("window.JARVIS_AGENDA.add({title:'Cita',start:Date.now()+864e5,remind:30}), (window.JARVIS_INIT.planNative()||[]).length")
            check('avisos nativos programados llegan al plugin', items >= 1 and await pg.evaluate("(window.__sched||[]).length") == items, items)
            await pg.close()
            calls = []
            bodies = []
            async def tts(r):
                m = r.request.url.split('/models/')[1].split(':')[0]; calls.append(m); bodies.append(r.request.post_data or '')
                if 'gemini-3.8-flash-lite' in m: return await r.fulfill(status=404, body='{}')
                if 'gemini-3.8-flash-tts' in m: return await r.fulfill(status=429, body='{}')
                await r.fulfill(status=200, content_type='application/json', body=json.dumps({'candidates': [{'content': {'parts': [{'inlineData': {'mimeType': 'audio/pcm', 'data': base64.b64encode(bytes(9600)).decode()}}]}}]}))
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}); await ctx.add_init_script("localStorage.setItem('jarvis_gemini_keys_v1',JSON.stringify(['KEYTEST']))"); await ctx.route('https://generativelanguage.googleapis.com/**', tts)
            pg = await ctx.new_page(); await pg.goto(URL); await pg.wait_for_timeout(1500); await pg.mouse.click(200, 400)
            await pg.evaluate("window.JARVIS_CORE.say('Prueba de voz uno.')"); await pg.wait_for_timeout(2500); n1 = len(calls); await pg.evaluate("window.JARVIS_CORE.say('Prueba de voz uno.')"); await pg.wait_for_timeout(1200)
            check('voz: sin modelo (404) o sin cuota (429) pasa al siguiente', calls[:3] == ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview'], calls); check('voz: recuerda el modelo que funciona', await pg.evaluate("localStorage.getItem('jarvis_tts_model')") == 'gemini-3.1-flash-tts-preview')
            check('voz: a 3.8 no se le manda la instrucción dentro del texto', 'Di en español' not in bodies[0] and 'speech_metadata' in bodies[0] and 'Di en español' in bodies[2], bodies[0][:120])
            check('voz: frase repetida sale de la caché', len(calls) == n1, calls); await ctx.close()

            print('\n[Sincronización entre teléfonos]')
            A = await page(GW, mock_gw); B = await page(GW, mock_gw)
            L = "()=>JSON.parse(localStorage.getItem('jarvis_agenda_v1')||'[]').map(e=>e.title)"
            await A.evaluate("()=>{const t=Date.now()+864e5;window.JARVIS_AGENDA.add({title:'Borrar-me',start:t});window.JARVIS_AGENDA.add({title:'Quedar',start:t+3600000})}")
            await A.evaluate('window.JARVIS_SYNC.sync()'); r = await B.evaluate('window.JARVIS_SYNC.sync()')
            check('B recibe la agenda de A', r['agenda'] == 2, r); await B.reload(); await B.wait_for_timeout(1700)
            await B.evaluate("()=>{const e=window.JARVIS_AGENDA.all().find(x=>x.title==='Borrar-me'); window.JARVIS_AGENDA.remove(e.id)}")
            await B.evaluate('window.JARVIS_SYNC.sync()'); r = await A.evaluate('window.JARVIS_SYNC.sync()'); la = await A.evaluate(L)
            check('un borrado en B se propaga a A', r['quitados'] == 1 and la == ['Quedar'], (r, la)); r = await B.evaluate('window.JARVIS_SYNC.sync()')
            check('lo borrado no se resucita', r['quitados'] == 0 and not r['changed'], r)
            await A.evaluate("()=>{window.JARVIS_AGENDA.add({title:'Nuevo-A',start:Date.now()+9e7})}"); await A.evaluate('window.JARVIS_SYNC.sync()')
            await B.evaluate("localStorage.setItem('jv_sync_at','0')"); r = await B.evaluate('window.JARVIS_SYNC.auto()')
            check('sincronización automática trae datos y avisa', r and r['agenda'] == 1 and await B.evaluate("!!document.getElementById('sy-pill')"), r)
            check('automática respeta los 20 minutos', await B.evaluate('window.JARVIS_SYNC.auto()') is None)
            await A.close(); await B.close()

            print('\n[Bloqueo con PIN]')
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}); await ctx.add_init_script("localStorage.setItem('jarvis_sin_llaves','1')"); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
            cdp = await ctx.new_cdp_session(pg); await cdp.send('WebAuthn.enable')
            await cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'isUserVerified': True, 'automaticPresenceSimulation': True}})
            await pg.goto(URL); await pg.wait_for_timeout(1500)
            await pg.evaluate("JARVIS_COFRE.crear('482915')")
            rec = await pg.evaluate("localStorage.getItem('jarvis_cofre_v1')"); check('PIN guardado sin texto plano', rec and '482915' not in rec)
            await pg.evaluate("JARVIS_COFRE.cerrar()"); await pg.reload(); await pg.wait_for_timeout(1500)
            check('al abrir la app NO pide PIN', await pg.evaluate("!document.getElementById('lk-screen') && !window.JARVIS_LOCKED"))
            check('el resto de la app no queda inerte', await pg.evaluate("![...document.body.children].some(e=>e.hasAttribute('inert'))"))
            check('el cofre arranca cerrado', await pg.evaluate("!JARVIS_COFRE.abierto()"))
            async def abre(pin): return await pg.evaluate("async p=>{try{await JARVIS_COFRE.abrir(p);return 'ok'}catch(e){return e.message}}", pin)
            check('PIN incorrecto se rechaza', 'incorrecto' in await abre('111111'))
            await abre('111111'); await abre('111111')
            check('3 fallos: espera obligatoria', 'Espere' in await abre('482915'))
            await pg.evaluate("localStorage.removeItem('jv_lock_fail')")
            check('PIN correcto abre el cofre', await abre('482915') == 'ok')
            check('cofre abierto se puede cerrar', await pg.evaluate("(JARVIS_COFRE.cerrar(), !JARVIS_COFRE.abierto())"))
            check('cofre cerrado no deja anotar ni leer', await pg.evaluate("!JARVIS_COFRE.anotar('x') && JARVIS_COFRE.diario().length===0"))
            check('respaldo con PIN malo no se crea', await pg.evaluate("JARVIS_COFRE.empacar('000000').then(()=>false,()=>true)"))
            await pg.evaluate("localStorage.removeItem('jv_lock_fail')")
            check('cambiar con PIN actual malo no funciona', await pg.evaluate("JARVIS_COFRE.cambiar('999999','135790').then(()=>false,()=>true)"))
            await pg.evaluate("localStorage.removeItem('jv_lock_fail')")
            check('cambiar con el PIN correcto', await pg.evaluate("JARVIS_COFRE.cambiar('482915','135790').then(()=>true)"))
            await ctx.close(); check('ninguna prueba produjo errores de JS', not errs, errs); await b.close()
    finally:
        srv.terminate()
    bad = [n for n, ok in results if not ok]
    print(f'\n{len(results) - len(bad)}/{len(results)} pruebas pasaron.' + (' FALLARON: ' + '; '.join(bad) if bad else ''))
    sys.exit(1 if bad else 0)
asyncio.run(main())
