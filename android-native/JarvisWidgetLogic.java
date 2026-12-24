package com.jarvis.hud;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/** Qué texto muestra el widget. Sin dependencias de Android para poder probarlo en cualquier JVM. */
final class JarvisWidgetLogic {
    private JarvisWidgetLogic() {}

    static final class Lines {
        String l1 = "", l2 = "", l3 = "", stamp = "";
        boolean ok = false, stale = false;
    }

    static String dayKey(long now, TimeZone tz) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        f.setTimeZone(tz);
        return f.format(new Date(now));
    }

    static Lines compose(String savedDay, String l1, String l2, String l3, boolean ok, long updatedAt, long now, TimeZone tz) {
        Lines o = new Lines();
        if (savedDay == null || savedDay.isEmpty()) {
            o.l1 = "Abra J.A.R.V.I.S. para activar el widget, Señor";
            return o;
        }
        // Las ventas y las tareas son "de hoy": si el dato es de otro día, no se muestra como si fuera de hoy.
        if (!savedDay.equals(dayKey(now, tz))) {
            o.l1 = "Nuevo día · abra J.A.R.V.I.S. para actualizar, Señor";
            o.stale = true;
            return o;
        }
        o.l1 = l1 == null ? "" : l1;
        o.l2 = l2 == null ? "" : l2;
        o.l3 = l3 == null ? "" : l3;
        o.ok = ok;
        SimpleDateFormat t = new SimpleDateFormat("HH:mm", Locale.US);
        t.setTimeZone(tz);
        o.stamp = "act. " + t.format(new Date(updatedAt));
        return o;
    }
}
