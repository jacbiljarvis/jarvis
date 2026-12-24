# Cerebro (cerebro.js)
Órdenes sin IA: «me gusta…», «no me gusta…», «gasté 250 en comida», «cuánto gasté hoy / esta semana / este mes»,
«borra el último gasto», «mi meta es juntar 500 dólares para…», «ahorré 50 dólares», «cuánto me falta para la meta»,
«mis metas», «qué sabes de mí», «olvida que me gusta…», «borra la meta…».
Con IA (Gemini): recibe la memoria, piensa en nivel medio o alto, estilo calmado y avisa si repite una pregunta.
Sin probar: APK, teléfono y respuestas reales de Gemini (solo simuladas).

# Versión final (22-dic)
- Dinero: cobrado, me deben, falta para la meta y gastos. Anotar: «gasté 250 en comida», «cobré 500 de Ana», «Pedro me debe 300», «ahorré 200».
- Batería: sin animaciones ni escucha continua; el servicio de micrófono ya no arranca con el teléfono. El micrófono se enciende al tocar.
- Pantalla: barra Dinero / Vida / Reto / Aprender / Jarvis; tarjetas que se abren al tocar el título.
- Reto: DÍA n/30, 30 casillas y aviso diario (hora elegible, solo en el APK).
- Academia Nivel 1: 5 lecciones, avance en jarvis_academia_v1.
Pendiente: compilar el APK y probar en el teléfono.
gateway.js y sync.js (servidor y sincronización entre teléfonos) no vienen en el proyecto: sus 9 pruebas se saltan
y los botones de sincronizar quedan ocultos. Si aparecen los archivos, hay que volver a cargarlos en index.html.
