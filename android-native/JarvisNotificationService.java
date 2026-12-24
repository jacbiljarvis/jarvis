package com.jarvis.hud;

import android.app.Notification;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/**
 * Lee las notificaciones del teléfono (Gmail, WhatsApp, SMS, Calendario…) para que Jarvis pueda decirte
 * qué tienes pendiente. Todo se guarda SOLO en este teléfono (SharedPreferences privadas), no se envía a internet.
 *
 * Privacidad por defecto:
 *  - Alcance «msg»: solo correo, mensajería y calendario (no bancos, juegos, etc.). El usuario puede pasar a «all».
 *  - Se ignoran las notificaciones marcadas como SECRETAS en la pantalla de bloqueo (códigos, claves).
 *  - Se ignoran las de la propia app, las «en curso» (música, llamadas) y los resúmenes de grupo.
 *  - Se borran solas a las 48 horas y el usuario puede apagar la captura o borrar todo.
 */
public class JarvisNotificationService extends NotificationListenerService {
    static final String PREFS = "jarvis_notifs";
    static final String K_LIST = "list", K_CAPTURE = "capture", K_SCOPE = "scope";
    static final int MAX = 80;
    static final long KEEP_MS = 48L * 3600 * 1000;
    static final Object LOCK = new Object();
    static volatile boolean connected = false;
    static volatile long lastEventAt = 0;

    private static final Set<String> MAIL = new HashSet<>(Arrays.asList(
            "com.google.android.gm", "com.google.android.gm.lite", "com.microsoft.office.outlook",
            "com.yahoo.mobile.client.android.mail", "ch.protonmail.android", "com.samsung.android.email.provider",
            "com.fsck.k9", "com.android.email", "me.bluemail.mail", "com.my.mail", "com.readdle.spark"));
    private static final Set<String> CHAT = new HashSet<>(Arrays.asList(
            "com.whatsapp", "com.whatsapp.w4b", "org.telegram.messenger", "org.telegram.messenger.web",
            "org.thoughtcrime.securesms", "com.facebook.orca", "com.instagram.android",
            "com.google.android.apps.messaging", "com.samsung.android.messaging", "com.android.mms",
            "com.google.android.apps.googlevoice", "com.discord", "com.facebook.mlite", "com.viber.voip"));
    private static final Set<String> CAL = new HashSet<>(Arrays.asList(
            "com.google.android.calendar", "com.samsung.android.calendar", "com.android.calendar",
            "com.microsoft.office.outlook.calendar"));

    static String kindOf(String pkg) {
        if (MAIL.contains(pkg)) return "correo";
        if (CHAT.contains(pkg)) return "mensaje";
        if (CAL.contains(pkg)) return "calendario";
        return "otra";
    }

    static SharedPreferences sp(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }
    static boolean captureOn(Context c) { return sp(c).getBoolean(K_CAPTURE, false); }
    /** «msg» = solo correo, mensajes y calendario (por defecto). «all» = todas las apps. */
    static String scope(Context c) { return sp(c).getString(K_SCOPE, "msg"); }

    static JSONArray readList(Context c) {
        try { return new JSONArray(JarvisCifrado.descifrar(sp(c).getString(K_LIST, ""))); } catch (Exception e) { return new JSONArray(); }
    }
    static void writeList(Context c, JSONArray a) {
        // Si no se puede cifrar, no se guarda nada en texto plano
        try { sp(c).edit().putString(K_LIST, JarvisCifrado.cifrar(a.toString())).apply(); }
        catch (Exception e) { sp(c).edit().remove(K_LIST).apply(); }
    }

    private static String cut(CharSequence s, int n) {
        if (s == null) return "";
        String t = s.toString().replace('\n', ' ').replace('\r', ' ').trim();
        return t.length() > n ? t.substring(0, n - 1) + "…" : t;
    }

    private String appLabel(String pkg) {
        try {
            PackageManager pm = getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            return String.valueOf(pm.getApplicationLabel(ai));
        } catch (Exception e) { return pkg; }
    }

    @Override public void onListenerConnected() {
        super.onListenerConnected();
        connected = true;
        try {   // siembra con lo que ya está en la barra, para que «¿qué tengo pendiente?» funcione desde el primer momento
            StatusBarNotification[] now = getActiveNotifications();
            if (now != null) for (StatusBarNotification s : now) capture(s, false);
        } catch (Exception ignored) { }
    }

    @Override public void onListenerDisconnected() {
        connected = false;
        super.onListenerDisconnected();
        try { if (android.os.Build.VERSION.SDK_INT >= 24) requestRebind(new android.content.ComponentName(this, JarvisNotificationService.class)); } catch (Exception ignored) { }
    }

    @Override public void onNotificationPosted(StatusBarNotification sbn) { capture(sbn, true); }

    @Override public void onNotificationRemoved(StatusBarNotification sbn) {
        if (sbn == null || !captureOn(this)) return;
        synchronized (LOCK) {
            try {
                JSONArray a = readList(this);
                boolean ch = false;
                for (int i = 0; i < a.length(); i++) {
                    JSONObject o = a.getJSONObject(i);
                    if (sbn.getKey().equals(o.optString("key")) && !o.optBoolean("gone")) { o.put("gone", true); ch = true; }
                }
                if (ch) writeList(this, a);
            } catch (Exception ignored) { }
        }
    }

    private void capture(StatusBarNotification sbn, boolean live) {
        try {
            if (sbn == null || !captureOn(this)) return;
            String pkg = sbn.getPackageName();
            if (pkg == null || pkg.equals(getPackageName())) return;
            Notification n = sbn.getNotification();
            if (n == null) return;
            if ((n.flags & Notification.FLAG_ONGOING_EVENT) != 0) return;       // música, llamadas, navegación
            if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;       // «5 mensajes nuevos»: ya viene cada uno
            if (n.visibility == Notification.VISIBILITY_SECRET) return;           // el dueño la marcó como privada
            String kind = kindOf(pkg);
            if ("msg".equals(scope(this)) && "otra".equals(kind)) return;
            Bundle ex = n.extras;
            if (ex == null) return;
            String title = cut(ex.getCharSequence(Notification.EXTRA_TITLE), 90);
            CharSequence big = ex.getCharSequence(Notification.EXTRA_BIG_TEXT);
            String text = cut(big != null && big.length() > 0 ? big : ex.getCharSequence(Notification.EXTRA_TEXT), 260);
            if (title.isEmpty() && text.isEmpty()) return;
            long t = sbn.getPostTime() > 0 ? sbn.getPostTime() : System.currentTimeMillis();
            boolean fresh = false;
            JSONObject mine = null;
            synchronized (LOCK) {
                JSONArray a = readList(this), out = new JSONArray();
                long cutoff = System.currentTimeMillis() - KEEP_MS;
                JSONObject found = null;
                for (int i = 0; i < a.length(); i++) {
                    JSONObject o = a.getJSONObject(i);
                    if (o.optLong("t") < cutoff) continue;
                    if (found == null && sbn.getKey().equals(o.optString("key"))) { found = o; continue; }
                    out.put(o);
                }
                JSONObject o = new JSONObject();
                o.put("key", sbn.getKey()); o.put("pkg", pkg); o.put("app", appLabel(pkg)); o.put("kind", kind);
                o.put("title", title); o.put("text", text); o.put("t", t); o.put("gone", false);
                int cnt = 1;
                if (found != null) {   // misma conversación que sigue recibiendo mensajes
                    boolean same = text.equals(found.optString("text")) && title.equals(found.optString("title"));
                    cnt = found.optInt("n", 1) + (same ? 0 : 1);
                    if (found.optBoolean("gone")) cnt = 1;
                    fresh = !same || found.optBoolean("gone");
                } else fresh = true;
                o.put("n", cnt);
                out.put(o);
                // conserva los MAX más recientes
                JSONArray trimmed = new JSONArray();
                int start = Math.max(0, out.length() - MAX);
                for (int i = start; i < out.length(); i++) trimmed.put(out.get(i));
                writeList(this, trimmed);
                mine = o;
            }
            lastEventAt = System.currentTimeMillis();
            if (live && fresh && mine != null) {
                JarvisPhonePlugin p = JarvisPhonePlugin.inst;
                if (p != null) p.emitNotif(mine);
            }
        } catch (Exception ignored) { }
    }
}
