package com.jarvis.hud;

import android.Manifest;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.CalendarContract;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.TimeZone;

/** Acceso al teléfono: notificaciones (correo, mensajes, calendario) y calendario de Google sincronizado en el teléfono. */
@CapacitorPlugin(name = "JarvisPhone", permissions = { @Permission(strings = { Manifest.permission.READ_CALENDAR }, alias = "calendar") })
public class JarvisPhonePlugin extends Plugin {
    static volatile JarvisPhonePlugin inst = null;

    @Override public void load() { inst = this; }

    void emitNotif(JSONObject o) {
        try { notifyListeners("notif", new JSObject(o.toString())); } catch (Exception ignored) { }
    }

    private boolean notifAccess() {
        try {
            String flat = Settings.Secure.getString(getContext().getContentResolver(), "enabled_notification_listeners");
            if (flat == null) return false;
            String me = new ComponentName(getContext(), JarvisNotificationService.class).flattenToString();
            return flat.contains(me) || flat.contains(getContext().getPackageName());
        } catch (Exception e) { return false; }
    }

    /** Estado de todo lo que Jarvis puede hacer en el teléfono. */
    @PluginMethod public void status(PluginCall call) {
        Context c = getContext();
        JSObject o = new JSObject();
        o.put("notifAccess", notifAccess());
        o.put("notifConnected", JarvisNotificationService.connected);
        o.put("capture", JarvisNotificationService.captureOn(c));
        o.put("scope", JarvisNotificationService.scope(c));
        o.put("calendar", getPermissionState("calendar") == PermissionState.GRANTED);
        o.put("stored", JarvisNotificationService.readList(c).length());
        o.put("lastNotifAt", JarvisNotificationService.lastEventAt);
        o.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(o);
    }

    /** Abre la pantalla de Android donde se da acceso a las notificaciones (no se puede dar desde dentro de la app). */
    @PluginMethod public void openNotifSettings(PluginCall call) {
        Context c = getContext();
        try {
            Intent i = new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS");
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
            call.resolve();
        } catch (Exception e) {
            try {
                Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + c.getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
                call.resolve();
            } catch (Exception e2) { call.reject(String.valueOf(e2.getMessage())); }
        }
    }

    /** Pantalla de información de la app (aquí está «Permitir ajustes restringidos» en Android 13+). */
    @PluginMethod public void openAppSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    /**
     * Notificaciones guardadas. Opciones: kind ("correo" | "mensaje" | "calendario" | "otra"), pending (solo las que siguen
     * en la barra = sin leer), sinceMs (ventana hacia atrás), limit. Orden: la más nueva primero.
     */
    @PluginMethod public void getNotifications(PluginCall call) {
        try {
            String kind = call.getString("kind", "");
            boolean pending = Boolean.TRUE.equals(call.getBoolean("pending", false));
            long since = System.currentTimeMillis() - call.getData().optLong("sinceMs", 24L * 3600 * 1000);
            int limit = Math.max(1, Math.min(80, call.getInt("limit", 30)));
            JSONArray a = JarvisNotificationService.readList(getContext());
            JSArray out = new JSArray();
            for (int i = a.length() - 1; i >= 0 && out.length() < limit; i--) {
                JSONObject o = a.getJSONObject(i);
                if (o.optLong("t") < since) continue;
                if (kind != null && !kind.isEmpty() && !kind.equals(o.optString("kind"))) continue;
                if (pending && o.optBoolean("gone")) continue;
                out.put(o);
            }
            JSObject r = new JSObject();
            r.put("items", out);
            call.resolve(r);
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod public void clearNotifications(PluginCall call) {
        synchronized (JarvisNotificationService.LOCK) { JarvisNotificationService.writeList(getContext(), new JSONArray()); }
        call.resolve();
    }

    @PluginMethod public void setCapture(PluginCall call) {
        Context c = getContext();
        android.content.SharedPreferences.Editor ed = JarvisNotificationService.sp(c).edit();
        if (call.hasOption("enabled")) ed.putBoolean(JarvisNotificationService.K_CAPTURE, Boolean.TRUE.equals(call.getBoolean("enabled", true)));
        String sc = call.getString("scope", "");
        if ("all".equals(sc) || "msg".equals(sc)) ed.putString(JarvisNotificationService.K_SCOPE, sc);
        ed.apply();
        if (call.hasOption("enabled") && !Boolean.TRUE.equals(call.getBoolean("enabled", true))) {
            synchronized (JarvisNotificationService.LOCK) { JarvisNotificationService.writeList(c, new JSONArray()); }   // al apagar se borra lo guardado
        }
        call.resolve();
    }

    /* ------------------------------------------------------------------ calendario */

    @PluginMethod public void requestCalendar(PluginCall call) {
        if (getPermissionState("calendar") == PermissionState.GRANTED) { JSObject o = new JSObject(); o.put("granted", true); call.resolve(o); return; }
        requestPermissionForAlias("calendar", call, "calendarResult");
    }

    @PermissionCallback private void calendarResult(PluginCall call) {
        JSObject o = new JSObject();
        o.put("granted", getPermissionState("calendar") == PermissionState.GRANTED);
        call.resolve(o);
    }

    /** Eventos del calendario del teléfono (incluye el de Google si la cuenta está sincronizada). from/to en milisegundos. */
    @PluginMethod public void getCalendarEvents(PluginCall call) {
        if (getPermissionState("calendar") != PermissionState.GRANTED) { call.reject("Permiso de calendario no concedido"); return; }
        long from = call.getData().optLong("from", System.currentTimeMillis());
        long to = call.getData().optLong("to", from + 14L * 864L * 100000L);
        if (to <= from) to = from + 864L * 100000L;
        int limit = Math.max(1, Math.min(400, call.getInt("limit", 200)));
        Cursor cur = null;
        try {
            Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon();
            android.content.ContentUris.appendId(b, from);
            android.content.ContentUris.appendId(b, to);
            String[] proj = new String[] {
                CalendarContract.Instances.EVENT_ID, CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN,
                CalendarContract.Instances.END, CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.EVENT_LOCATION,
                CalendarContract.Instances.CALENDAR_DISPLAY_NAME, CalendarContract.Instances.STATUS
            };
            cur = getContext().getContentResolver().query(b.build(), proj, null, null, CalendarContract.Instances.BEGIN + " ASC");
            JSArray out = new JSArray();
            while (cur != null && cur.moveToNext() && out.length() < limit) {
                if (cur.getInt(7) == CalendarContract.Events.STATUS_CANCELED) continue;
                long begin = cur.getLong(2), end = cur.getLong(3);
                boolean allDay = cur.getInt(4) == 1;
                if (allDay) {   // los eventos de todo el día vienen en UTC: se pasan a la medianoche local
                    TimeZone tz = TimeZone.getDefault();
                    begin -= tz.getOffset(begin); end -= tz.getOffset(end);
                }
                JSObject o = new JSObject();
                o.put("id", cur.getLong(0));
                String t = cur.getString(1);
                o.put("title", t == null || t.trim().isEmpty() ? "Evento" : t.trim());
                o.put("start", begin); o.put("end", end > begin ? end : begin + 3600000L);
                o.put("allDay", allDay);
                String loc = cur.getString(5); o.put("place", loc == null ? "" : loc);
                String cal = cur.getString(6); o.put("calendar", cal == null ? "" : cal);
                out.put(o);
            }
            JSObject r = new JSObject();
            r.put("items", out);
            call.resolve(r);
        } catch (SecurityException e) { call.reject("Permiso de calendario no concedido");
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage()));
        } finally { if (cur != null) try { cur.close(); } catch (Exception ignored) { } }
    }

    /* ------------------------------------------------------ diagnóstico de la escucha en segundo plano */

    /** Contadores del servicio de escucha: sirven para probar la escucha con la pantalla apagada. */
    @PluginMethod public void listenStats(PluginCall call) {
        call.resolve(JarvisListenerService.statsJson());
    }

    @PluginMethod public void clearListenStats(PluginCall call) {
        JarvisListenerService.resetStats(getContext());
        call.resolve();
    }
}
