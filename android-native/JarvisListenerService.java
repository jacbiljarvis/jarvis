package com.jarvis.hud;

import android.app.*;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.*;
import android.media.audiofx.*;
import java.io.OutputStream;
import android.os.*;
import android.speech.*;
import android.widget.Toast;
import java.util.ArrayList;

/** Escucha con SpeechRecognizer mientras el servicio está activo y manda cada frase a la app. */
public class JarvisListenerService extends Service implements RecognitionListener {
    static JarvisListenerPlugin plugin;
    static volatile boolean appVisible = true;
    static volatile boolean running = false;
    private SpeechRecognizer rec;
    private PowerManager.WakeLock despierto; // mantiene el procesador activo con la pantalla apagada
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable listen = this::listen;
    private final StringBuilder frase = new StringBuilder();
    private String parcial = "";
    private static final float GANANCIA = 9f; // amplificación digital
    private volatile int turno = 0;           // detiene la captura anterior
    private volatile boolean huboVoz = false;
    private ParcelFileDescriptor lectura;
    private boolean micNormal = false;        // respaldo si el teléfono no acepta audio propio
    private int fallos = 0;
    static volatile boolean susurro = false; // voz muy baja en la última frase
    private volatile int pico = 0;
    static volatile int faltan = 0;   // muestras de huella pendientes
    static float suma = 0;
    private static volatile boolean hablando = false;
    private static JarvisListenerService yo;
    private boolean saludado = false;
    private final java.util.List<Float> tonos = java.util.Collections.synchronizedList(new ArrayList<>());

    // Contadores de diagnóstico que usa JarvisPhonePlugin
    private static volatile int frasesOidas = 0, errores = 0;
    private static volatile long ultimaFrase = 0;

    static com.getcapacitor.JSObject statsJson() {
        com.getcapacitor.JSObject o = new com.getcapacitor.JSObject();
        o.put("running", running);
        o.put("heard", frasesOidas);
        o.put("errors", errores);
        o.put("lastHeardAt", ultimaFrase);
        return o;
    }

    static void resetStats(android.content.Context c) {
        frasesOidas = 0;
        errores = 0;
        ultimaFrase = 0;
    }

    // Mientras Jarvis habla no escucha; vuelve 0,5 s después
    static void pausa(boolean si) {
        hablando = si;
        JarvisListenerService s = yo;
        if (s == null) return;
        s.h.post(() -> {
            if (!si) { s.again(500); return; }
            s.h.removeCallbacks(s.listen);
            if (s.rec != null) { s.rec.destroy(); s.rec = null; }
            s.cortarAudio();
        });
    }

    // Tono de voz (Hz) por autocorrelación; 0 si no es claro
    private static float tono(short[] x, int n) {
        double e = 0, mejor = 0; int lag = 0;
        for (int i = 0; i < n; i++) e += (double) x[i] * x[i];
        if (n < 800 || e / n < 250000) return 0;
        for (int l = 40; l <= 220; l++) {
            double c = 0;
            for (int i = 0; i + l < n; i++) c += (double) x[i] * x[i + l];
            if (c > mejor) { mejor = c; lag = l; }
        }
        return mejor > 0.4 * e ? 16000f / lag : 0;
    }

    // Compara solo el tono: es un filtro básico, no una medida de seguridad
    private boolean verificar(String texto) {
        susurro = pico > 0 && pico < 2500;
        ArrayList<Float> t;
        synchronized (tonos) { t = new ArrayList<>(tonos); }
        java.util.Collections.sort(t);
        float hz = t.size() < 3 ? 0 : t.get(t.size() / 2);
        if (faltan > 0) {
            if (hz == 0 || !texto.toLowerCase().contains("jarvis")) { plugin.emitHuella("No le tomé bien. Repita."); return false; }
            suma += hz;
            if (--faltan == 0) { JarvisCifrado.guardarHuella(this, suma / 3); plugin.emitHuella("Huella guardada."); }
            else plugin.emitHuella("Muy bien. Faltan " + faltan);
            return false;
        }
        float ref = JarvisCifrado.leerHuella(this);
        if (ref == 0) return true;
        if (hz == 0 && micNormal) { plugin.emitHuella("Este teléfono no permite verificar la voz. Borrá la huella."); return false; } // sin audio propio no se puede comparar
        if (hz == 0) { plugin.emitHuella("No pude reconocer su voz, Señor. Repita una frase más larga."); return false; }
        if (Math.abs(hz - ref) / ref > 0.22f) {
            saludado = false;
            plugin.emitHuella("No reconozco su voz, Señor.");
            return false;
        }
        if (!saludado) { saludado = true; plugin.emitHuella("Bienvenido de nuevo."); }
        return true;
    }
    private final Runnable flush = () -> {
        if (frase.length() > 0 && plugin != null && verificar(frase.toString())) plugin.emitHeard(frase.toString());
        frase.setLength(0);
        tonos.clear();
        pico = 0;
    };

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        yo = this;
        try {
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) {
                getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel("jarvis_mic", "Micrófono de Jarvis", NotificationManager.IMPORTANCE_LOW));
                b = new Notification.Builder(this, "jarvis_mic");
            } else b = new Notification.Builder(this);
            Notification n = b.setSmallIcon(android.R.drawable.ic_btn_speak_now).setContentTitle("J.A.R.V.I.S. escuchando, Señor").build();
            if (Build.VERSION.SDK_INT >= 30) startForeground(71, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
            else startForeground(71, n);
            if (!SpeechRecognizer.isRecognitionAvailable(this)) { fail("Falta el reconocimiento de voz. Instale o activá la app de Google."); return START_NOT_STICKY; }
            running = true;
            if (despierto == null) {
                despierto = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "jarvis:escucha");
                despierto.setReferenceCounted(false);
                despierto.acquire();
            }
            h.removeCallbacks(listen); h.post(listen);
        } catch (Exception e) { fail("No pude abrir el micrófono: " + e.getMessage()); }
        return START_NOT_STICKY;
    }

    private void fail(String msg) { Toast.makeText(this, msg.contains("Señor") ? msg : msg.replaceAll("\\.$", "") + ", Señor.", Toast.LENGTH_LONG).show(); running = false; stopSelf(); }

    private void listen() {
        if (!running || hablando) return;
        try {
            parcial = "";
            if (rec == null) {
                rec = SpeechRecognizer.createSpeechRecognizer(this);
                rec.setRecognitionListener(this);
            }
            Intent pedido = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-ES")
                .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                // Pide esperar más antes de cortar (algunos teléfonos lo ignoran)
                
                .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 600L)
                .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 900L);
            if (Build.VERSION.SDK_INT >= 33 && !micNormal) amplificar(pedido);
            rec.startListening(pedido);
        } catch (Exception e) { fail("Error de micrófono: " + e.getMessage()); }
    }

    // Graba sin filtros, sube el volumen y se lo pasa al reconocedor (Android 13+)
    private void amplificar(Intent pedido) {
        cortarAudio();
        huboVoz = false;
        AudioRecord mic = null;
        try {
            int min = AudioRecord.getMinBufferSize(16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            mic = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, 16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, 8192));
            if (mic.getState() != AudioRecord.STATE_INITIALIZED) throw new IllegalStateException("micrófono ocupado");
            int id = mic.getAudioSessionId();
            if (NoiseSuppressor.isAvailable()) apagar(NoiseSuppressor.create(id));
            if (AcousticEchoCanceler.isAvailable()) apagar(AcousticEchoCanceler.create(id));
            if (AutomaticGainControl.isAvailable()) apagar(AutomaticGainControl.create(id));
            ParcelFileDescriptor[] tubo = ParcelFileDescriptor.createPipe();
            lectura = tubo[0];
            mic.startRecording();
            final AudioRecord m = mic;
            final int mio = turno;
            new Thread(() -> {
                short[] x = new short[1024];
                byte[] y = new byte[2048];
                try (OutputStream out = new ParcelFileDescriptor.AutoCloseOutputStream(tubo[1])) {
                    while (mio == turno) {
                        int n = m.read(x, 0, x.length);
                        if (n <= 0) break;
                        for (int k = 0; k < n; k++) {
                            if (Math.abs(x[k]) > 1200) huboVoz = true;
                            pico = Math.max(pico, Math.abs(x[k]));
                            int v = Math.max(-32768, Math.min(32767, (int) (x[k] * GANANCIA)));
                            y[2 * k] = (byte) v;
                            y[2 * k + 1] = (byte) (v >> 8);
                        }
                        float f = tono(x, n);
                        if (f > 0) tonos.add(f);
                        out.write(y, 0, 2 * n);
                    }
                } catch (Exception ignored) { }
                m.release();
            }).start();
            pedido.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE, lectura)
                .putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_CHANNEL_COUNT, 1)
                .putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_ENCODING, AudioFormat.ENCODING_PCM_16BIT)
                .putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_SAMPLING_RATE, 16000);
        } catch (Exception e) {
            if (mic != null) mic.release();
            micNormal = true;
        }
    }
    private static void apagar(AudioEffect e) { if (e != null) { e.setEnabled(false); e.release(); } }
    private void cortarAudio() {
        turno++;
        try { if (lectura != null) lectura.close(); } catch (Exception ignored) { }
        lectura = null;
    }
    // Si con audio propio falla 3 veces habiendo voz, vuelve al micrófono normal
    private void revisar(boolean entendio, boolean errorRaro) {
        if (entendio) fallos = 0;
        else if (lectura != null && (errorRaro || huboVoz) && ++fallos >= 3) micNormal = true;
        cortarAudio();
    }

    private void again(long ms) { h.removeCallbacks(listen); if (running) h.postDelayed(listen, ms); }

    // Junta los trozos y envía la frase tras 2 segundos sin voz nueva
    private void juntar(String t) {
        if (t != null && !t.isEmpty()) {
            frase.append(frase.length() > 0 ? " " : "").append(t);
            frasesOidas++;
            ultimaFrase = System.currentTimeMillis();
        }
        parcial = "";
        h.removeCallbacks(flush);
        if (frase.length() > 0) h.postDelayed(flush, 250);
    }
    private static String primero(Bundle r) {
        ArrayList<String> t = r.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return t == null || t.isEmpty() ? "" : t.get(0);
    }
    @Override public void onResults(Bundle r) { String t = primero(r); revisar(!t.isEmpty(), false); juntar(t); again(100); }
    @Override public void onPartialResults(Bundle b) {
        String t = primero(b);
        if (!t.isEmpty()) { parcial = t; h.removeCallbacks(flush); }
    }
    @Override public void onError(int code) {
        if (code != SpeechRecognizer.ERROR_NO_MATCH && code != SpeechRecognizer.ERROR_SPEECH_TIMEOUT) errores++;
        if (plugin != null) plugin.emitVoz(false);
        juntar(parcial);
        if (code == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) { fail("Falta el permiso de micrófono."); return; }
        boolean silencio = code == SpeechRecognizer.ERROR_NO_MATCH || code == SpeechRecognizer.ERROR_SPEECH_TIMEOUT;
        revisar(false, !silencio);
        if (!silencio && rec != null) { rec.destroy(); rec = null; }
        again(silencio ? 100 : 1500);
    }
    @Override public void onReadyForSpeech(Bundle b) { }
    @Override public void onBeginningOfSpeech() { h.removeCallbacks(flush); if (plugin != null) plugin.emitVoz(true); }
    @Override public void onRmsChanged(float v) { if (plugin != null) plugin.emitRms(v); }
    @Override public void onBufferReceived(byte[] b) { }
    @Override public void onEndOfSpeech() { if (plugin != null) plugin.emitVoz(false); }
    @Override public void onEvent(int t, Bundle b) { }

    @Override public void onDestroy() {
        if (despierto != null && despierto.isHeld()) despierto.release();
        despierto = null;
        yo = null; running = false; h.removeCallbacks(listen); h.removeCallbacks(flush); frase.setLength(0); cortarAudio();
        if (rec != null) { rec.destroy(); rec = null; }
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent i) { return null; }
}
