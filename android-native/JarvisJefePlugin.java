package com.jarvis.hud;

import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Huella del dedo (BiometricPrompt de Android). Solo responde si el sistema la aprueba. */
@CapacitorPlugin(name = "JarvisJefe")
public class JarvisJefePlugin extends Plugin {
    @PluginMethod public void aparato(PluginCall call) {
        String id = android.provider.Settings.Secure.getString(getContext().getContentResolver(), android.provider.Settings.Secure.ANDROID_ID);
        call.resolve(new com.getcapacitor.JSObject().put("id", id == null ? "" : id));
    }
    @PluginMethod public void cifrar(PluginCall call) {
        try { call.resolve(new com.getcapacitor.JSObject().put("texto", JarvisCifrado.cifrar(call.getString("texto", "")))); }
        catch (Exception e) { call.reject("No pude cifrar"); }
    }
    @PluginMethod public void descifrar(PluginCall call) {
        try { call.resolve(new com.getcapacitor.JSObject().put("texto", JarvisCifrado.descifrar(call.getString("texto", "")))); }
        catch (Exception e) { call.reject("No pude descifrar"); }
    }
    @PluginMethod public void huella(PluginCall call) {
        if (Build.VERSION.SDK_INT < 28) { call.reject("La huella necesita Android 9 o más"); return; }
        getActivity().runOnUiThread(() -> {
            try {
                new BiometricPrompt.Builder(getContext())
                    .setTitle("¿Señor, es usted?")
                    .setNegativeButton("Cancelar", getContext().getMainExecutor(), (d, w) -> call.reject("cancelado"))
                    .build()
                    .authenticate(new CancellationSignal(), getContext().getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                        @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { call.resolve(); }
                        @Override public void onAuthenticationError(int code, CharSequence msg) { call.reject(String.valueOf(msg)); }
                    });
            } catch (Exception e) { call.reject("No pude abrir la huella"); }
        });
    }
}
