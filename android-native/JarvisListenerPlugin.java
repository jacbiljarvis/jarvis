package com.jarvis.hud;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.speech.SpeechRecognizer;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name = "JarvisListener", permissions = { @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "mic") })
public class JarvisListenerPlugin extends Plugin {


    void emitRms(float v) {
        JSObject n = new JSObject();
        n.put("v", v);
        notifyListeners("rms", n);
    }

    void emitHeard(String text) {
        JSObject o = new JSObject();
        o.put("text", text);
        notifyListeners("heard", o);
    }

    private android.speech.tts.TextToSpeech tts;
    private boolean ttsListo = false;
    private final java.util.Map<String, PluginCall> frases = new java.util.concurrent.ConcurrentHashMap<>();

    @Override public void load() {
        JarvisListenerService.plugin = this;
        tts = new android.speech.tts.TextToSpeech(getContext(), st -> {
            ttsListo = st == android.speech.tts.TextToSpeech.SUCCESS;
            if (!ttsListo) return;
            tts.setLanguage(new java.util.Locale("es", "ES"));
            tts.setSpeechRate(0.9f);
            tts.setPitch(0.7f);
            tts.setAudioAttributes(atributos()); // altavoz multimedia, no el auricular
        });
        tts.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { termino(id); }
            @Override public void onError(String id) { termino(id); }
            @Override public void onStop(String id, boolean cortado) { termino(id); }
        });
    }
    private int volumenPrevio = -1;
    private android.media.AudioFocusRequest foco;
    private static android.media.AudioAttributes atributos() {
        return new android.media.AudioAttributes.Builder()
            .setUsage(android.media.AudioAttributes.USAGE_MEDIA)
            .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH).build();
    }
    private android.media.AudioManager audio() {
        return (android.media.AudioManager) getContext().getSystemService(android.content.Context.AUDIO_SERVICE);
    }
    // Baja la música de otras apps y sube la voz al máximo
    private synchronized void subir() {
        android.media.AudioManager am = audio();
        if (volumenPrevio < 0) {
            volumenPrevio = am.getStreamVolume(android.media.AudioManager.STREAM_MUSIC);
            if (android.os.Build.VERSION.SDK_INT >= 26) {
                foco = new android.media.AudioFocusRequest.Builder(android.media.AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(atributos()).build();
                am.requestAudioFocus(foco);
            }
        }
        am.setStreamVolume(android.media.AudioManager.STREAM_MUSIC, am.getStreamMaxVolume(android.media.AudioManager.STREAM_MUSIC), 0);
    }
    // Al terminar devuelve la música y el volumen anterior
    private synchronized void restaurar() {
        if (volumenPrevio < 0) return;
        android.media.AudioManager am = audio();
        am.setStreamVolume(android.media.AudioManager.STREAM_MUSIC, volumenPrevio, 0);
        if (foco != null && android.os.Build.VERSION.SDK_INT >= 26) am.abandonAudioFocusRequest(foco);
        volumenPrevio = -1;
    }
    private void termino(String id) {
        PluginCall c = frases.remove(id);
        if (c != null) c.resolve();
        if (frases.isEmpty()) {
            JarvisListenerService.pausa(false);
            // espera por si viene otra oración antes de devolver el volumen
            new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> { if (frases.isEmpty()) restaurar(); }, 500);
        }
    }
    // Voz masculina si el teléfono la tiene; si no, la predeterminada del idioma
    private void elegirVoz(boolean en) {
        tts.setLanguage(en ? java.util.Locale.UK : new java.util.Locale("es", "US"));
        String[] preferidas = en ? new String[]{"en-gb-x-rjs-local", "en-gb-x-gbd-local"} : new String[]{"es-us-x-esd-local", "es-us-x-esf-local"};
        try {
            for (String nombre : preferidas)
                for (android.speech.tts.Voice v : tts.getVoices())
                    if (v.getName().equals(nombre)) { tts.setVoice(v); return; }
            // Si faltan las preferidas, cualquier voz en español que no necesite internet
            if (!en) for (android.speech.tts.Voice v : tts.getVoices())
                if (v.getLocale().getLanguage().equals("es") && !v.isNetworkConnectionRequired()) { tts.setVoice(v); return; }
        } catch (Exception ignored) { }
    }
    @PluginMethod public void hablar(PluginCall call) {
        if (!ttsListo) { call.reject("La voz de Android no está lista"); return; }
        subir();
        boolean viernes = call.getBoolean("viernes", false);
        boolean en = "en".equals(call.getString("idioma", "es"));
        elegirVoz(en);
        tts.setPitch(viernes ? 1.2f : 0.9f);
        tts.setSpeechRate(viernes ? 1.05f : 0.9f);
        android.os.Bundle op = new android.os.Bundle();
        op.putFloat(android.speech.tts.TextToSpeech.Engine.KEY_PARAM_VOLUME, JarvisListenerService.susurro ? 0.2f : 1f);
        String id = call.getCallbackId();
        frases.put(id, call);
        JarvisListenerService.pausa(true);
        String t = call.getString("text", "");
        if (t.length() > 3900) t = t.substring(0, 3900);
        if (tts.speak(t, android.speech.tts.TextToSpeech.QUEUE_ADD, op, id) != android.speech.tts.TextToSpeech.SUCCESS) termino(id);
    }
    private android.media.MediaPlayer grabacion;
    private void soltar() { if (grabacion != null) { grabacion.release(); grabacion = null; } }
    // Frase grabada dentro del APK (assets/public/voz)
    @PluginMethod public void grabada(PluginCall call) {
        try {
            soltar();
            android.content.res.AssetFileDescriptor a = getContext().getAssets().openFd("public/voz/" + call.getString("archivo", ""));
            grabacion = new android.media.MediaPlayer();
            grabacion.setAudioAttributes(atributos());
            grabacion.setDataSource(a.getFileDescriptor(), a.getStartOffset(), a.getLength());
            a.close();
            grabacion.prepare();
            if (JarvisListenerService.susurro) grabacion.setVolume(0.2f, 0.2f);
            subir();
            String id = call.getCallbackId();
            frases.put(id, call);
            JarvisListenerService.pausa(true);
            grabacion.setOnCompletionListener(m -> { soltar(); termino(id); });
            grabacion.setOnErrorListener((m, w, e) -> { soltar(); termino(id); return true; });
            grabacion.start();
        } catch (Exception e) { soltar(); call.reject("Sin grabación"); }
    }
    @PluginMethod public void callar(PluginCall call) {
        soltar();
        if (tts != null) tts.stop();
        for (String id : frases.keySet()) termino(id);
        call.resolve();
    }
    @PluginMethod public void entrenar(PluginCall call) {
        if (android.os.Build.VERSION.SDK_INT < 33) { call.reject("La huella necesita Android 13 o más"); return; }
        JarvisListenerService.faltan = 3;
        JarvisListenerService.suma = 0;
        call.resolve();
    }
    @PluginMethod public void borrarHuella(PluginCall call) {
        getContext().getSharedPreferences("jarvis_huella", 0).edit().clear().apply();
        JarvisListenerService.faltan = 0;
        call.resolve();
    }
    void emitHuella(String msg) {
        JSObject o = new JSObject();
        o.put("msg", msg);
        notifyListeners("huella", o);
    }

    void emitVoz(boolean si) {
        JSObject o = new JSObject();
        o.put("activa", si);
        notifyListeners("voz", o);
    }
    // Llaves Gemini cifradas con una clave que no sale del Android Keystore
    private javax.crypto.SecretKey boveda() throws Exception {
        java.security.KeyStore ks = java.security.KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (!ks.containsAlias("jarvis_llaves")) {
            javax.crypto.KeyGenerator g = javax.crypto.KeyGenerator.getInstance("AES", "AndroidKeyStore");
            g.init(new android.security.keystore.KeyGenParameterSpec.Builder("jarvis_llaves",
                    android.security.keystore.KeyProperties.PURPOSE_ENCRYPT | android.security.keystore.KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
            g.generateKey();
        }
        return (javax.crypto.SecretKey) ks.getKey("jarvis_llaves", null);
    }
    @PluginMethod public void borrarTodo(PluginCall call) {
        android.app.ActivityManager am = (android.app.ActivityManager) getContext().getSystemService(Context.ACTIVITY_SERVICE);
        if (am.clearApplicationUserData()) call.resolve(); else call.reject("Android no permitió borrar");
    }
    @PluginMethod public void guardarArchivo(PluginCall call) {
        if (Build.VERSION.SDK_INT < 29) { call.reject("se necesita Android 10 o más"); return; }
        try {
            android.content.ContentValues v = new android.content.ContentValues();
            v.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, call.getString("nombre", "jarvis-respaldo.json"));
            v.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, "application/json");
            Uri u = getContext().getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            try (java.io.OutputStream os = getContext().getContentResolver().openOutputStream(u)) {
                os.write(call.getString("texto", "").getBytes("UTF-8"));
            }
            call.resolve();
        } catch (Exception e) { call.reject("no se pudo escribir el archivo"); }
    }
    @PluginMethod public void guardarLlaves(PluginCall call) {
        try {
            javax.crypto.Cipher c = javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
            c.init(javax.crypto.Cipher.ENCRYPT_MODE, boveda());
            byte[] datos = c.doFinal(call.getString("json", "[]").getBytes("UTF-8"));
            getContext().getSharedPreferences("jarvis_boveda", 0).edit()
                .putString("iv", android.util.Base64.encodeToString(c.getIV(), 2))
                .putString("datos", android.util.Base64.encodeToString(datos, 2)).apply();
            call.resolve();
        } catch (Exception e) { call.reject("no se pudo cifrar"); }
    }
    @PluginMethod public void leerLlaves(PluginCall call) {
        JSObject o = new JSObject();
        o.put("json", "[]");
        SharedPreferences sp = getContext().getSharedPreferences("jarvis_boveda", 0);
        try {
            if (sp.contains("datos")) {
                javax.crypto.Cipher c = javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
                c.init(javax.crypto.Cipher.DECRYPT_MODE, boveda(), new javax.crypto.spec.GCMParameterSpec(128, android.util.Base64.decode(sp.getString("iv", ""), 2)));
                o.put("json", new String(c.doFinal(android.util.Base64.decode(sp.getString("datos", ""), 2)), "UTF-8"));
            }
        } catch (Exception e) { if (!sp.contains("datos_previo")) sp.edit().putString("iv_previo", sp.getString("iv", "")).putString("datos_previo", sp.getString("datos", "")).apply(); android.util.Log.w("JARVIS", "No pude leer la bóveda; se conservan las llaves", e); call.reject("no se pudieron leer las llaves"); return; }
        call.resolve(o);
    }

    @PluginMethod public void bloquear(PluginCall call) {
        android.content.ComponentName admin = new android.content.ComponentName(getContext(), JarvisAdmin.class);
        android.app.admin.DevicePolicyManager d = (android.app.admin.DevicePolicyManager) getContext().getSystemService(Context.DEVICE_POLICY_SERVICE);
        JSObject o = new JSObject();
        boolean activo = d.isAdminActive(admin);
        if (activo) d.lockNow();
        else getActivity().startActivity(new Intent(android.app.admin.DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN)
            .putExtra(android.app.admin.DevicePolicyManager.EXTRA_DEVICE_ADMIN, admin));
        o.put("bloqueado", activo);
        call.resolve(o);
    }

    @PluginMethod public void contacto(PluginCall call) {
        String nombre = call.getString("nombre", "");
        android.net.Uri u = android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI;
        try (android.database.Cursor c = getContext().getContentResolver().query(u,
                new String[]{"display_name", "data1"}, "display_name LIKE ?", new String[]{"%" + nombre + "%"}, "display_name")) {
            if (c == null || !c.moveToFirst()) { call.reject("no encontré a " + nombre); return; }
            JSObject o = new JSObject();
            o.put("nombre", c.getString(0));
            o.put("numero", c.getString(1).replace(" ", ""));
            call.resolve(o);
        } catch (SecurityException e) { call.reject("falta el permiso de contactos"); }
    }
    @PluginMethod public void abrir(PluginCall call) {
        String app = call.getString("app", "");
        android.content.Intent i;
        if (app.equals("camara")) i = new android.content.Intent("android.media.action.STILL_IMAGE_CAMERA");
        else if (app.equals("avion")) i = new android.content.Intent(android.provider.Settings.ACTION_AIRPLANE_MODE_SETTINGS);
        else {
            i = new android.content.Intent(android.content.Intent.ACTION_MAIN).addCategory(android.content.Intent.CATEGORY_LAUNCHER).setPackage(app);
        }
        try { getActivity().startActivity(i); call.resolve(); }
        catch (Exception e) { call.reject("esa app no está instalada"); }
    }
    @PluginMethod public void brillo(PluginCall call) {
        boolean sube = call.getBoolean("sube", true);
        getActivity().runOnUiThread(() -> {
            android.view.WindowManager.LayoutParams p = getActivity().getWindow().getAttributes();
            float n = p.screenBrightness < 0 ? 0.5f : p.screenBrightness;
            p.screenBrightness = Math.max(0.1f, Math.min(1f, n + (sube ? 0.25f : -0.25f)));
            getActivity().getWindow().setAttributes(p);
            JSObject o = new JSObject();
            o.put("nivel", Math.round(p.screenBrightness * 100));
            call.resolve(o);
        });
    }

    /** Escucha una sola frase (toque en el HUD) en es-ES y devuelve {text}. */
    @PluginMethod public void escuchar(PluginCall call) {
        if (getPermissionState("mic") != PermissionState.GRANTED) { call.reject("SIN_PERMISO"); return; }
        getContext().stopService(new Intent(getContext(), JarvisListenerService.class));
        final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
        h.postDelayed(() -> {
            try {
                if (!android.speech.SpeechRecognizer.isRecognitionAvailable(getContext())) { call.reject("SIN_RECONOCEDOR"); return; }
                final android.speech.SpeechRecognizer r = android.speech.SpeechRecognizer.createSpeechRecognizer(getContext());
                r.setRecognitionListener(new android.speech.RecognitionListener() {
                    @Override public void onResults(android.os.Bundle b) {
                        java.util.ArrayList<String> t = b.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION);
                        JSObject o = new JSObject(); o.put("text", t == null || t.isEmpty() ? "" : t.get(0));
                        r.destroy(); call.resolve(o);
                    }
                    @Override public void onError(int code) { r.destroy(); call.reject("ERROR_" + code); }
                    @Override public void onReadyForSpeech(android.os.Bundle b) { }
                    @Override public void onBeginningOfSpeech() { }
                    @Override public void onRmsChanged(float v) { JSObject n = new JSObject(); n.put("v", v); notifyListeners("rms", n); }
                    @Override public void onBufferReceived(byte[] b) { }
                    @Override public void onEndOfSpeech() { }
                    @Override public void onPartialResults(android.os.Bundle b) { }
                    @Override public void onEvent(int t, android.os.Bundle b) { }
                });
                r.startListening(new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                    .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, "es-ES"));
            } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
        }, 400);
    }

    @PluginMethod public void tieneHuella(PluginCall call) {
        JSObject o = new JSObject();
        o.put("si", JarvisCifrado.leerHuella(getContext()) > 0);
        call.resolve(o);
    }

    @PluginMethod public void start(PluginCall call) {
        if (getPermissionState("mic") != PermissionState.GRANTED) { requestPermissionForAlias("mic", call, "micResult"); return; }
        doStart(call);
    }

    @PermissionCallback private void micResult(PluginCall call) {
        if (getPermissionState("mic") == PermissionState.GRANTED) doStart(call);
        else call.reject("Permiso de micrófono denegado");
    }

    private void doStart(PluginCall call) {
        try {
            ContextCompat.startForegroundService(getContext(), new Intent(getContext(), JarvisListenerService.class));
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    /** Pide el permiso del micrófono (diálogo de Android) y responde {granted}. */
    @PluginMethod public void requestMic(PluginCall call) {
        if (getPermissionState("mic") == PermissionState.GRANTED) { JSObject o = new JSObject(); o.put("granted", true); call.resolve(o); return; }
        requestPermissionForAlias("mic", call, "micAsked");
    }

    @PermissionCallback private void micAsked(PluginCall call) {
        JSObject o = new JSObject(); o.put("granted", getPermissionState("mic") == PermissionState.GRANTED); call.resolve(o);
    }

    /** Abre Ajustes → Aplicaciones → Jarvis (cuando Android ya no deja mostrar el diálogo). */
    @PluginMethod public void openAppSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), JarvisListenerService.class));
        call.resolve();
    }

    @PluginMethod public void setAppVisible(PluginCall call) {
        JarvisListenerService.appVisible = Boolean.TRUE.equals(call.getBoolean("visible", true));
        call.resolve();
    }

    @PluginMethod public void isRunning(PluginCall call) {
        JSObject o = new JSObject();
        o.put("running", JarvisListenerService.running);
        call.resolve(o);
    }

    /** Devuelve (y borra) la marca de «escuchar una vez» que deja el widget Reactor ARC al abrir la app. Caduca a los 20 s. */
    @PluginMethod public void takeListen(PluginCall call) {
        SharedPreferences sp = getContext().getSharedPreferences("jarvis_listen", Context.MODE_PRIVATE);
        long at = sp.getLong("at", 0L);
        sp.edit().clear().apply();
        JSObject o = new JSObject();
        o.put("listen", at > 0 && System.currentTimeMillis() - at < 20000L);
        call.resolve(o);
    }

    /** Devuelve (y borra) la orden dicha con la app cerrada. */
    @PluginMethod public void getPending(PluginCall call) {
        SharedPreferences sp = getContext().getSharedPreferences("jarvis_listener", Context.MODE_PRIVATE);
        JSObject o = new JSObject();
        boolean has = sp.getBoolean("has", false);
        o.put("has", has);
        o.put("text", has ? sp.getString("text", "") : "");
        o.put("at", sp.getLong("at", 0));
        if (has) sp.edit().clear().apply();
        call.resolve(o);
    }

    /** Estado real para el panel de diagnóstico. */
    @PluginMethod public void status(PluginCall call) {
        JSObject o = new JSObject();
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        o.put("running", JarvisListenerService.running);
        o.put("mic", getPermissionState("mic") == PermissionState.GRANTED);
        o.put("recognizer", SpeechRecognizer.isRecognitionAvailable(getContext()));
        o.put("battery", Build.VERSION.SDK_INT < 23 || (pm != null && pm.isIgnoringBatteryOptimizations(getContext().getPackageName())));
        o.put("autostart", getContext().getSharedPreferences("jarvis_listener", Context.MODE_PRIVATE).getBoolean("autostart", true));
        o.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(o);
    }

    /** Pide a Android que no duerma a Jarvis para ahorrar batería. */
    @PluginMethod public void requestBatteryExemption(PluginCall call) {
        if (Build.VERSION.SDK_INT < 23) { call.resolve(); return; }
        try {
            Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod public void setAutostart(PluginCall call) {
        getContext().getSharedPreferences("jarvis_listener", Context.MODE_PRIVATE).edit().putBoolean("autostart", Boolean.TRUE.equals(call.getBoolean("enabled", true))).apply();
        call.resolve();
    }

    /** Reinicia el servicio de escucha (autoarreglo). */
    @PluginMethod public void restart(PluginCall call) {
        getContext().stopService(new Intent(getContext(), JarvisListenerService.class));
        doStart(call);
    }

    /** Recordatorio dicho por voz: se guarda aparte para que la agenda no lo borre. */
    @PluginMethod public void addVoiceReminder(PluginCall call) {
        try {
            Context c = getContext();
            if (Build.VERSION.SDK_INT >= 33 && androidx.core.content.ContextCompat.checkSelfPermission(c, "android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                androidx.core.app.ActivityCompat.requestPermissions(getActivity(), new String[]{"android.permission.POST_NOTIFICATIONS"}, 4401);
            }
            SharedPreferences sp = c.getSharedPreferences("jarvis_listener", Context.MODE_PRIVATE);
            org.json.JSONArray old = new org.json.JSONArray(sp.getString("voice_reminders", "[]")), items = new org.json.JSONArray();
            long now = System.currentTimeMillis();
            for (int i = 0; i < old.length(); i++) if (old.getJSONObject(i).optLong("at") > now) items.put(old.getJSONObject(i));
            items.put(new org.json.JSONObject().put("id", 100000 + (int) (now % 1000000)).put("at", call.getData().optLong("at"))
                .put("title", "J.A.R.V.I.S.").put("text", call.getString("text", "Recordatorio")));
            sp.edit().putString("voice_reminders", items.toString()).apply();
            JarvisReminderReceiver.arm(c);
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    /** Programa avisos que suenan aunque la app esté cerrada. items: [{id, at (ms), title, text}] */
    @PluginMethod public void scheduleReminders(PluginCall call) {
        try {
            Context c = getContext();
            if (Build.VERSION.SDK_INT >= 33 && androidx.core.content.ContextCompat.checkSelfPermission(c, "android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED && getActivity() != null) {
                androidx.core.app.ActivityCompat.requestPermissions(getActivity(), new String[]{"android.permission.POST_NOTIFICATIONS"}, 4401);
            }
            JarvisReminderReceiver.cancelAll(c);
            org.json.JSONArray items = call.getArray("items");
            if (items == null) items = new org.json.JSONArray();
            c.getSharedPreferences("jarvis_listener", Context.MODE_PRIVATE).edit().putString("reminders", items.toString()).apply();
            JarvisReminderReceiver.arm(c);
            JSObject o = new JSObject(); o.put("count", items.length()); call.resolve(o);
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }
}
