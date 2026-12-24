package com.jarvis.hud;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

/** Reactiva la escucha de Jarvis tras reiniciar el teléfono o actualizar la app. */
public class JarvisBootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context ctx, Intent in) {
        String a = in == null ? "" : String.valueOf(in.getAction());
        if (!Intent.ACTION_BOOT_COMPLETED.equals(a) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) return;
        JarvisReminderReceiver.arm(ctx);   // los avisos programados se reactivan tras reiniciar
        // Sin escucha continua: el servicio de micrófono ya no se enciende solo (batería).
    }

    private void notifyTap(Context ctx) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("jarvis_boot", "Reactivar Jarvis", NotificationManager.IMPORTANCE_DEFAULT));
        Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (launch == null) return;
        PendingIntent pi = PendingIntent.getActivity(ctx, 7, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        nm.notify(7001, new NotificationCompat.Builder(ctx, "jarvis_boot").setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setContentTitle("J.A.R.V.I.S. listo, Señor").setContentText("Toque para reactivar la escucha, Señor.")
                .setContentIntent(pi).setAutoCancel(true).build());
    }
}
