// Instala el plugin de escucha en el proyecto Android generado por `npx cap add android`.
// Uso: node scripts/apply-android.mjs   (es seguro repetirlo)
import fs from 'fs';
import path from 'path';
const root = 'android';
if (!fs.existsSync(root)) { console.error('Primero ejecuta: npx cap add android'); process.exit(1); }
const pkgDir = path.join(root, 'app/src/main/java/com/jarvis/hud');
fs.mkdirSync(pkgDir, { recursive: true });
for (const f of ['JarvisJefePlugin.java', 'JarvisListenerService.java', 'JarvisListenerPlugin.java', 'JarvisWidgetLogic.java', 'JarvisWidgetProvider.java', 'JarvisReactorWidgetProvider.java', 'JarvisWidgetPlugin.java', 'JarvisBootReceiver.java', 'JarvisReminderReceiver.java', 'JarvisNotificationService.java', 'JarvisPhonePlugin.java', 'JarvisFilesPlugin.java', 'JarvisSystemPlugin.java', 'JarvisV14Plugin.java', 'JarvisDigestService.java', 'JarvisNewsPlugin.java', 'JarvisAdmin.java', 'JarvisTvPlugin.java', 'JarvisCifrado.java']) fs.copyFileSync(path.join('android-native', f), path.join(pkgDir, f));

// MainActivity: registrar el plugin antes de super.onCreate
const ma = path.join(pkgDir, 'MainActivity.java');
fs.writeFileSync(ma, `package com.jarvis.hud;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(JarvisListenerPlugin.class);
        registerPlugin(JarvisWidgetPlugin.class);
        registerPlugin(JarvisPhonePlugin.class);
        registerPlugin(JarvisFilesPlugin.class);
        registerPlugin(JarvisSystemPlugin.class);
        registerPlugin(JarvisV14Plugin.class);
        registerPlugin(JarvisNewsPlugin.class);
        registerPlugin(JarvisTvPlugin.class);
        registerPlugin(JarvisJefePlugin.class);
        super.onCreate(savedInstanceState);
        if (savedInstanceState == null) handleListen(getIntent(), false);
        // Pide todos los permisos una sola vez, la primera vez que se abre
        android.content.SharedPreferences sp = getSharedPreferences("jarvis_perms", MODE_PRIVATE);
        if (android.os.Build.VERSION.SDK_INT >= 23 && !sp.getBoolean("asked", false)) {
            sp.edit().putBoolean("asked", true).apply();
            requestPermissions(new String[]{
                "android.permission.RECORD_AUDIO",
                "android.permission.POST_NOTIFICATIONS"
            }, 4500);
        }
    }

    @Override
    protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleListen(intent, true);
    }

    // Widget Reactor ARC (?listen=1): deja una marca de un solo uso. La app web la lee y escucha UNA vez.
    private void handleListen(android.content.Intent i, boolean warm) {
        try {
            if (i == null) return;
            android.net.Uri d = i.getData();
            boolean listen = i.getBooleanExtra(JarvisReactorWidgetProvider.EXTRA_LISTEN, false)
                || (d != null && "1".equals(d.getQueryParameter("listen")));
            if (!listen) return;
            i.removeExtra(JarvisReactorWidgetProvider.EXTRA_LISTEN);
            i.setData(null);
            getSharedPreferences("jarvis_listen", MODE_PRIVATE).edit().putLong("at", System.currentTimeMillis()).apply();
            if (warm && getBridge() != null && getBridge().getWebView() != null) {
                final android.webkit.WebView wv = getBridge().getWebView();
                wv.post(() -> wv.evaluateJavascript("window.dispatchEvent(new Event('jarvis-listen'))", null));
            }
        } catch (Exception ignored) { }
    }
}
`);

// Recursos del widget (layout, fondo, configuración y texto)
fs.cpSync(path.join('android-native', 'res'), path.join(root, 'app/src/main/res'), { recursive: true });

// AndroidManifest: permisos y servicio
const mf = path.join(root, 'app/src/main/AndroidManifest.xml');
let x = fs.readFileSync(mf, 'utf8');
x = /android:allowBackup=/.test(x) ? x.replace(/android:allowBackup="[^"]*"/, 'android:allowBackup="false"') : x.replace('<application', '<application android:allowBackup="false"');
// Parte 15: solo micrófono y recordatorios. Lo demás se quita, también de una carpeta android/ vieja.
const perms = ['RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_MICROPHONE', 'POST_NOTIFICATIONS', 'WAKE_LOCK', 'SCHEDULE_EXACT_ALARM', 'RECEIVE_BOOT_COMPLETED', 'USE_BIOMETRIC'];
x = x.replace(/[ \t]*<uses-permission[^>]*\/>\r?\n?/g, (l) => (/\.INTERNET"/.test(l) || perms.some((p) => l.includes(`.${p}"`)) ? l : ''));
x = x.replace(/[ \t]*<(service|receiver)\b[^>]*android:name="\.(JarvisNotificationService|JarvisDigestService|JarvisAdmin)"[\s\S]*?<\/\1>\r?\n?/g, '').replace(/ android:requestLegacyExternalStorage="true"/g, '');
for (const p of perms) if (!x.includes(`android.permission.${p}"`)) x = x.replace('<application', `<uses-permission android:name="android.permission.${p}" />\n    <application`);
if (!x.includes('JarvisListenerService')) x = x.replace('</application>', '    <service android:name=".JarvisListenerService" android:exported="false" android:foregroundServiceType="microphone" />\n    </application>');
if (!x.includes('JarvisReminderReceiver')) x = x.replace('</application>', `    <receiver android:name=".JarvisReminderReceiver" android:exported="false" />
  </application>`);
if (!x.includes('JarvisBootReceiver')) x = x.replace('</application>', `    <receiver android:name=".JarvisBootReceiver" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.BOOT_COMPLETED" />
        <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
      </intent-filter>
    </receiver>
  </application>`);
if (!x.includes('JarvisWidgetProvider')) x = x.replace('</application>', `    <receiver android:name=".JarvisWidgetProvider" android:exported="false">
      <intent-filter>
        <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
        <action android:name="android.intent.action.DATE_CHANGED" />
        <action android:name="android.intent.action.TIME_SET" />
        <action android:name="android.intent.action.TIMEZONE_CHANGED" />
      </intent-filter>
      <meta-data android:name="android.appwidget.provider" android:resource="@xml/jarvis_widget_info" />
    </receiver>
  </application>`);
if (!x.includes('JarvisReactorWidgetProvider')) x = x.replace('</application>', `    <receiver android:name=".JarvisReactorWidgetProvider" android:exported="false" android:label="J.A.R.V.I.S. Reactor ARC">
      <intent-filter>
        <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
      </intent-filter>
      <meta-data android:name="android.appwidget.provider" android:resource="@xml/jarvis_reactor_widget_info" />
    </receiver>
  </application>`);
if (!x.includes('android.speech.RecognitionService')) x = x.replace('</manifest>', '    <queries><intent><action android:name="android.speech.RecognitionService" /></intent></queries>\n</manifest>');
// V13: alarma, lista de apps instaladas y explorador de archivos
if (!x.includes('jarvis-v13-queries')) x = x.replace('</manifest>', '    <!-- jarvis-v13-queries -->\n    <queries><intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent></queries>\n</manifest>');
x = x.replace(/[ \t]*<uses-permission[^>]*(MANAGE_EXTERNAL_STORAGE|BODY_SENSORS|BLUETOOTH)[^>]*\/>\r?\n?/g, '');
// V14: lectura de notificaciones para el resumen
fs.writeFileSync(mf, x);

// Versión: cada compilación sube el número (VERSION_CODE=… en el CI) para que Android la instale ENCIMA de la anterior
// sin borrar tus datos. Sin la variable queda el número de package.json (1).
const gradle = path.join(root, 'app/build.gradle');
if (fs.existsSync(gradle)) {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const code = Math.max(1, parseInt(process.env.VERSION_CODE || '1', 10) || 1);
  let g = fs.readFileSync(gradle, 'utf8');
  g = g.replace(/versionCode\s+\d+/, `versionCode ${code}`).replace(/versionName\s+"[^"]*"/, `versionName "${pkg.version}.${code}"`);
  // APK release (no depurable), firmado con la misma llave para que se instale encima.
  if (!g.includes('jarvis-release')) g += `\n// jarvis-release\nandroid {\n    buildTypes { release { signingConfig signingConfigs.debug } }\n    lint { checkReleaseBuilds false }\n}\n`;
  fs.writeFileSync(gradle, g);
  console.log(`Versión de la app: ${pkg.version}.${code} (código ${code})`);
}
// Verificación final: si un widget no quedó registrado, el build FALLA aquí (en vez de salir un APK sin el reactor).
{
  const m = fs.readFileSync(mf, 'utf8');
  const miss = [];
  for (const c of ['JarvisWidgetProvider', 'JarvisReactorWidgetProvider'])
    if (!new RegExp('<receiver[^>]*android:name="\\.' + c + '"').test(m)) miss.push(`el manifiesto no declara el receiver ${c}`);
  const resDir = path.join(root, 'app/src/main/res');
  for (const f of ['layout/widget_jarvis.xml', 'xml/jarvis_reactor_widget_info.xml', 'drawable/reactor_arc.xml', 'drawable/reactor_coil.xml', 'drawable/reactor_coils.xml', 'drawable/reactor_press.xml', 'drawable/reactor_triangle.xml', 'drawable/reactor_triangle_press.xml', 'values/jarvis_reactor_strings.xml'])
    if (!fs.existsSync(path.join(resDir, f))) miss.push(`falta el recurso ${f} en android/app/src/main/res`);
  if (!fs.existsSync(path.join(pkgDir, 'JarvisReactorWidgetProvider.java'))) miss.push('falta JarvisReactorWidgetProvider.java en el proyecto');
  if (miss.length) { console.error('✖ Widgets sin registrar:\n - ' + miss.join('\n - ')); process.exit(1); }
  console.log('✔ Widgets registrados: Resumen (JarvisWidgetProvider) + Reactor ARC (JarvisReactorWidgetProvider)');
}
console.log('Plugin de escucha y widget instalados. Ahora: npm run apk:open y compila.');
