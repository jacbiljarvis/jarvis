/* Recibe capturas/imágenes/texto compartidos desde Android ("Compartir → J.A.R.V.I.S.").
   Se carga dentro del service worker generado por vite-plugin-pwa (workbox.importScripts). */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'POST') return;
  const url = new URL(req.url);
  if (url.pathname !== '/share-target') return;
  event.respondWith((async () => {
    try {
      const form = await req.formData();
      const cache = await caches.open('jarvis-share');
      for (const k of await cache.keys()) await cache.delete(k);
      let n = 0;
      for (const f of form.getAll('media')) {
        if (f && typeof f === 'object' && f.type && f.type.indexOf('image/') === 0) {
          await cache.put('/shared/' + n++, new Response(f, { headers: { 'Content-Type': f.type } }));
          break; // una imagen por vez
        }
      }
      const text = [form.get('title'), form.get('text'), form.get('url')].filter(Boolean).join(' ').slice(0, 4000);
      if (text) await cache.put('/shared/text', new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
    } catch (_) { /* si falla, igual abrimos la app */ }
    return Response.redirect('/?shared=1', 303);
  })());
});
