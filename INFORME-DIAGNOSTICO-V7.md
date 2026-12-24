# Diagnóstico de J.A.R.V.I.S. v7 (23-dic-2026)
Hecho en navegador con tamaño de teléfono. No se vieron capturas del A15.

| Problema | Pantalla | Gravedad | Corrección | Estado |
|---|---|---|---|---|
| «Señor» no llegaba a la interfaz principal (shadow DOM). El informe anterior decía que sí: era falso | Dinero, Vida, Reto, Perfil, Aprender, Asistente | Alta | trato.js entra a esa zona (botones de acción) | Corregido |
| Mostraba C$ 0 sin ningún gasto | Dinero | Media | Muestra «—» | Corregido |
| Grandes huecos arriba | Apps, Modos, Alertas, Perfil, Vida | Media | Contenido centrado | Corregido (quedan márgenes amplios) |
| Sonido no decía si quedó activado | Apps | Media | Muestra «Activado» o «Silenciado» | Corregido |
| Título y texto invertidos | Perfil, Aprender | Media | Orden correcto | Corregido |
| «Toca llamar a su mamá» | Parte del día | Media | Redacción nueva | Corregido |
| Las 30 lecciones «Programar con IA» | Aprender | Media | 2 ejemplos, 2 errores y 3 preguntas cada una | Corregido (falta verlo en el teléfono) |
| Dinero tiene 3 preguntas por lección | Aprender | Baja | Subir a 5 | Pendiente |
| «, Señor» repetido en cada ficha satura | Salud | Baja | Dejarlo solo en avisos (decide usted) | Pendiente |

## No probado
APK nuevo, voz real, micrófono, Gemini real, bóveda de llaves y PIN en el A15 (PIN sí pasa en navegador).
No se tocó cada botón de cada herramienta.

## Para subir el lujo
Transiciones entre pantallas; vibración al tocar; un solo tamaño de botón; iconos distintos para Vida y Salud;
menos «Señor» en fichas; resumen del día en Inicio; estados vacíos con ilustración; confirmación visual al guardar;
pantalla de arranque; más jerarquía en los números de Dinero.

## Notas (juicio propio)
Consistencia 8 (la nota 9 anterior estaba inflada; ya corregido el fallo, falta verlo en el teléfono) · Colores 8 · Barra 8 ·
Lujo 7 · Aprendizaje 7 · Reactor 7 · Modos 6 · Herramientas 8 · Tipografía 9 · Usabilidad 8 · Verdad 9 · Errores 9
