package com.jarvis.hud;

import android.app.Notification;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;

/** Notificaciones / correo y dictado en el propio teléfono (Jarvis V14). */
@CapacitorPlugin(name = "JarvisV14")
public class JarvisV14Plugin extends Plugin {
    private SpeechRecognizer recognizer;
    private PluginCall pending;

    private static boolean isMail(String pkg) {
        return pkg.equals("com.google.android.gm") || pkg.equals("com.microsoft.office.outlook")
            || pkg.equals("com.yahoo.mobile.client.android.mail") || pkg.equals("com.samsung.android.email.provider");
    }

    private boolean notificationsEnabled() {
        String on = Settings.Secure.getString(getContext().getContentResolver(), "enabled_notification_listeners");
        String me = new ComponentName(getContext(), JarvisDigestService.class).flattenToString();
        return on != null && (":" + on + ":").contains(":" + me + ":");
    }

    @PluginMethod
    public void notifications(PluginCall call) {
        try {
            JSObject ret = new JSObject();
            boolean enabled = JarvisNotificationService.captureOn(getContext()) && notificationsEnabled() && JarvisDigestService.instance != null;
            ret.put("enabled", enabled);
            JSArray items = new JSArray();
            if (enabled) {
                boolean mail = Boolean.TRUE.equals(call.getBoolean("mail", false));
                PackageManager pm = getContext().getPackageManager();
                for (StatusBarNotification s : JarvisDigestService.instance.getActiveNotifications()) {
                    String pkg = s.getPackageName();
                    Notification n = s.getNotification();
                    if (pkg.equals(getContext().getPackageName()) || s.isOngoing() || (mail && !isMail(pkg))) continue;
                    if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) continue;
                    Bundle e = n.extras;
                    CharSequence title = e.getCharSequence(Notification.EXTRA_TITLE);
                    CharSequence body = e.getCharSequence(Notification.EXTRA_TEXT);
                    if (title == null && body == null) continue;
                    String app = pkg;
                    try {
                        app = pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString();
                    } catch (Exception ignored) { }
                    JSObject o = new JSObject();
                    o.put("app", app);
                    o.put("pkg", pkg);
                    o.put("title", title == null ? "" : title.toString());
                    o.put("text", body == null ? "" : body.toString());
                    items.put(o);
                }
            }
            ret.put("items", items);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    /** Abre la app que mandó una notificación. */
    @PluginMethod
    public void openSource(PluginCall call) {
        try {
            Intent i = getContext().getPackageManager().getLaunchIntentForPackage(call.getString("pkg", ""));
            if (i != null) {
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
            }
            JSObject ret = new JSObject();
            ret.put("opened", i != null);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    private void openSettings(PluginCall call, String action) {
        try {
            Intent i = new Intent(action);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void openNotificationAccess(PluginCall call) {
        openSettings(call, Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
    }

    @PluginMethod
    public void openVoiceSettings(PluginCall call) {
        openSettings(call, Settings.ACTION_VOICE_INPUT_SETTINGS);
    }

    @PluginMethod
    public void dictate(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                if (pending != null) {
                    call.reject("Ya estoy escuchando");
                    return;
                }
                if (Build.VERSION.SDK_INT >= 33 && SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext())) {
                    recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext());
                } else {
                    recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                }
                pending = call;
                recognizer.setRecognitionListener(new RecognitionListener() {
                    @Override public void onResults(Bundle r) {
                        ArrayList<String> list = r.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        finish(list == null || list.isEmpty() ? null : list.get(0), "No le escuché.");
                    }
                    @Override public void onError(int code) {
                        String msg = code == SpeechRecognizer.ERROR_RECOGNIZER_BUSY ? "El micrófono está ocupado. Apague la escucha continua y pruebe otra vez."
                            : code == SpeechRecognizer.ERROR_NO_MATCH || code == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ? "No le escuché."
                            : "No pude dictar sin internet (error " + code + "). Descargue el español sin conexión.";
                        finish(null, msg);
                    }
                    @Override public void onReadyForSpeech(Bundle p) { }
                    @Override public void onBeginningOfSpeech() { }
                    @Override public void onRmsChanged(float v) { }
                    @Override public void onBufferReceived(byte[] b) { }
                    @Override public void onEndOfSpeech() { }
                    @Override public void onPartialResults(Bundle b) { }
                    @Override public void onEvent(int t, Bundle b) { }
                });
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-US");
                i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
                recognizer.startListening(i);
            } catch (Exception e) {
                pending = null;
                call.reject("No pude iniciar el dictado. " + e.getMessage());
            }
        });
    }

    private void finish(String text, String error) {
        PluginCall call = pending;
        pending = null;
        if (recognizer != null) {
            recognizer.destroy();
            recognizer = null;
        }
        if (call == null) return;
        if (text == null) {
            call.reject(error);
        } else {
            JSObject o = new JSObject();
            o.put("text", text);
            call.resolve(o);
        }
    }
}
