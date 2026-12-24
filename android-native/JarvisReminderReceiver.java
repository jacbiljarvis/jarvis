package com.jarvis.hud;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

/** Muestra los recordatorios de Jarvis (cobros, meta, ventas) aunque la app esté cerrada. */
public class JarvisReminderReceiver extends BroadcastReceiver {
    static final String PREFS = "jarvis_listener", KEY = "reminders";

    @Override public void onReceive(Context ctx, Intent in) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null || !androidx.core.app.NotificationManagerCompat.from(ctx).areNotificationsEnabled()) return;
            if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("jarvis_remind2", "Avisos de Jarvis", NotificationManager.IMPORTANCE_HIGH));
            Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
            PendingIntent pi = launch == null ? null : PendingIntent.getActivity(ctx, 8, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            String title = in.getStringExtra("title"), text = in.getStringExtra("text");
            NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, "jarvis_remind2").setSmallIcon(android.R.drawable.ic_dialog_info)
                    .setContentTitle(title == null ? "J.A.R.V.I.S." : title).setContentText(text == null ? "" : text)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(text == null ? "" : text)).setAutoCancel(true);
            if (pi != null) b.setContentIntent(pi);
            nm.notify(8000 + in.getIntExtra("id", 0), b.build());
        } catch (Exception ignored) {}
    }

    /** Programa (o reprograma) todos los recordatorios guardados que aún no han pasado. */
    static void arm(Context ctx) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            JSONArray arr = new JSONArray(sp.getString(KEY, "[]"));
            JSONArray voz = new JSONArray(sp.getString("voice_reminders", "[]"));
            for (int i = 0; i < voz.length(); i++) arr.put(voz.getJSONObject(i));
            long now = System.currentTimeMillis();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                long at = o.optLong("at", 0);
                if (at <= now + 5000) continue;
                Intent it = new Intent(ctx, JarvisReminderReceiver.class).putExtra("id", o.optInt("id")).putExtra("title", o.optString("title")).putExtra("text", o.optString("text"));
                PendingIntent pi = PendingIntent.getBroadcast(ctx, 9000 + o.optInt("id"), it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                // Exacta si el usuario permitió "alarmas exactas"; si no, la mejor aproximación posible.
                boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
                if (Build.VERSION.SDK_INT >= 23) { if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); }
                else am.set(AlarmManager.RTC_WAKEUP, at, pi);
            }
        } catch (Exception ignored) {}
    }

    static void cancelAll(Context ctx) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            JSONArray arr = new JSONArray(sp.getString(KEY, "[]"));
            for (int i = 0; i < arr.length(); i++) {
                int id = arr.getJSONObject(i).optInt("id");
                am.cancel(PendingIntent.getBroadcast(ctx, 9000 + id, new Intent(ctx, JarvisReminderReceiver.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            }
        } catch (Exception ignored) {}
    }
}
