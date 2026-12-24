# Manual de mi J.A.R.V.I.S. (v10)
Señor es de Matagalpa. Todo en Señor. Todo gratis $0.

## Qué archivo hace qué
- index.html: la pantalla. public/js/core.js y hud.js: la app y Ajustes.
- cofre.js: Bóveda, Diario, cifrado, respaldo y Diagnóstico.
- v10.js: resumen, aviso de Gemini, archivo del diario.
- v9.js: rutinas y modos. lock.js: acceso al PIN. llaves.js: llaves de Gemini.
- salud.js, vida.js, academia.js, largas*.js: Salud, Vida y lecciones.
- android-native/: partes del APK.

## Cómo se prueba (en computadora)
    npm install
    node --test tests/unit/*.test.mjs
    npm run build
    python3 tests/e2e/v10.py   (y huecos.py, suite.py, smoke-vida.py, v9.py)

## Instalar en el A15
APK: npm run build, npx cap add android (solo la 1.ª vez), npx cap sync android, node scripts/apply-android.mjs, y compilar en Android Studio.
Sin APK: publique la carpeta dist en un hosting gratis con https, ábrala en Chrome y toque "Agregar a pantalla de inicio".
ANTES de actualizar, haga respaldo. No desinstale la app anterior.

## PIN de 6 a 8 números (solo Bóveda, Diario y Configuración)
Señor: Dinero, Vida, Reto, Salud, Aprender y Asistente abren sin PIN.
Bóveda, Diario y Configuración están en APPS (Herramientas).
Bóveda y Diario piden el PIN para entrar. En Configuración el menú abre sin PIN; se pide para respaldar, restaurar y cambiar el PIN.
El PIN nuevo es de 6 a 8 números (mejor 8). Nunca 5.
La app no guarda su PIN: la primera vez que la abra le pedirá el PIN actual para revisarlo. Si es corto, sale «Señor, su PIN de 4 ya no es seguro» y debe cambiarlo antes de entrar a Bóveda, Diario o respaldar.
3 fallos = 1 minuto de espera (luego 2, 4… hasta 15). Al salir de la pantalla o de la app, se cierra.
Para anotar en el Diario hay que entrar con el PIN. La huella se quitó: no servía para descifrar.
SI OLVIDA EL PIN, lo cifrado NO se recupera.

## Respaldo cifrado
APPS > Configuración > Respaldar mi J.A.R.V.I.S. > escriba su PIN. Queda en Descargas.
NO lleva llaves de Gemini. No incluye fotos ni documentos. No hay respaldo automático.
Restaurar: Configuración > Restaurar, elija el archivo y escriba el PIN con que se hizo.

### Borrar respaldos viejos SIN cifrar
La app no los borra sola. Hágalo usted:
1. Haga primero un respaldo nuevo.
2. En Archivos > Descargas busque `jarvis-respaldo-...json` y `mi-jarvis-...json`. Busque también en WhatsApp y Drive.
3. Abra cada uno con un lector de texto. Si puede leer sus cosas (gastos, tareas, diario), NO está cifrado: bórrelo.
4. Vacíe la papelera.
El nombre no basta: los respaldos nuevos cifrados también se llaman `mi-jarvis-...json`.

## Avisos del APK (7 a. m. y 7 p. m.)
El APK programa dos avisos diarios. Abra la app una vez y permita las notificaciones.
Android puede atrasarlos algunos minutos. En Ajustes del teléfono, ponga la batería de J.A.R.V.I.S. «Sin restricciones».

## Montos (Dinero e ingreso mensual)
- Desde US$ 1,000 millones: «Señor, ese monto es absurdo» (no se guarda).
- Desde US$ 10 millones: pide confirmar (cuadro en pantalla, o diga «confirmo» por voz o texto).
- Entiende letras: «gasté quince mil en comida», «mi ingreso mensual es quince mil».

## Clima y lugar
El clima es de Matagalpa (12.938, -85.92). `America/Managua` es solo la zona horaria.

## Lecciones
Aprender tiene 120 lecciones largas y 8 cortas (Academia).

## SOLO EN A15 (falta probar en el teléfono)
Instalación
1. Haga un respaldo. Compile el APK nuevo e instálelo ENCIMA (no desinstale).
2. Abra la app: escriba su PIN cuando lo pida. Si es corto, cámbielo.
Avisos
3. Permita las notificaciones. Cierre la app.
4. Espere a las 7 a. m. y a las 7 p. m.: deben llegar los dos avisos.
5. Reinicie el teléfono, no abra la app y revise el siguiente aviso.
Montos
6. En Dinero escriba «quince mil»: debe guardar $15,000. Bórrelo después.
7. Escriba «US$ 10 millones»: debe pedir confirmar. Toque Cancelar.
8. Diga por voz «mi ingreso mensual es quince mil».
PIN y respaldo
9. Entre a Bóveda y Diario con el PIN nuevo.
10. Haga un respaldo y compruebe que aparece en Descargas y no se puede leer.
Voz y clima
11. Toque para hablar y compruebe que le oye y le responde.
12. Pregunte el clima con internet: debe ser el de Matagalpa.

## Diagnóstico
APPS > Configuración > Diagnóstico de mi teléfono. Mande captura. Deja un archivo jarvis-prueba-diagnostico.json (sin datos suyos).
"Voz" verde significa que arrancó: confirme que la escuchó.

## Límites honestos
- Un PIN de números protege de curiosos, no de un experto que pruebe millones de combinaciones con el archivo.
- La memoria de lo que le dice al Asistente, el dinero y lo demás no se cifran en el teléfono (sí dentro del respaldo).
- Si usa Gemini, lo que le hable al Asistente sale a internet.

## Los 4 cerebros
| Cerebro | Área | Llaves |
|---|---|---|
| Gemini | Voz Rápida: hablar, chiste, hora, clima | GEMINI_API_KEY_1 a 5 |
| Meta | Conversación: consejo, ánimo, español | META_API_KEY |
| Qwen (Alibaba Model Studio) | Números y Código | QWEN_API_KEY |
| GPT-OSS (Groq) | Planes Grandes | GPT_OSS_API_KEY |

Si uno falla, pasa solo al siguiente. Si todos fallan: «Señor, los 4 cerebros están cansados, descanse 1 hora».
La hora y algunas órdenes las contesta el teléfono, sin usar ningún cerebro.

### Poner las llaves
1. Abra el archivo `.env` y pegue cada llave después del signo `=`.
2. Compile de nuevo (`npm run build` y luego el APK). Si cambia una llave, hay que volver a compilar.
3. En GitHub: Settings > Secrets and variables > Actions, un secreto por cada nombre.

CUIDADO: las llaves quedan DENTRO del APK y de la carpeta `dist`. Alguien con el APK puede sacarlas.
No comparta el APK, mantenga el repositorio privado y nunca suba `.env`.
