package com.agape.ourbook;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class AgapeNotificationService extends Service {
    public static final String PREFS_NAME = "agape_notif_prefs";
    public static volatile boolean isRunning = false;

    private static final String CHANNEL_PINNED = "agape_pinned";
    private static final String CHANNEL_ALERTS = "agape_alerts";
    private static final int PINNED_NOTIF_ID = 1001;

    private ScheduledExecutorService scheduler;
    private int alertNotifId = 2000;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannels();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        isRunning = true;
        Notification pinned = buildPinnedNotification();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(PINNED_NOTIF_ID, pinned, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        } else {
            startForeground(PINNED_NOTIF_ID, pinned);
        }

        if (scheduler == null || scheduler.isShutdown()) {
            scheduler = Executors.newSingleThreadScheduledExecutor();
            scheduler.scheduleWithFixedDelay(this::pollNotifications, 2, 10, TimeUnit.SECONDS);
        }

        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        isRunning = false;
        if (scheduler != null) {
            scheduler.shutdownNow();
            scheduler = null;
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void createNotificationChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null) return;

        NotificationChannel pinnedChannel = new NotificationChannel(
                CHANNEL_PINNED,
                "Agape Pinned Status",
                NotificationManager.IMPORTANCE_LOW
        );
        pinnedChannel.setDescription("Keeps Agape pinned in your notification shade for instant alerts");
        pinnedChannel.setShowBadge(false);
        nm.createNotificationChannel(pinnedChannel);

        NotificationChannel alertsChannel = new NotificationChannel(
                CHANNEL_ALERTS,
                "Agape Partner Alerts",
                NotificationManager.IMPORTANCE_HIGH
        );
        alertsChannel.setDescription("Instant messages, posts, reels, and Love Pings");
        alertsChannel.enableVibration(true);
        nm.createNotificationChannel(alertsChannel);
    }

    private PendingIntent createOpenAppIntent() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(this, 0, openIntent, flags);
    }

    private Notification buildPinnedNotification() {
        return new NotificationCompat.Builder(this, CHANNEL_PINNED)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("Agape ❤️")
                .setContentText("متصل · اضغط لفتح كتابنا")
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setContentIntent(createOpenAppIntent())
                .build();
    }

    private void showAlertNotification(String messageText) {
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null) return;

        Notification alert = new NotificationCompat.Builder(this, CHANNEL_ALERTS)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("Agape ❤️")
                .setContentText(messageText)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(messageText))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setAutoCancel(true)
                .setContentIntent(createOpenAppIntent())
                .build();

        nm.notify(alertNotifId++, alert);
    }

    private void pollNotifications() {
        try {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            String supabaseUrl = prefs.getString("supabaseUrl", null);
            String anonKey = prefs.getString("supabaseAnonKey", null);
            String accessToken = prefs.getString("accessToken", null);
            String refreshToken = prefs.getString("refreshToken", null);
            String userId = prefs.getString("userId", null);
            String lastSeen = prefs.getString("lastSeen", null);

            if (supabaseUrl == null || anonKey == null || accessToken == null || userId == null || lastSeen == null) {
                return;
            }

            String encodedLastSeen = URLEncoder.encode(lastSeen, "UTF-8");
            String endpoint = supabaseUrl
                    + "/rest/v1/love_ping_logs?recipient_id=eq." + userId
                    + "&created_at=gt." + encodedLastSeen
                    + "&order=created_at.asc&limit=10";

            int status = fetchAndProcess(endpoint, anonKey, accessToken, prefs);
            if (status == 401 && refreshToken != null) {
                String newToken = refreshSession(supabaseUrl, anonKey, refreshToken, prefs);
                if (newToken != null) {
                    fetchAndProcess(endpoint, anonKey, newToken, prefs);
                }
            }
        } catch (Exception ignored) {
            // Retry on next scheduled tick
        }
    }

    private int fetchAndProcess(String endpoint, String anonKey, String accessToken, SharedPreferences prefs) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(endpoint).openConnection();
        conn.setRequestMethod("GET");
        conn.setConnectTimeout(8000);
        conn.setReadTimeout(8000);
        conn.setRequestProperty("apikey", anonKey);
        conn.setRequestProperty("Authorization", "Bearer " + accessToken);

        int code = conn.getResponseCode();
        if (code != 200) {
            conn.disconnect();
            return code;
        }

        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
        }
        conn.disconnect();

        JSONArray rows = new JSONArray(sb.toString());
        String latestTimestamp = null;
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.getJSONObject(i);
            String msg = row.optString("message_text", "New update in Agape ❤️");
            String createdAt = row.optString("created_at", "");
            showAlertNotification(msg);
            if (!createdAt.isEmpty()) {
                latestTimestamp = createdAt;
            }
        }

        if (latestTimestamp != null) {
            prefs.edit().putString("lastSeen", latestTimestamp).apply();
        }
        return code;
    }

    private String refreshSession(String supabaseUrl, String anonKey, String refreshToken, SharedPreferences prefs) {
        try {
            URL url = new URL(supabaseUrl + "/auth/v1/token?grant_type=refresh_token");
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setDoOutput(true);
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);
            conn.setRequestProperty("apikey", anonKey);
            conn.setRequestProperty("Content-Type", "application/json");

            JSONObject body = new JSONObject();
            body.put("refresh_token", refreshToken);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(body.toString().getBytes(StandardCharsets.UTF_8));
            }

            if (conn.getResponseCode() != 200) {
                conn.disconnect();
                return null;
            }

            StringBuilder sb = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
            }
            conn.disconnect();

            JSONObject json = new JSONObject(sb.toString());
            String newAccess = json.optString("access_token", "");
            String newRefresh = json.optString("refresh_token", refreshToken);
            if (!newAccess.isEmpty()) {
                prefs.edit()
                        .putString("accessToken", newAccess)
                        .putString("refreshToken", newRefresh)
                        .apply();
                return newAccess;
            }
        } catch (Exception ignored) {
        }
        return null;
    }
}
