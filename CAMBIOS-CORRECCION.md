# Correcciones (23-dic-2026)

Hecho:
- Servidor: la voz se cuenta según el modelo; solo se aceptan sus modelos; renovar suma días; 5 claves malas = 15 min de espera.
- La app pide el nombre al activar (ya no sale «Jacbil») y avisa que las preguntas van a Google.
- Perfil: botón «Escucha con pantalla apagada» (gasta más batería).
- El panel oculto por toques solo responde en un teléfono registrado. PIN atado al Keystore del teléfono.
- APK release en vez de debug. Fuentes Inter más livianas. MARK X.

Falta:
- Compilar el APK y probar en el A15 (micrófono apagado, voz, huella, PIN, instalar encima).
- voz.js y grabaciones en public/voz (no venían en el ZIP).
- Rastreo o borrado remoto (no existe).

Primer uso: en SUDIRECCION/admin cree su código. Actions > «Subir servidor PRO», luego «Build APK».
