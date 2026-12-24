# Informe de cambios (20-dic-2026)

## Diseño
- `index.html`: se quitó `user-scalable=no` y `maximum-scale=1` (ahora se puede ampliar con zoom).
- `public/css/fixes.css` (nuevo, cargado al final): texto mínimo de 11 a 12 px en botones y etiquetas (antes 7 a 10 px); botón flotante de voz más pequeño y junto al dock; «MI DÍA» ya no se corta (4 líneas); respeto a `prefers-reduced-motion`.
- Botón «+ VENTA»: ahora dice «ELEGIR MONTO» (antes «+$320»). Panel de la ventana 1: «META MES» (para distinguirlo de la «META 1 MILLÓN» de la ventana 2).
## Servidor
- 503 de Gemini: pausa de la llave de 8 s (antes 5 min).
- Cabeceras `X-Frame-Options` y `Permissions-Policy`.
- Si se borra la carpeta de Drive, el servidor la vuelve a crear.
- POST a `/share-target` sin service worker redirige a la app (antes 404).
## Cliente
- `crm.js`: se escapan los montos en los botones de la hoja de venta.
- `live.js`: el aviso de las 6:00 se programa para 3 días seguidos (el primero con el resumen real, los otros con texto genérico).
## Android (sin compilar)
- `JarvisListenerService`: comprueba el permiso de micrófono antes de iniciar el servicio (evita cierre en Android 14+).
- `JarvisBootReceiver`: no arranca la escucha sin permiso.
- `JarvisReminderReceiver`: usa alarma exacta cuando Android lo permite.
- Nuevo `res/drawable/ic_stat_icon.xml` (el ícono de notificaciones no existía).
## Documentación
- README: GSAP y Lenis están en `public/js/vendor/`.
## Limpieza de dependencias (hecha, 20-dic-2026)
Se quitaron React, Tailwind, `@google/genai` y sus tipos, la carpeta `src/` (no se usaba: `index.html` no la carga) y los plugins de `vite.config.ts`. Lockfile regenerado; README sin texto de AI Studio.

## Calendario / Agenda (nuevo, 20-dic-2026)
- Pantalla de calendario tipo la captura: franja de días, horas con línea roja de «ahora», botón +, PRÓXIMOS y selector de mes.
- Jarvis agrega, consulta y cancela eventos por voz o texto (local, sin IA). Ejemplo: «agenda reunión con Pedro mañana a las 3 de la tarde».
- Avisos con la app abierta y notificaciones nativas en el APK; aparece en el Parte del día; entra en respaldo y sincronización.
- Archivos nuevos: `agenda-core.js`, `agenda.js`, `agenda.css`, `tests/unit/agenda.test.mjs`. Cambios pequeños en `core.js` (comando de voz, chip AGENDA, «cancela» ya no se confunde con «detente»), `live.js`, `brief.js`, `sync.js`, `index.html`.
- Pruebas: 32 unitarias y 46 e2e pasan. El APK/notificaciones nativas del calendario no se pudieron probar en un teléfono.

## Modo Programador (20-dic-2026)
- Botón «</> PROGRAMAR» (arriba a la derecha) o `#dev`: pantalla de texto para programar con Gemini. Sin límite de 3 frases, hasta 16.000 tokens de salida, temperatura 0,3, pensamiento alto.
- Herramientas de Gemini: ejecución de código + búsqueda de Google (botón EJECUTAR + BUSCAR). Si Gemini rechaza una opción, la quita y reintenta solo.
- REVISAR CÓDIGO: segunda pasada que critica y corrige la respuesta. ADJUNTAR: archivos de texto/código (máx. 120 KB c/u). Bloques con COPIAR y DESCARGAR. Historial local (30 mensajes).
- Usa las mismas llaves / servidor intermedio que el resto. Archivos nuevos: `public/js/dev.js`, `public/css/dev.css`; solo se tocó `index.html` (2 líneas). No se modificó ninguna ventana.
- Límite honesto: no compila ni prueba proyectos en el teléfono; la ejecución ocurre en el sandbox de Gemini (Python).

## Velocidad (20-dic-2026)
- Modo Programador: la respuesta aparece en vivo (streaming) en vez de esperar a que termine. Por defecto arranca en modo rápido (pensamiento bajo; ejecutar+buscar, pensar a fondo y revisar quedan APAGADOS y se activan con su botón).
- Voz de Jarvis (`core.js`): pensamiento bajo en la respuesta principal; si Gemini rechaza la opción, se quita y reintenta solo.

## Plan del día y Mundo (20-dic-2026)
- `public/js/plan.js` (nuevo; solo se añadió una línea en `index.html`). **Plan**: di «¿qué hago ahora?» o «plan del día» y Jarvis cruza agenda (evento en curso o próximo), avisos, cobros vencidos, clientes por escribir (solo 8:00–20:00), tareas y reto, y te dice qué sigue y qué va después. También aparece como bloque «AHORA» arriba del Parte del día.
- **Mundo**: «¿cómo está el clima?» (Open-Meteo, Matagalpa), «¿a cuánto está el dólar?» y «¿cuántos son 50 dólares en córdobas?» (open.er-api.com, referencia en línea, no el oficial del Banco Central), «busca en internet…» / «noticias» (Gemini con búsqueda de Google). Respuesta en caché 10 min. Si no hay internet, lo dice.
- Pruebas: `tests/unit/plan.test.mjs` (4). Las consultas a internet se probaron con respuestas simuladas.

## Acceso al teléfono (20-dic-2026)
- **Notificaciones / correo**: nuevo `JarvisNotificationService` (Android) + `JarvisPhonePlugin`. Jarvis responde «¿tengo correos nuevos?», «¿qué mensajes tengo?», «¿qué notificaciones tengo?». Solo correo, mensajería y calendario por defecto; ignora notificaciones privadas; guarda 48 h solo en el teléfono; se apaga o se borra desde el panel. Opción de avisar por voz lo nuevo.
- **Calendario de Google**: lee el calendario del teléfono (permiso `READ_CALENDAR`) y lo mezcla con la Agenda (30 días, sincronización automática, sin duplicar eventos tuyos). Entra al Parte del día y al «¿qué hago ahora?».
- **Escucha con pantalla apagada**: wake lock con límite, vigilante que reinicia un reconocedor colgado, reintento rápido si está ocupado, pantalla encendida 8 s al oír «Jarvis», más variantes de la palabra (como en la web) y contadores + **prueba guiada** en el panel.
- **Panel «ACCESO AL TELÉFONO»** (Ajustes): estado real de cada permiso, botones para activarlos (incluye la guía de «Permitir ajustes restringidos») y notificaciones recientes.
- Archivos nuevos: `tel-core.js`, `telefono.js`, `telefono.css`, `JarvisNotificationService.java`, `JarvisPhonePlugin.java`, `tests/unit/tel.test.mjs`, `tests/unit/telefono.test.mjs`. Tocados: `JarvisListenerService.java`, `apply-android.mjs`, `core.js` (1 línea), `index.html` (3 líneas), README.
- Pruebas: 48 unitarias y 10 de servidor pasan; `vite build` compila. El Java se compiló contra android.jar (API 34) con piezas de prueba; **no se ejecutó en un teléfono** y las pruebas e2e en Chromium no se corrieron esta vez.
- Límites: el correo se lee desde la notificación (remitente y asunto), no del buzón completo (eso pide inicio de sesión de Google verificado). Android 14+ no arranca el micrófono desde el encendido; Xiaomi/Huawei/Samsung pueden matar servicios aunque se quite el límite de batería.



## Confiabilidad diaria (20-dic-2026)
- **Servidor**: `server/keepalive.js` (anti-sueño por dirección pública), `/api/health` con `up`, timeouts de Node por encima del proxy, cierre ordenado, errores sueltos no tumban el proceso. Pruebas nuevas: 2 de servidor.
- **App** (`gateway.js`): si el servidor está dormido o el proxy responde 502/503/504 sin JSON → «Despertando el servidor…», sondeo hasta 90 s y un reintento; sin internet no espera; precalentado al abrir/volver; el estado se ve en SERVIDOR SEGURO. Pruebas nuevas: 5 (`tests/unit/gateway.test.mjs`).
- **Diagnóstico** (`salud.js`, `salud.css`, 1 línea de css y 1 de js en `index.html`): 14 comprobaciones con botón de arreglo, AVISO DE PRUEBA EN 1 MIN, COPIAR INFORME. Pruebas nuevas: 6 (`tests/unit/salud.test.mjs`). Arreglo de paso: el botón «</> PROGRAMAR» tapaba la ✕ de los paneles de Teléfono y Diagnóstico.
- **APK**: `.github/workflows/apk.yml` (pruebas → proyecto Android → Gradle → Releases), firma fija `android-signing/jarvis.keystore`, `VERSION_CODE` automático en `apply-android.mjs`. `docs/PRUEBA-A15.md`.
- Pruebas: 12 de servidor + 59 unitarias + 46 e2e pasan. **Sin probar**: Gradle/APK y el código nativo en un teléfono real.
- **APK, revisión 2**: el flujo ahora elige el `apksigner` más reciente (antes podía confundirse con varias versiones), verifica la firma contra `android-signing/FIRMA.sha256` y fija el tag del release al commit compilado; nuevo `npm run apk:check` (`scripts/check-android.mjs`) valida el proyecto Android generado antes de Gradle. Comprobado aquí: YAML y cada paso `run` con `bash -n`, manifiesto y recursos XML bien formados, sintaxis Java sin errores, la firma `jarvis.keystore` firma con `androiddebugkey`/`android`, y el checker falla con mensaje claro si falta algo. Sigue sin comprobarse: Gradle y el APK en un teléfono.

## Solo vida cotidiana (20-dic-2026)
- Se quitaron de la pantalla: Dinero Pro, Cotizador, Creador de tiendas, Contactos WhatsApp, Reporte del día, Aprendizaje de ventas, paneles DINERO/META/VENTAS, botones +VENTA/+DINERO, Ventana 2 (negocio) y Ventana 3 (contenido y equipo), y el aviso automático «Modo Jefe 6AM». `crm.js` y `cobros.js` ya no se cargan.
- Ventana 2 nueva «DÍA A DÍA» (`vida.js`, `vida.css`): compras, pendientes, notas, dividir cuenta con propina, descuento, dólares⇄córdobas, convertidor de unidades, temporizador/cronómetro, contraseñas, días entre fechas/edad, IMC, hábitos con racha, decide por mí y gastos del día.
- `legacy-stub.js`: el código viejo de hud.js que aún busca elementos quitados recibe uno invisible, para que no haya errores.
- Pendiente: textos de negocio dentro del Parte del día y del aviso de las 6:00 (live.js/brief.js) y las reglas del asistente («cómo ganar dinero»).

## Limpieza de negocio y horario (21-dic-2026)
- Quitado: dólares⇄córdobas y «Decide por mí». Nuevos en Ventana 2: MI HORARIO DE HOY (hora + actividad, solo hoy o todos los días, avisa con sonido y cartel a la hora, muestra lo que sigue), MIS 3 PRIORIDADES DE HOY y PARA MAÑANA.
- Sin ventas/cobros/metas en: Parte del día, aviso de las 6:00, recordatorios de 12 y 18 h, iniciativa de Jarvis (ya no avisa de cobros ni ventas), plan «qué hago ahora», saludos y contexto de Gemini. Reporte semanal de ventas ya no se carga.

## Deslizar sin trabarse (21-dic-2026)
- `perf.css` / `perf.js` (nuevos): sin desenfoque de fondo (backdrop-filter) en toda la app, se quitó la barra de escaneo animada que cubría la pantalla, las animaciones y el fondo de estrellas se pausan mientras el dedo se mueve, capas fijas aceleradas por GPU, paneles aislados (`contain`) y se quitó el desplazamiento suave del navegador.
- `hud.js`: el fondo de estrellas dibuja a resolución 1 (antes hasta 2) y se detiene al deslizar o con la app en segundo plano.

- Prueba nueva `tests/e2e/smoke-vida.py` (20 comprobaciones de la app actual; necesita `npm run build` y `npx vite preview --port 4173`). La `suite.py` antigua prueba cobros/ventas ya quitados y se detiene: queda obsoleta.

## Revisión total (21-dic-2026)
- Corregido: los diálogos de SEGURIDAD, BLOQUEO CON PIN y SERVIDOR perdieron su estilo al quitar `crm.js` (sus estilos vivían ahí): ahora están en `css/dialogos.css`.
- Corregido: botón de enlace de Drive fallaba sin servidor conectado (`gateway.js`); copiar contraseña daba error sin permiso del portapapeles (`vida.js`); los enlaces `#v3` quedaban en blanco (ahora abren Cuerpo).
- Pruebas: suite completa de navegador 36/36 (se quitaron las secciones de cobros/iniciativa y la sincronización ahora prueba la agenda), humo 20/20, unitarias 59/59, servidor 12/12, tsc sin errores.

## Rediseño profesional + arreglo de trabado (21-dic-2026)
- Modo Programador eliminado por completo (botón «</> PROGRAMAR», `dev.js`, `dev.css`, `#dev`).
- Nuevo `public/css/pro.css` (se carga al final): tarjetas sólidas, una sola escala de letras, barra inferior sólida, contenido que ya no queda debajo de la barra, encabezado sin solapes.
- Trabado al subir/bajar: `html` y `body` eran dos contenedores de scroll a la vez (ahora solo `html`); se quitó el fondo fijo con degradados, la capa con máscara, el barrido animado, `scroll-behavior: smooth`, Lenis y los brillos de texto/filtros. El shader de la Ventana 4 baja a 25 % de resolución, ~30 fps y se pausa mientras se desliza.
- Micrófono flotante: se desactivaba 0,9 s después de cada deslizada y medía 38 px. Ahora mide 56 px, siempre recibe el toque y queda sobre la barra.
- No se borró ninguna función; las 59 pruebas unitarias pasan.

## Micrófono que no pedía permiso (21-dic)
**Causa:** dentro del APK el WebView de Android no tiene `SpeechRecognition`, así que el núcleo creía que no había voz, nunca llegaba a pedir el permiso y no mostraba error. La escucha nativa (`JarvisListener`) existía, pero la pantalla de voz no la usaba.
**Arreglo:**
- `core.js`: en el APK usa el plugin nativo para el micrófono; pide el permiso real de Android al despertar y al tocar el orbe, y muestra el error en pantalla si falla.
- Si Android ya no deja mostrar el diálogo (denegado dos veces), abre Ajustes → Jarvis → Permisos.
- `JarvisListenerPlugin.java`: nuevos `requestMic` y `openAppSettings`.
- Se ignora lo que el micrófono oye mientras Jarvis habla (y 1,5 s después).
- Manifiesto: se añade `MODIFY_AUDIO_SETTINGS` (lo pide Capacitor para el audio del WebView) y `apk:check` lo verifica.
- Diagnóstico: ahora indica «NATIVO (Android)» y sugiere el arreglo si falta el permiso.
**Pendiente de comprobar en el A15:** instalar el APK nuevo y confirmar que sale el diálogo de micrófono. Si ya lo habías denegado antes: Ajustes → Aplicaciones → Jarvis → Permisos → Micrófono.
