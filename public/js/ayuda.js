/* Hoja del cliente: botón "?" arriba a la derecha. */
(function () {
  'use strict';
  const HOJA = [
    ['Cómo instalar', 'Abra el archivo APK que le mandaron. Si el teléfono pregunta, permita instalar desde esa app. En Samsung puede que deba apagar un momento "Bloqueador automático"; vuelva a encenderlo después.'],
    ['Cómo hablar', 'Toque el centro, espere "Hable" y diga su pregunta. Permita el micrófono y las notificaciones (para recordatorios).'],
    ['GRATIS', '12 horas de prueba. Hablar y HORA. 50 mensajes en total.'],
    ['BÁSICO $7', '15 días. Hablar, HORA y chistes. 80 mensajes por día.'],
    ['COMPLETO $18', '30 días. Hablar, ARMADURA, HORA, chistes y recordatorios. 150 mensajes por día.'],
    ['MENSUAL $33', '30 días. Todo incluido. 300 mensajes por día.'],
    ['Cómo pagar', 'Para pagar, escribí al WhatsApp del Jefe. Él le da su código.'],
    ['Devoluciones', 'Pruebe gratis antes de pagar. Si pagó y la app no funciona en su teléfono y no lo podemos arreglar, avise en los primeros 3 días y le devolvemos su dinero.'],
    ['Internet', 'Necesita internet la primera vez y para preguntas nuevas. La hora y las frases guardadas funcionan sin internet hasta que venza su plan.'],
    ['Privacidad', 'Quien le vende recibe su nombre, su WhatsApp, su plan y cuántos mensajes usa. Sus preguntas van a Google Gemini, que puede usarlas para mejorar sus servicios y pueden ser revisadas por personas. La voz la reconoce su teléfono (puede usar internet). No diga claves ni datos delicados. Solo para mayores de 18 años.'],
  ];
  function abrir() {
    if (document.getElementById('jv-ayuda')) return;
    const d = document.createElement('div'); d.id = 'jv-ayuda'; d.setAttribute('data-sin-trato', '');
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:#000;color:#e6f7ff;font:16px/1.5 sans-serif;overflow:auto;padding:calc(16px + env(safe-area-inset-top,0px)) 20px 40px';
    const poner = (tipo, texto) => { const e = document.createElement(tipo); e.textContent = texto; d.appendChild(e); return e; };
    const boton = () => { const b = poner('button', 'Cerrar'); b.type = 'button'; b.style.cssText = 'width:100%;padding:14px;background:#000;color:#00e5ff;border:1px solid #00e5ff;border-radius:12px'; b.onclick = () => d.remove(); };
    boton();
    for (const [t, x] of HOJA) { poner('h3', t).style.color = '#00e5ff'; poner('p', x); }
    let n = ''; try { n = localStorage.getItem('jarvis_pago') || ''; } catch (_) {}
    if (/^\d{8,15}$/.test(n)) poner('p', 'WhatsApp: +' + n);
    boton(); document.body.appendChild(d);
  }
  const b = document.createElement('button'); b.type = 'button'; b.id = 'jv-ayuda-boton'; b.textContent = '?'; b.setAttribute('aria-label', 'Ayuda'); b.setAttribute('data-sin-trato', '');
  b.style.cssText = 'position:fixed;top:calc(8px + env(safe-area-inset-top,0px));right:8px;z-index:2147483645;width:36px;height:36px;border-radius:50%;background:#000;color:#00e5ff;border:1px solid #00e5ff;font-size:18px';
  b.onclick = abrir;
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(b));
})();
