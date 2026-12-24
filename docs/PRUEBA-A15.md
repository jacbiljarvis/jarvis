# Prueba en tu Samsung A15 (10 minutos, una vez por cada APK nuevo)

Nadie puede probar esto por ti desde fuera: depende de tu teléfono. Por eso la app trae un botón que lo hace sola
(**Ajustes → DIAGNÓSTICO**) y esta hoja cubre lo que solo se comprueba con los ojos y el oído.

## 1 · Instalar
1. Ejecuta el flujo **APK** en GitHub (ver README → «Confiabilidad diaria»). Al terminar, abre en Chrome del teléfono
   *Releases → apk-mas-reciente* y baja `jarvis.apk`. Acepta «instalar apps de esta fuente».
2. Se instala **encima** de la versión anterior y conserva tus datos (misma firma; el número de versión sube solo).
   Si ya tenías un APK compilado en Android Studio con otra firma, Android pide desinstalarlo una vez: **antes** pulsa
   *RESPALDAR AHORA* (HUD → SERVIDOR SEGURO) y después *RESTAURAR DE DRIVE*.

## 2 · Permisos (una vez)
- [ ] Notificaciones: **Permitir**.
- [ ] Micrófono: **Permitir**.
- [ ] Ajustes → Aplicaciones → Jarvis → Batería → **Sin restricciones**.
- [ ] Ajustes → Batería → Límites de uso en segundo plano → quita a Jarvis de «Apps en suspensión» y desactiva «Poner apps sin uso en suspensión».
- [ ] Ajustes → Aplicaciones → Jarvis → Permitir **alarmas y recordatorios** (alarmas exactas).
- [ ] (Opcional) Acceso a notificaciones y calendario, desde ACCESO AL TELÉFONO. Si Android bloquea el acceso: Información de la app → ⋮ → *Permitir ajustes restringidos*.

## 3 · Botón DIAGNÓSTICO
Ajustes → **DIAGNÓSTICO → PROBAR TODO**. Debe quedar en **TODO LISTO**. Cada fila con ✖ o «!» trae su botón de arreglo;
vuelve a pulsar *PROBAR OTRA VEZ*. Si algo no se deja arreglar, pulsa **COPIAR INFORME** y pégalo en el chat.

## 4 · Pruebas con los sentidos
- [ ] **Aviso con la app cerrada**: DIAGNÓSTICO → *AVISO DE PRUEBA EN 1 MIN* → desliza Jarvis fuera de Recientes → bloquea el teléfono → en 1 minuto suena/vibra la notificación.
- [ ] **Recordatorio real**: di «agenda prueba hoy a las (hora a 3 min)» → cierra la app → llega la notificación a esa hora.
- [ ] **Voz**: Ventana 4 → PROBAR VOZ → se oye.
- [ ] **Escucha**: di «Jarvis, ¿qué hora es?» con la pantalla encendida. Luego bloquea el teléfono, espera 2 min y repite (ACCESO AL TELÉFONO → prueba guiada).
- [ ] **Servidor dormido**: no uses Jarvis 20 min, ábrelo y pregúntale algo. Debe salir «Despertando el servidor…» y responder solo, sin error.
- [ ] **Reinicio**: reinicia el teléfono; toca la notificación «J.A.R.V.I.S. listo»; confirma que los avisos siguen programados (DIAGNÓSTICO → Avisos programados > 0).
- [ ] **Widget**: mantén pulsado el inicio → Widgets → J.A.R.V.I.S.

## 5 · Si algo falla
Pulsa COPIAR INFORME (DIAGNÓSTICO) y dime qué fila falló y qué hiciste justo antes. El código nativo de Android
(escucha con pantalla apagada, notificaciones, widget) se compiló contra el SDK de Android pero **todavía no se ha
ejecutado en un teléfono real**: es lo más probable que necesite un ajuste, y esta hoja es la forma de encontrarlo rápido.
