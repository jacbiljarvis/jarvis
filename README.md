<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/039161b3-4840-4d0a-9653-6bb95ba266ef

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

---

## J.A.R.V.I.S. · Partes 3 y 4 (mejoras 21–36)

Todo vive en `index.html`. Tres ventanas (barra inferior):

- **Ventana 1 · Mando y ventas**: HUD + módulos 01–05 + 21 Aprendizaje + 22 Batería baja (modo ligero).
- **Ventana 2 · Negocio y millón**: 30 Meta 1 millón, 36 Disciplina 6AM, 34 Inversión, 31 Plan 12 meses, 32 Calculadora, 33 Escala, 35 Negocios, módulos 06–08 y 29 Contrato completo y abogado.
- **Ventana 3 · Contenido y equipo**: módulos 09–10 (con Descargar), 24 Redes y Viral, 26 Video automático, 27 Calendario, 28 Video con IA gratis, 23 Equipo.

IA: solo Gemini 3 Flash ("gemini-3.0-flash"). Código de API usado: `gemini-3-flash-preview` (constante `GEMINI_MODEL` en el script). No existe ningún uso de 2.0 ni 2.5.
Al abrir, Jarvis dice con voz el saludo de arranque (si el navegador bloquea el audio, suena al primer toque).

## Ventana 4 · Mi cuerpo y mi vida
Todo en `index.html`. C) Mi cuerpo: ejercicio 10 min, reto 30 días, agua cada hora, calma en 5 min, "no tengo ganas". D) Mi vida: premio por 3 tareas, mamá, cumpleaños, dinero personal, 1 cosa nueva, ideas. Diseño negro y oro con GSAP y Lenis (CDN, se cargan solo al abrir la Ventana 4) y fondo shader dorado WebGL propio.

## Ventana 4 · Mi día y mi tiempo
MI DÍA: voz a las 6, 9, 12, 18 y 21 h + 3 cosas buenas. MI TIEMPO: 3 tareas, enfoque 25 min, 5 min anti-procrastinación, regla de 2 min, detector de excusas, "recuérdame", horario 6 AM-9 PM.
