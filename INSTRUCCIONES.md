# Instalar J.A.R.V.I.S. en su Samsung

## Compilar en GitHub
1. Haga un respaldo en la app actual. No la desinstale: se borran los datos.
2. Suba todo el contenido del ZIP, incluida la carpeta `.github`, a la rama `main`.
3. En el repositorio: Settings > Secrets and variables > Actions. Debe existir `KEYSTORE_BASE64`. Si ya existe, no lo cambie.
   Si no existe, en una computadora con Java:

       keytool -genkeypair -keystore debug.keystore -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug"
       base64 -w0 debug.keystore

   Pegue el resultado en el secreto. Guarde el archivo y no lo suba al repositorio.
   Con una firma nueva, la app anterior no se actualiza encima.
4. Actions > Build APK > Run workflow. Descargue el artefacto `jarvis-apk` y descomprímalo.

## Instalar
Abra el APK. Si Samsung lo bloquea: Ajustes > Seguridad y privacidad > Bloqueador automático, apáguelo, instale y vuelva a encenderlo.

## Probar en el teléfono
1. Apps > Asistente: guardar una llave y escribir «dame un consejo para ahorrar».
2. «Hablar»: aceptar el permiso de micrófono y decir una frase.
3. Ajustes de voz > Probar voz.
4. Apps > Salud, y las herramientas de Dinero y de Vida.
5. Cerrar y abrir la app: los datos deben seguir.

Si la compilación falla, envíe el texto de «CAUSA DEL ERROR».

## Revisar en su teléfono (v7)
1. Botón principal: debe decir «Toque para hablar, Señor».
2. Abra cada pantalla de Apps y anote cualquier texto con «tú» o sin trato donde lo espere.
3. Mire que ningún botón se corte por el «, Señor».
4. Escuche un aviso y una respuesta con voz.
