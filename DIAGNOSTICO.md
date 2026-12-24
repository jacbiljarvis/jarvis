# Diagnóstico JARVIS (21-dic-2026)

## Arreglado en este ZIP
- 5. Dinero: botón «Corregir o borrar gastos y deudas».
- 6. Cobros en córdobas (los montos guardados no cambian).
- 7. Se quitaron los avisos de las 9, 12, 18 y 21 h. El de agua queda apagado (se puede encender).
- 8. Vida y Reto: las tarjetas de poco uso quedan en «Ver más herramientas».
- 10. Academia: Programación nivel 2 (3 lecciones) e Inglés básico (5 lecciones).

## Va bien
- La parte web compila (npm run build).
- Pruebas automáticas: 61 pasan, 0 fallan, 9 se saltan (faltan gateway.js y sync.js).
- En navegador: editar y borrar gastos y deudas, abrir las lecciones y cobro por voz; sin errores de JavaScript.

## Va mal o sin comprobar
- El APK no está compilado (1).
- Sin probar en el teléfono: micrófono, voz, botones, widgets, llaves (2), avisos y recordatorios (4).
- Gemini solo probado simulado (3).
- Batería sin medir (9).
- La prueba antigua smoke-vida.py da 14 de 20, igual antes y después de los cambios.
- Sincronización entre teléfonos no funciona: faltan sus archivos.

## Antes de instalar
1. Crear el secreto KEYSTORE_BASE64 en GitHub (sin él, el APK no se instala encima del anterior).
2. Hacer respaldo. NO desinstalar la app vieja.
