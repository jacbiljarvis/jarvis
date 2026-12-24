package com.jarvis.hud;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.widget.RemoteViews;

/**
 * Widget «Reactor ARC»: círculo con 10 bobinas y núcleo celeste, fondo transparente.
 * Tocar el centro abre J.A.R.V.I.S. con ?listen=1: la app enciende el micrófono UNA vez,
 * atiende una orden, responde y lo apaga. El widget nunca toca el micrófono por sí mismo.
 * (Convive con JarvisWidgetProvider, el widget de resumen del día.)
 */
public class JarvisReactorWidgetProvider extends AppWidgetProvider {
    /** Marca que lee MainActivity para saber que la apertura vino del núcleo del reactor. */
    public static final String EXTRA_LISTEN = "jarvis_listen";
    static final Uri LISTEN_URI = Uri.parse("https://localhost/?listen=1");

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    public static void refreshAll(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, JarvisReactorWidgetProvider.class));
        for (int id : ids) m.updateAppWidget(id, build(ctx));
    }

    static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_jarvis);
        try {
            Intent open = new Intent(Intent.ACTION_VIEW, LISTEN_URI)
                .setClass(ctx, MainActivity.class)
                .putExtra(EXTRA_LISTEN, true)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
            // Solo el centro es el botón. Mientras se pulsa, el selector reactor_press.xml lo hace brillar más fuerte.
            v.setOnClickPendingIntent(R.id.wr_core, PendingIntent.getActivity(ctx, 7101, open, flags));
            v.setContentDescription(R.id.wr_core, "Hablar con J.A.R.V.I.S.");
        } catch (Exception ignored) { /* sin acción, pero el widget se dibuja igual */ }
        return v;
    }
}
