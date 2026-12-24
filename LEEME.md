# ⚠️ ANTES DE VENDER

# GUARDE 2 COPIAS PRIVADAS DE KEYSTORE_BASE64
# ANOTE CADA VENTA APARTE (nombre, WhatsApp, código, plan, monto, vencimiento)
# REVISE LA CUOTA DE GEMINI CADA SEMANA

## Publicar la Parte 15
1. Suba todo el código a GitHub.
2. Actions > "Subir servidor PRO".
3. Actions > "Build APK".
4. Panel: guarde su WhatsApp.

## Cambiar el modelo de Gemini
Panel > "Modelo de Gemini" (o /admin > "Cambiar modelo"). Se prueba antes de guardar. No hace falta otro APK.
Si un modelo nuevo pide un formato distinto, ahí sí habría que actualizar la app.

## Permisos
El cliente solo ve micrófono y notificaciones. Quedan otros internos que Android no pregunta (internet, huella, alarmas exactas, servicio de micrófono).
Ya no funcionan: cámara, contactos, calendario, leer notificaciones, archivos del teléfono, bloquear pantalla y foto de intrusos.
Instale la app limpia (desinstale la anterior) para que no queden permisos viejos.

---

# HOJA DEL CLIENTE

## Cómo instalar
Abra el archivo APK que le mandaron. Si el teléfono pregunta, permita instalar desde esa app. En Samsung puede que deba apagar un momento "Bloqueador automático"; vuelva a encenderlo después.

## Cómo hablar
Toque el centro, espere "Hable" y diga su pregunta. Permita el micrófono y las notificaciones (para recordatorios).

## GRATIS
12 horas de prueba. Hablar y HORA. 50 mensajes en total.

## BÁSICO $7
15 días. Hablar, HORA y chistes. 80 mensajes por día.

## COMPLETO $18
30 días. Hablar, ARMADURA, HORA, chistes y recordatorios. 150 mensajes por día.

## MENSUAL $33
30 días. Todo incluido. 300 mensajes por día.

## Cómo pagar
Para pagar, escribí al WhatsApp del Jefe. Él le da su código.

## Devoluciones
Pruebe gratis antes de pagar. Si pagó y la app no funciona en su teléfono y no lo podemos arreglar, avise en los primeros 3 días y le devolvemos su dinero.

## Internet
Necesita internet la primera vez y para preguntas nuevas. La hora y las frases guardadas funcionan sin internet hasta que venza su plan.

## Privacidad
Quien le vende recibe su nombre, su WhatsApp, su plan y cuántos mensajes usa. Sus preguntas van a Google Gemini, que puede usarlas para mejorar sus servicios y pueden ser revisadas por personas. La voz la reconoce su teléfono (puede usar internet). No diga claves ni datos delicados. Solo para mayores de 18 años.

---

# J.A.R.V.I.S. v10 · Parte 13 FINAL

## Planes (en dólares)
| Plan | Dura | Mensajes | Pantalla |
|---|---|---|---|
| Gratis | 12 horas | 50 en total | Reactor + HORA |
| Básico $7 | 15 días | 80 por día | Reactor + HORA |
| Completo $18 | 30 días | 150 por día | Reactor + ARMADURA y HORA |
| Mensual $33 | 30 días | 300 mensajes por día | Lo del Completo (Perfil solo si el Jefe lo activa) |

Solo cuentan las respuestas de Gemini. Las frases offline no gastan.

## Córdobas
- Gastos, cobros, deudas, metas e ingreso se guardan en la moneda en que se dicen. No se convierten.
- Sin moneda dicha, se toma como dólares.
- Córdobas y dólares se muestran por separado.
- Los cobros viejos del servidor y el ingreso viejo sí se convirtieron una vez (cambio anterior a dólares).
- Frases: «Juan me debe 100 córdobas», «cobré 500 córdobas de Ana», «debo 50 córdobas a Luis», «mi meta es juntar 5000 córdobas», «mi ingreso mensual es 12000 córdobas».

## Voz
J.A.R.V.I.S. habla con la voz del teléfono. No trae grabaciones ni voz propia. Para usarla sin internet, el teléfono debe tener descargada la voz en español (Ajustes > Texto a voz).

## Instalar (en este orden)
Secretos en GitHub (Settings > Secrets and variables > Actions):
CLOUDFLARE_API_TOKEN, ADMIN_TOKEN (su clave de Jefe, 12 caracteres o más), GEMINI_KEYS, KEYSTORE_BASE64 (la misma firma de siempre).

1. **Subir a GitHub.** Descomprima y suba TODO, incluida la carpeta oculta `.github`, a la rama `main`.
2. **Actions > «Subir servidor PRO» > Run workflow.** Copie la dirección que sale (https://jarvis-pro.SUCUENTA.workers.dev) y guárdela como secreto PRO_SERVER.
3. **Actions > «Build APK» > Run workflow.** Al terminar, baje `jarvis-apk` e instale encima.

Al subir a `main`, «Build APK» arranca solo. Si PRO_SERVER no existía todavía, ese APK no sirve: córralo de nuevo después del paso 2.

## Crear códigos para probar
Abra SUDIRECCION/admin, ponga su clave de Jefe y cree un código por cada plan pagado.

## Pruebas en teléfono real
**Micrófono**
- [ ] Un toque al centro pide permiso y escucha.
- [ ] No hay botón HABLAR.
- [ ] Negar el permiso no cierra la app.

**Voz**
- [ ] Contesta en voz alta «qué hora es».
- [ ] En modo avión, sigue hablando y contesta una frase guardada.
- [ ] Con internet, contesta una pregunta nueva (Gemini).

**Huella del panel**
- [ ] Primera vez: diga «protocolo jefe», ponga la clave de Jefe, la huella y cree el PIN.
- [ ] 5 toques seguidos al reactor abren el panel: PIN + huella.
- [ ] En un teléfono de cliente, 5 toques no abren nada.

**Los 4 planes** (un teléfono usa un código a la vez; para pasarlo a otro teléfono use «Liberar teléfono»)
- [ ] Gratis: sale HORA; un chiste y un recordatorio se niegan.
- [ ] Gratis: desinstale, reinstale con otro WhatsApp: la prueba no se repite.
- [ ] Básico: sale HORA; chiste sí, recordatorio no.
- [ ] Completo: salen ARMADURA y HORA; recordatorio sí; sin barra.
- [ ] Mensual: aparece la barra; en Perfil cambia nombre y foto.
- [ ] Cerrar y abrir: no vuelve la página de precios.

**Córdobas**
- [ ] «Gasté 365 córdobas en comida» responde 365 córdobas.
- [ ] «Juan me debe 100 córdobas» y «cuánto me deben» responden en córdobas.

## Ya probado y sin probar
Probado: 96 pruebas automáticas (todas pasan) y navegador con servidor y voz de Android simulados.
Sin probar: compilación del APK, teléfono real, micrófono, voz, huella y servidor publicado.
Si su repositorio ya tiene tests/unit/voz.test.mjs, bórrelo: este ZIP ya no lo trae.
