// Revisa el proyecto Android generado ANTES de compilar con Gradle: si falta algo, falla aquí con un mensaje claro
// (en vez de un error críptico de 300 líneas más adelante). Uso: node scripts/check-android.mjs
import fs from 'fs';
import path from 'path';

const root = 'android', pkgDir = path.join(root, 'app/src/main/java/com/jarvis/hud');
const bad = [];
const need = (ok, msg) => { if (!ok) bad.push(msg); };
const classes = ['JarvisListenerService', 'JarvisListenerPlugin', 'JarvisWidgetLogic', 'JarvisWidgetProvider', 'JarvisReactorWidgetProvider', 'JarvisWidgetPlugin', 'JarvisBootReceiver', 'JarvisReminderReceiver', 'JarvisNotificationService', 'JarvisPhonePlugin', 'JarvisFilesPlugin', 'JarvisSystemPlugin', 'JarvisV14Plugin', 'JarvisDigestService', 'JarvisNewsPlugin', 'JarvisJefePlugin'];
for (const c of classes) need(fs.existsSync(path.join(pkgDir, c + '.java')), `falta ${c}.java`);
const main = fs.existsSync(path.join(pkgDir, 'MainActivity.java')) ? fs.readFileSync(path.join(pkgDir, 'MainActivity.java'), 'utf8') : '';
for (const p of ['JarvisListenerPlugin', 'JarvisWidgetPlugin', 'JarvisPhonePlugin']) need(main.includes(`registerPlugin(${p}.class)`), `MainActivity no registra ${p}`);
need(main.includes('handleListen'), 'MainActivity no maneja ?listen=1 (widget Reactor ARC)');
const mfp = path.join(root, 'app/src/main/AndroidManifest.xml');
const mf = fs.existsSync(mfp) ? fs.readFileSync(mfp, 'utf8') : '';
need(!!mf, 'falta AndroidManifest.xml');
for (const c of ['JarvisListenerService', 'JarvisReminderReceiver', 'JarvisBootReceiver', 'JarvisWidgetProvider', 'JarvisReactorWidgetProvider']) need(mf.includes(`".${c}"`), `el manifiesto no declara ${c}`);
for (const p of ['RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS', 'POST_NOTIFICATIONS', 'SCHEDULE_EXACT_ALARM', 'RECEIVE_BOOT_COMPLETED', 'FOREGROUND_SERVICE_MICROPHONE']) need(mf.includes(`android.permission.${p}"`), `el manifiesto no pide ${p}`);
// los recursos que el manifiesto y los plugins nombran deben existir
const res = path.join(root, 'app/src/main/res');
for (const f of ['xml/jarvis_widget_info.xml', 'layout/jarvis_widget.xml', 'drawable/jarvis_widget_bg.xml', 'drawable/ic_stat_icon.xml', 'values/jarvis_widget_strings.xml', 'layout/widget_jarvis.xml', 'xml/jarvis_reactor_widget_info.xml', 'values/jarvis_reactor_strings.xml', 'drawable/reactor_arc.xml', 'drawable/reactor_coil.xml', 'drawable/reactor_coils.xml', 'drawable/reactor_press.xml', 'drawable/reactor_triangle.xml', 'drawable/reactor_triangle_press.xml']) need(fs.existsSync(path.join(res, f)), `falta el recurso ${f}`);
// cada archivo XML debe cerrar sus etiquetas (revisión simple de equilibrio)
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
for (const f of [mfp, ...walk(res).filter((x) => x.endsWith('.xml'))]) {
  if (!fs.existsSync(f)) continue;
  const t = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<\?[\s\S]*?\?>/g, '');
  const st = []; let ok = true;
  for (const m of t.matchAll(/<(\/?)([A-Za-z0-9_.:-]+)[^>]*?(\/?)>/g)) { if (m[3]) continue; if (m[1]) { if (st.pop() !== m[2]) ok = false; } else st.push(m[2]); }
  need(ok && !st.length, `XML mal formado: ${f}`);
}
const g = fs.existsSync(path.join(root, 'app/build.gradle')) ? fs.readFileSync(path.join(root, 'app/build.gradle'), 'utf8') : '';
need(/versionCode\s+\d+/.test(g), 'build.gradle sin versionCode');
const cfg = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
need(!!(cfg.plugins && cfg.plugins.LocalNotifications), 'capacitor.config.json sin LocalNotifications');
need(fs.existsSync(path.join(root, 'app/src/main/assets/public/index.html')), 'la app web no se copió al proyecto Android (¿falló vite build?)');
if (bad.length) { console.error('✖ Proyecto Android incompleto:\n - ' + bad.join('\n - ')); process.exit(1); }
console.log(`✔ Proyecto Android completo: ${classes.length} clases, manifiesto, recursos y app web en su sitio.`);
