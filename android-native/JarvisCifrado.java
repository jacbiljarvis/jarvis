package com.jarvis.hud;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Guarda la huella de voz cifrada con una clave del Android Keystore. */
final class JarvisCifrado {
    private static String visto = "";
    private static float valor = 0;

    private static SecretKey clave() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (!ks.containsAlias("jarvis_huella")) {
            KeyGenerator g = KeyGenerator.getInstance("AES", "AndroidKeyStore");
            g.init(new KeyGenParameterSpec.Builder("jarvis_huella", KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
            g.generateKey();
        }
        return (SecretKey) ks.getKey("jarvis_huella", null);
    }

    static String cifrar(String t) throws Exception {
        Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
        x.init(Cipher.ENCRYPT_MODE, clave());
        byte[] d = x.doFinal(t.getBytes("UTF-8"));
        return Base64.encodeToString(x.getIV(), 2) + ":" + Base64.encodeToString(d, 2);
    }

    static String descifrar(String s) throws Exception {
        String[] t = s.split(":");
        Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
        x.init(Cipher.DECRYPT_MODE, clave(), new GCMParameterSpec(128, Base64.decode(t[0], 2)));
        return new String(x.doFinal(Base64.decode(t[1], 2)), "UTF-8");
    }

    static void guardarHuella(Context c, float hz) {
        SharedPreferences.Editor ed = c.getSharedPreferences("jarvis_huella", 0).edit().remove("hz");
        try {
            Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
            x.init(Cipher.ENCRYPT_MODE, clave());
            byte[] d = x.doFinal(Float.toString(hz).getBytes("UTF-8"));
            ed.putString("hz_c", Base64.encodeToString(x.getIV(), 2) + ":" + Base64.encodeToString(d, 2));
        } catch (Exception ignored) { }
        ed.apply();
    }

    /** 0 = sin huella. Si no se puede descifrar, no deja pasar a nadie. */
    static synchronized float leerHuella(Context c) {
        SharedPreferences p = c.getSharedPreferences("jarvis_huella", 0);
        float vieja = p.getFloat("hz", 0);
        if (vieja > 0) { guardarHuella(c, vieja); return vieja; }
        String s = p.getString("hz_c", "");
        if (s.isEmpty()) return 0;
        if (s.equals(visto)) return valor;
        try {
            String[] t = s.split(":");
            Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
            x.init(Cipher.DECRYPT_MODE, clave(), new GCMParameterSpec(128, Base64.decode(t[0], 2)));
            valor = Float.parseFloat(new String(x.doFinal(Base64.decode(t[1], 2)), "UTF-8"));
            visto = s;
            return valor;
        } catch (Exception e) { return Float.MAX_VALUE; }
    }
}
