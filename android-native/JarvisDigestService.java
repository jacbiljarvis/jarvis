package com.jarvis.hud;

import android.service.notification.NotificationListenerService;

/** Solo da acceso de lectura a las notificaciones activas; no guarda nada. */
public class JarvisDigestService extends NotificationListenerService {
    static JarvisDigestService instance;

    @Override
    public void onListenerConnected() {
        instance = this;
    }

    @Override
    public void onListenerDisconnected() {
        instance = null;
    }
}
