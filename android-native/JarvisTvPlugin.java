package com.jarvis.hud;

import android.security.keystore.KeyProperties;
import android.security.keystore.KeyGenParameterSpec;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.math.BigInteger;
import java.security.*;
import java.security.cert.X509Certificate;
import java.security.interfaces.RSAPublicKey;
import java.util.concurrent.*;
import javax.net.ssl.*;

/** Control de Android TV / Google TV (protocolo Remote v2). Puertos 6467 y 6466. */
@CapacitorPlugin(name = "JarvisTv")
public class JarvisTvPlugin extends Plugin {
    private final ExecutorService hilo = Executors.newSingleThreadExecutor();
    private SSLSocket par, tv;
    private String conectada = "";
    private volatile boolean lista;
    private volatile int nivel = -1, maximo = 0, ime, campo;

    private SSLSocket abrir(String host, int puerto) throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (!ks.containsAlias("jarvis_tv")) {
            KeyPairGenerator g = KeyPairGenerator.getInstance("RSA", "AndroidKeyStore");
            g.initialize(new KeyGenParameterSpec.Builder("jarvis_tv", KeyProperties.PURPOSE_SIGN | KeyProperties.PURPOSE_DECRYPT)
                .setKeySize(2048)
                .setDigests(KeyProperties.DIGEST_NONE, KeyProperties.DIGEST_SHA256, KeyProperties.DIGEST_SHA384, KeyProperties.DIGEST_SHA512)
                .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1, KeyProperties.SIGNATURE_PADDING_RSA_PSS)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE, KeyProperties.ENCRYPTION_PADDING_RSA_PKCS1).build());
            g.generateKeyPair();
        }
        KeyManagerFactory k = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        k.init(ks, null);
        TrustManager t = new X509TrustManager() { // la TV usa certificado propio
            public void checkClientTrusted(X509Certificate[] c, String a) { }
            public void checkServerTrusted(X509Certificate[] c, String a) { }
            public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
        };
        SSLContext c = SSLContext.getInstance("TLS");
        c.init(k.getKeyManagers(), new TrustManager[]{t}, null);
        SSLSocket s = (SSLSocket) c.getSocketFactory().createSocket();
        s.connect(new java.net.InetSocketAddress(host, puerto), 5000);
        s.setSoTimeout(puerto == 6467 ? 8000 : 0);
        s.startHandshake();
        return s;
    }

    // --- protobuf mínimo ---
    private static void varint(ByteArrayOutputStream o, long v) {
        while (v > 127) { o.write((int) (v & 127) | 128); v >>>= 7; }
        o.write((int) v);
    }
    private static byte[] msg(Object... p) { // pares: campo, valor
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        for (int i = 0; i < p.length; i += 2) {
            int f = (Integer) p[i];
            if (p[i + 1] instanceof Integer) { varint(o, f << 3); varint(o, (Integer) p[i + 1]); }
            else {
                byte[] b = p[i + 1] instanceof String ? ((String) p[i + 1]).getBytes(java.nio.charset.StandardCharsets.UTF_8) : (byte[]) p[i + 1];
                varint(o, (f << 3) | 2); varint(o, b.length); o.write(b, 0, b.length);
            }
        }
        return o.toByteArray();
    }
    private static long leerVarint(InputStream in) throws IOException {
        long v = 0;
        for (int d = 0; ; d += 7) {
            int b = in.read();
            if (b < 0) throw new EOFException("la TV cerró la conexión");
            v |= (long) (b & 127) << d;
            if (b < 128) return v;
        }
    }
    private static java.util.Map<Integer, Object> partes(byte[] d) throws IOException {
        java.util.Map<Integer, Object> m = new java.util.HashMap<>();
        ByteArrayInputStream in = new ByteArrayInputStream(d);
        while (in.available() > 0) {
            long t = leerVarint(in);
            if ((t & 7) == 0) m.put((int) (t >> 3), leerVarint(in));
            else if ((t & 7) == 2) { byte[] b = new byte[(int) leerVarint(in)]; in.read(b); m.put((int) (t >> 3), b); }
            else break;
        }
        return m;
    }
    private static synchronized void enviarMsg(SSLSocket s, byte[] m) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        varint(o, m.length); o.write(m);
        s.getOutputStream().write(o.toByteArray()); s.getOutputStream().flush();
    }
    private static byte[] recibir(SSLSocket s) throws IOException {
        byte[] b = new byte[(int) leerVarint(s.getInputStream())];
        new DataInputStream(s.getInputStream()).readFully(b);
        return b;
    }
    private void paso(int f, byte[] cuerpo) throws Exception {
        enviarMsg(par, msg(1, 2, 2, 200, f, cuerpo));
        Object st = partes(recibir(par)).get(2);
        if (st == null || (Long) st != 200) throw new IOException("la TV rechazó el emparejamiento");
    }

    @PluginMethod public void emparejar(PluginCall call) {
        hilo.execute(() -> {
            try {
                par = abrir(call.getString("host"), 6467);
                paso(10, msg(1, "atvremote", 2, "Jarvis"));
                byte[] hex = msg(1, 3, 2, 6);
                paso(20, msg(1, hex, 3, 1));
                paso(30, msg(1, hex, 2, 1));
                call.resolve();
            } catch (Exception e) { call.reject("No pude emparejar: " + e.getMessage()); }
        });
    }
    private static void sumar(MessageDigest md, BigInteger n) {
        byte[] b = n.toByteArray();
        int i = b[0] == 0 ? 1 : 0;
        md.update(b, i, b.length - i);
    }
    @PluginMethod public void codigo(PluginCall call) {
        hilo.execute(() -> {
            try {
                String c = call.getString("codigo", "").trim();
                if (c.length() != 6) throw new IOException("el código tiene 6 caracteres");
                RSAPublicKey yo = (RSAPublicKey) par.getSession().getLocalCertificates()[0].getPublicKey();
                RSAPublicKey otra = (RSAPublicKey) par.getSession().getPeerCertificates()[0].getPublicKey();
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                sumar(md, yo.getModulus()); sumar(md, yo.getPublicExponent());
                sumar(md, otra.getModulus()); sumar(md, otra.getPublicExponent());
                md.update(new byte[]{(byte) Integer.parseInt(c.substring(2, 4), 16), (byte) Integer.parseInt(c.substring(4, 6), 16)});
                byte[] h = md.digest();
                if ((h[0] & 255) != Integer.parseInt(c.substring(0, 2), 16)) throw new IOException("código incorrecto");
                paso(40, msg(1, h));
                par.close(); call.resolve();
            } catch (Exception e) { call.reject(e.getMessage()); }
        });
    }

    private void conectar(String host) throws Exception {
        if (host.equals(conectada) && tv != null && !tv.isClosed()) return;
        if (tv != null) tv.close();
        lista = false; nivel = -1;
        final SSLSocket s = abrir(host, 6466);
        tv = s; conectada = host;
        CountDownLatch listo = new CountDownLatch(1);
        new Thread(() -> {
            try {
                while (true) {
                    java.util.Map<Integer, Object> m = partes(recibir(s));
                    if (m.containsKey(1)) enviarMsg(s, msg(1, msg(1, 622, 2, msg(3, 1, 4, "1", 5, "atvremote", 6, "1.0.0"))));
                    if (m.containsKey(2)) enviarMsg(s, msg(2, msg(1, 622)));
                    if (m.containsKey(8)) { Object v = partes((byte[]) m.get(8)).get(1); enviarMsg(s, msg(9, msg(1, v == null ? 0 : ((Long) v).intValue()))); }
                    if (m.containsKey(21)) {
                        java.util.Map<Integer, Object> i = partes((byte[]) m.get(21));
                        if (i.get(1) != null) ime = ((Long) i.get(1)).intValue();
                        if (i.get(2) != null) campo = ((Long) i.get(2)).intValue();
                    }
                    if (m.containsKey(50)) {
                        java.util.Map<Integer, Object> v = partes((byte[]) m.get(50));
                        maximo = v.get(6) == null ? 0 : ((Long) v.get(6)).intValue();
                        nivel = v.get(7) == null ? 0 : ((Long) v.get(7)).intValue();
                    }
                    if (m.containsKey(40)) { lista = true; listo.countDown(); }
                }
            } catch (Exception e) { try { s.close(); } catch (IOException ignored) { } }
        }).start();
        if (!listo.await(6, TimeUnit.SECONDS) || !lista) { s.close(); throw new IOException("la TV no respondió. ¿Está emparejada?"); }
    }
    private void tecla(int k) throws IOException { enviarMsg(tv, msg(10, msg(1, k, 2, 3))); }

    /** Busca una Google TV en la wifi (mDNS) y devuelve {host, nombre}. */
    @PluginMethod public void buscar(PluginCall call) {
        final android.net.nsd.NsdManager nsd = (android.net.nsd.NsdManager) getContext().getSystemService(android.content.Context.NSD_SERVICE);
        final java.util.concurrent.atomic.AtomicBoolean fin = new java.util.concurrent.atomic.AtomicBoolean();
        final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
        final android.net.nsd.NsdManager.DiscoveryListener d = new android.net.nsd.NsdManager.DiscoveryListener() {
            @Override public void onDiscoveryStarted(String t) { }
            @Override public void onDiscoveryStopped(String t) { }
            @Override public void onStartDiscoveryFailed(String t, int c) { }
            @Override public void onStopDiscoveryFailed(String t, int c) { }
            @Override public void onServiceLost(android.net.nsd.NsdServiceInfo i) { }
            @Override public void onServiceFound(android.net.nsd.NsdServiceInfo i) {
                nsd.resolveService(i, new android.net.nsd.NsdManager.ResolveListener() {
                    @Override public void onResolveFailed(android.net.nsd.NsdServiceInfo x, int c) { }
                    @Override public void onServiceResolved(android.net.nsd.NsdServiceInfo x) {
                        if (!fin.compareAndSet(false, true)) return;
                        JSObject o = new JSObject();
                        o.put("host", x.getHost().getHostAddress()); o.put("nombre", x.getServiceName());
                        call.resolve(o);
                    }
                });
            }
        };
        nsd.discoverServices("_androidtvremote2._tcp", android.net.nsd.NsdManager.PROTOCOL_DNS_SD, d);
        h.postDelayed(() -> {
            try { nsd.stopServiceDiscovery(d); } catch (Exception ignored) { }
            if (fin.compareAndSet(false, true)) call.reject("No encuentro ninguna TV en esta WiFi");
        }, 6000);
    }

    @PluginMethod public void enviar(PluginCall call) {
        hilo.execute(() -> {
            try {
                conectar(call.getString("host"));
                String tipo = call.getString("tipo", ""), v = call.getString("valor", "");
                if (tipo.equals("tecla")) tecla(Integer.parseInt(v));
                else if (tipo.equals("app")) enviarMsg(tv, msg(90, msg(1, v)));
                else if (tipo.equals("texto") && !v.isEmpty()) {
                    int fin = v.length() - 1;
                    enviarMsg(tv, msg(21, msg(1, ime, 2, campo, 3, msg(1, 1, 2, msg(1, fin, 2, fin, 3, v)))));
                } else if (tipo.equals("volumen")) {
                    if (nivel < 0 || maximo <= 0) throw new IOException("la TV no informa su volumen");
                    int meta = Math.max(0, Math.min(maximo, Integer.parseInt(v)));
                    for (int i = 0; i < 110 && nivel != meta; i++) { tecla(nivel < meta ? 24 : 25); Thread.sleep(250); }
                    if (nivel != meta) throw new IOException("quedó en " + nivel);
                }
                call.resolve();
            } catch (Exception e) { call.reject(e.getMessage()); }
        });
    }
}
