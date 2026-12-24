# Poner a vender J.A.R.V.I.S. PRO

Sin estos pasos la app queda bloqueada para todos.

1. Cree una cuenta gratis en cloudflare.com. Active su dirección workers.dev y cree un API Token con la plantilla "Edit Cloudflare Workers".
2. En GitHub: Settings > Secrets and variables > Actions. Cree:
   - CLOUDFLARE_API_TOKEN
   - ADMIN_TOKEN: su clave de Jefe, mínimo 12 caracteres
   - GEMINI_KEYS: sus llaves separadas por coma (hasta 100 entre este y GEMINI_KEYS_2)
   - GEMINI_KEYS_2: opcional, si no caben en el primero
   - META_API_KEY, QWEN_API_KEY, GPT_OSS_API_KEY: opcionales
3. Actions > "Subir servidor PRO" > Run workflow. Al final sale la dirección https://jarvis-pro.SUCUENTA.workers.dev
4. Cree el secreto PRO_SERVER con esa dirección y corra "Build APK".
5. Abra SUDIRECCION/admin, ponga su clave y cree códigos.

## Agregar llaves
Edite el secreto GEMINI_KEYS y corra "Subir servidor PRO". No hay que hacer otro APK.
El secreto se reemplaza completo: guarde su lista aparte.

## Cómo funciona
- El código se amarra al primer teléfono que lo usa. Un segundo teléfono queda bloqueado.
- Si el cliente cambia de teléfono o reinstala: "Liberar teléfono".
- 50 consultas a la IA por día (se reinicia a medianoche, hora de Nicaragua).
- Use códigos difíciles de adivinar: JARVIS-JUAN-2026-7KQ4.
- La cuota gratis de Gemini es por proyecto de Google, no por llave. Varias llaves del mismo proyecto no suman.
