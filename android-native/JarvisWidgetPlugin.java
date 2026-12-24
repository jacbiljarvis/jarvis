package com.jarvis.hud;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Recibe el resumen del día desde la app web y actualiza el widget. */
@CapacitorPlugin(name = "JarvisWidget")
public class JarvisWidgetPlugin extends Plugin {

    private static String cut(String s, int max) {
        if (s == null) return "";
        s = s.replace('\n', ' ').trim();
        return s.length() > max ? s.substring(0, max - 1) + "…" : s;
    }

    @PluginMethod
    public void update(PluginCall call) {
        Context c = getContext();
        SharedPreferences.Editor e = c.getSharedPreferences(JarvisWidgetProvider.PREFS, Context.MODE_PRIVATE).edit();
        e.putString("day", cut(call.getString("day", ""), 10));
        e.putString("l1", cut(call.getString("line1", ""), 90));
        e.putString("l2", cut(call.getString("line2", ""), 60));
        e.putString("l3", cut(call.getString("line3", ""), 70));
        e.putBoolean("ok", Boolean.TRUE.equals(call.getBoolean("ok", false)));
        e.putLong("at", System.currentTimeMillis());
        e.apply();
        JarvisWidgetProvider.refreshAll(c);
        call.resolve();
    }
}
