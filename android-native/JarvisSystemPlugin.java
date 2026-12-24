package com.jarvis.hud;

import android.Manifest;
import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.media.AudioManager;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Environment;
import android.os.StatFs;
import android.provider.AlarmClock;
import android.provider.Settings;
import android.view.KeyEvent;
import android.webkit.MimeTypeMap;

import androidx.core.app.ActivityCompat;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.text.Normalizer;
import java.util.Locale;

/** Comandos de teléfono, estado y explorador (solo lectura) de Jarvis V13. */
@CapacitorPlugin(name = "JarvisSystem")
public class JarvisSystemPlugin extends Plugin {

    private void start(Intent i) {
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
    }

    private static String fold(String s) {
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    @PluginMethod
    public void openApp(PluginCall call) {
        try {
            String q = fold(call.getString("name", ""));
            PackageManager pm = getContext().getPackageManager();
            Intent main = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
            String pkg = null, label = null;
            int best = 0;
            for (ResolveInfo r : pm.queryIntentActivities(main, 0)) {
                String l = r.loadLabel(pm).toString();
                String f = fold(l);
                int score = f.equals(q) ? 3 : (q.length() > 2 && f.startsWith(q)) ? 2 : (q.length() > 3 && f.contains(q)) ? 1 : 0;
                if (score > best) {
                    best = score;
                    pkg = r.activityInfo.packageName;
                    label = l;
                }
            }
            JSObject ret = new JSObject();
            Intent i = pkg == null ? null : pm.getLaunchIntentForPackage(pkg);
            if (i != null) {
                start(i);
                ret.put("label", label);
            }
            ret.put("opened", i != null);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void openUrl(PluginCall call) {
        try {
            Uri u = Uri.parse(call.getString("url", ""));
            if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) {
                call.reject("Dirección no válida");
                return;
            }
            start(new Intent(Intent.ACTION_VIEW, u));
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void setAlarm(PluginCall call) {
        try {
            Intent i = new Intent(AlarmClock.ACTION_SET_ALARM);
            i.putExtra(AlarmClock.EXTRA_HOUR, call.getInt("hour", 7).intValue());
            i.putExtra(AlarmClock.EXTRA_MINUTES, call.getInt("minute", 0).intValue());
            i.putExtra(AlarmClock.EXTRA_MESSAGE, "Jarvis");
            i.putExtra(AlarmClock.EXTRA_SKIP_UI, true);
            start(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("No encontré una app de reloj. " + e.getMessage());
        }
    }

    @PluginMethod
    public void media(PluginCall call) {
        String k = call.getString("key", "pause");
        int code = "next".equals(k) ? KeyEvent.KEYCODE_MEDIA_NEXT
            : "previous".equals(k) ? KeyEvent.KEYCODE_MEDIA_PREVIOUS
            : "play".equals(k) ? KeyEvent.KEYCODE_MEDIA_PLAY
            : KeyEvent.KEYCODE_MEDIA_PAUSE;
        AudioManager a = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        a.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, code));
        a.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, code));
        call.resolve();
    }

    /** Android no permite a las apps cambiar WiFi/Bluetooth en silencio: se abre el panel. */
    @PluginMethod
    public void radio(PluginCall call) {
        try {
            String action = Settings.ACTION_BLUETOOTH_SETTINGS;
            if ("wifi".equals(call.getString("which", "wifi"))) {
                action = Build.VERSION.SDK_INT >= 29 ? Settings.Panel.ACTION_WIFI : Settings.ACTION_WIFI_SETTINGS;
            }
            start(new Intent(action));
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void stats(PluginCall call) {
        try {
            JSObject r = new JSObject();
            Intent b = getContext().registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (b != null) {
                int level = b.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                int scale = b.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
                int temp = b.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, -1);
                if (level >= 0 && scale > 0) r.put("battery", level * 100 / scale);
                if (temp >= 0) r.put("temp", temp / 10.0);
                r.put("charging", b.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0);
            }
            ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo();
            ((ActivityManager) getContext().getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(m);
            r.put("ramFree", m.availMem);
            r.put("ramTotal", m.totalMem);
            StatFs s = new StatFs(Environment.getDataDirectory().getPath());
            r.put("diskFree", s.getAvailableBytes());
            r.put("diskTotal", s.getTotalBytes());
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    private boolean hasAccess() {
        if (Build.VERSION.SDK_INT >= 30) return Environment.isExternalStorageManager();
        return ActivityCompat.checkSelfPermission(getContext(), Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
    }

    @PluginMethod
    public void requestAccess(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                start(new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:" + getContext().getPackageName())));
            } else {
                ActivityCompat.requestPermissions(getActivity(), new String[] { Manifest.permission.READ_EXTERNAL_STORAGE }, 7713);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    /** Resuelve una ruta dentro del almacenamiento. null si se sale de él o entra en Android/data u Android/obb. */
    private File safe(String path) throws Exception {
        File root = Environment.getExternalStorageDirectory().getCanonicalFile();
        File f = new File(root, path).getCanonicalFile();
        String p = f.getPath().toLowerCase(Locale.ROOT);
        String base = root.getPath().toLowerCase(Locale.ROOT);
        if (!p.equals(base) && !p.startsWith(base + "/")) return null;
        for (String no : new String[] { "/android/data", "/android/obb" }) {
            if (p.equals(base + no) || p.startsWith(base + no + "/")) return null;
        }
        return f;
    }

    @PluginMethod
    public void list(PluginCall call) {
        try {
            JSObject ret = new JSObject();
            if (!hasAccess()) {
                ret.put("needsAccess", true);
                call.resolve(ret);
                return;
            }
            String path = call.getString("path", "");
            File dir = safe(path);
            File[] files = dir == null ? null : dir.listFiles();
            if (files == null) {
                call.reject("No se puede abrir esa carpeta");
                return;
            }
            JSArray items = new JSArray();
            for (File f : files) {
                if (f.getName().startsWith(".") || safe(path + "/" + f.getName()) == null) continue;
                JSObject o = new JSObject();
                o.put("name", f.getName());
                o.put("dir", f.isDirectory());
                o.put("size", f.length());
                items.put(o);
            }
            ret.put("items", items);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void openFile(PluginCall call) {
        try {
            File f = safe(call.getString("path", ""));
            if (f == null || !f.isFile()) {
                call.reject("No se puede abrir ese archivo");
                return;
            }
            String name = f.getName();
            String ext = name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
            String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(u, mime == null ? "*/*" : mime);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            start(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("No hay una app para abrir este archivo. " + e.getMessage());
        }
    }
}
