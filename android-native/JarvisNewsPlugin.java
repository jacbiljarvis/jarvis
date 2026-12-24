package com.jarvis.hud;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Titulares gratis (RSS de Google News). Solo pide direcciones fijas. */
@CapacitorPlugin(name = "JarvisNews")
public class JarvisNewsPlugin extends Plugin {
    @PluginMethod
    public void rss(PluginCall call) {
        String q = "tecnologia".equals(call.getString("topic", "")) ? "tecnologia" : "Nicaragua";
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL("https://news.google.com/rss/search?q=" + q + "+when:3d&hl=es-419&gl=US&ceid=US:es-419").openConnection();
            c.setConnectTimeout(10000);
            c.setReadTimeout(10000);
            if (c.getResponseCode() != 200) {
                call.reject("HTTP " + c.getResponseCode());
                return;
            }
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            try (InputStream in = c.getInputStream()) {
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) > 0 && out.size() < 2000000) out.write(buf, 0, n);
            }
            JSObject ret = new JSObject();
            ret.put("xml", out.toString("UTF-8"));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(e.getMessage());
        } finally {
            if (c != null) c.disconnect();
        }
    }
}
