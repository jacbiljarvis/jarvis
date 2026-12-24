package com.jarvis.hud;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.widget.RemoteViews;

import java.util.TimeZone;

/** Widget de la pantalla de inicio: lo que te falta hoy y las ventas de hoy, sin abrir la app. */
public class JarvisWidgetProvider extends AppWidgetProvider {
    public static final String PREFS = "jarvis_widget";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        String a = intent == null ? null : intent.getAction();
        // cambio de día / hora: vuelve a dibujar para no dejar las cifras de ayer
        if (Intent.ACTION_DATE_CHANGED.equals(a) || Intent.ACTION_TIME_CHANGED.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a)) refreshAll(ctx);
    }

    public static void refreshAll(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, JarvisWidgetProvider.class));
        for (int id : ids) m.updateAppWidget(id, build(ctx));
    }

    static RemoteViews build(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JarvisWidgetLogic.Lines s = JarvisWidgetLogic.compose(
            p.getString("day", ""), p.getString("l1", ""), p.getString("l2", ""), p.getString("l3", ""),
            p.getBoolean("ok", false), p.getLong("at", 0L), System.currentTimeMillis(), TimeZone.getDefault());

        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.jarvis_widget);
        v.setTextViewText(R.id.jw_l1, s.l1);
        v.setTextViewText(R.id.jw_l2, s.l2);
        v.setTextViewText(R.id.jw_l3, s.l3);
        v.setTextViewText(R.id.jw_stamp, s.stamp);
        v.setTextColor(R.id.jw_l1, s.ok ? Color.parseColor("#7DFFA8") : (s.stale ? Color.parseColor("#FFB347") : Color.parseColor("#FFFFFF")));

        Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (launch != null) {
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
            v.setOnClickPendingIntent(R.id.jw_root, PendingIntent.getActivity(ctx, 0, launch, flags));
        }
        return v;
    }
}
