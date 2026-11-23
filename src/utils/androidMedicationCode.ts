export const ANDROID_MEDICATION_MANIFEST = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.findly.app">

    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />

    <!-- Medication Reminder Alarm & Notification Permissions -->
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <!-- Android 11+ (API 30+) visibility for Speech Recognition & Text-to-Speech services -->
    <queries>
        <intent>
            <action android:name="android.speech.RecognitionService" />
        </intent>
        <intent>
            <action android:name="android.intent.action.TTS_SERVICE" />
        </intent>
    </queries>

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="Findly"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.Findly">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:windowSoftInputMode="adjustResize"
            android:theme="@style/Theme.Findly">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Fires exact scheduled medication notifications -->
        <receiver
            android:name=".MedicationAlarmReceiver"
            android:enabled="true"
            android:exported="false" />

        <!-- Handles Mark as Taken / Remind Me Later / Dismiss buttons -->
        <receiver
            android:name=".MedicationActionReceiver"
            android:enabled="true"
            android:exported="false" />

        <!-- Re-schedules medication alarms automatically after phone restart -->
        <receiver
            android:name=".BootCompletedReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
    </application>
</manifest>`;

export const ANDROID_MEDICATION_SCHEDULER_JAVA = `package com.findly.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;

/**
 * MedicationScheduler.java
 * AIDE & Android Studio compatible exact AlarmManager scheduler for Findly.
 * Persists schedules in SharedPreferences and prevents duplicate PendingIntents.
 */
public class MedicationScheduler {
    public static final String CHANNEL_ID = "findly_medication_channel";
    private static final String PREFS_NAME = "findly_med_alarms";
    private static final String KEY_SCHEDULES = "saved_schedules_json";
    private static final String KEY_PENDING_ACTIONS = "pending_actions_json";

    public static void createNotificationChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Findly Medication Reminders",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Gentle scheduled medication reminder alerts from Findly.");
            channel.enableVibration(true);
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    public static void scheduleFromJson(Context context, String scheduleJson) {
        try {
            createNotificationChannel(context);
            JSONObject obj = new JSONObject(scheduleJson);
            String id = obj.getString("id");

            // Always cancel prior PendingIntents before scheduling to prevent duplicates
            cancelAlarmsForId(context, id);
            saveScheduleRecord(context, id, obj);

            scheduleNextOccurrencesForObject(context, obj);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static void scheduleNextOccurrencesForObject(Context context, JSONObject obj) {
        try {
            String id = obj.getString("id");
            String name = obj.getString("name");
            String instructions = obj.optString("instructions", "");
            int snoozeMinutes = obj.optInt("snoozeMinutes", 15);
            String startDate = obj.optString("startDate", "");
            String endDate = obj.optString("endDate", "");
            String freqMode = obj.optString("frequencyMode", "every_day");
            JSONArray times = obj.getJSONArray("times");
            JSONArray daysOfWeek = obj.optJSONArray("daysOfWeek");

            for (int t = 0; t < times.length(); t++) {
                String hhmm = times.getString(t);
                Calendar triggerCal = computeNextMatchingCalendar(
                    hhmm, freqMode, daysOfWeek, startDate, endDate
                );
                if (triggerCal == null) continue;

                int reqCode = Math.abs((id + "__" + hhmm).hashCode());
                Intent intent = new Intent(context, MedicationAlarmReceiver.class);
                intent.putExtra("scheduleId", id);
                intent.putExtra("medicationName", name);
                intent.putExtra("instructions", instructions);
                intent.putExtra("scheduledTime", hhmm);
                intent.putExtra("snoozeMinutes", snoozeMinutes);
                intent.putExtra("scheduleJson", obj.toString());

                PendingIntent pi = PendingIntent.getBroadcast(
                    context,
                    reqCode,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                setExactAlarm(context, triggerCal.getTimeInMillis(), pi);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static void scheduleSnoozeAlarm(
        Context context,
        String scheduleId,
        String medicationName,
        String instructions,
        String scheduledTime,
        int snoozeMinutes
    ) {
        createNotificationChannel(context);
        long triggerAt = System.currentTimeMillis() + (snoozeMinutes * 60L * 1000L);
        int reqCode = Math.abs((scheduleId + "__snooze__" + scheduledTime).hashCode());

        Intent intent = new Intent(context, MedicationAlarmReceiver.class);
        intent.putExtra("scheduleId", scheduleId);
        intent.putExtra("medicationName", medicationName);
        intent.putExtra("instructions", instructions);
        intent.putExtra("scheduledTime", scheduledTime);
        intent.putExtra("snoozeMinutes", snoozeMinutes);
        intent.putExtra("isSnooze", true);

        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            reqCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        setExactAlarm(context, triggerAt, pi);
    }

    public static void cancelAlarmsForId(Context context, String id) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            JSONObject all = new JSONObject(prefs.getString(KEY_SCHEDULES, "{}"));
            JSONObject existing = all.optJSONObject(id);
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);

            if (existing != null && am != null) {
                JSONArray times = existing.optJSONArray("times");
                if (times != null) {
                    for (int i = 0; i < times.length(); i++) {
                        String hhmm = times.getString(i);
                        int reqCode = Math.abs((id + "__" + hhmm).hashCode());
                        PendingIntent pi = PendingIntent.getBroadcast(
                            context,
                            reqCode,
                            new Intent(context, MedicationAlarmReceiver.class),
                            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                        );
                        if (pi != null) {
                            am.cancel(pi);
                            pi.cancel();
                        }
                    }
                }
            }
            all.remove(id);
            prefs.edit().putString(KEY_SCHEDULES, all.toString()).apply();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static void rescheduleAllSavedAlarms(Context context) {
        try {
            createNotificationChannel(context);
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            JSONObject all = new JSONObject(prefs.getString(KEY_SCHEDULES, "{}"));
            JSONArray keys = all.names();
            if (keys == null) return;
            for (int i = 0; i < keys.length(); i++) {
                JSONObject obj = all.optJSONObject(keys.getString(i));
                if (obj != null) {
                    scheduleNextOccurrencesForObject(context, obj);
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private static void setExactAlarm(Context context, long triggerMillis, PendingIntent pi) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMillis, pi);
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMillis, pi);
        } else {
            am.setExact(AlarmManager.RTC_WAKEUP, triggerMillis, pi);
        }
    }

    private static Calendar computeNextMatchingCalendar(
        String hhmm,
        String freqMode,
        JSONArray daysOfWeek,
        String startDate,
        String endDate
    ) {
        String[] parts = hhmm.split(":");
        int hour = Integer.parseInt(parts[0]);
        int minute = Integer.parseInt(parts[1]);

        SimpleDateFormat fmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        Calendar now = Calendar.getInstance();
        Calendar candidate = Calendar.getInstance();
        candidate.set(Calendar.HOUR_OF_DAY, hour);
        candidate.set(Calendar.MINUTE, minute);
        candidate.set(Calendar.SECOND, 0);
        candidate.set(Calendar.MILLISECOND, 0);

        if (candidate.getTimeInMillis() <= now.getTimeInMillis()) {
            candidate.add(Calendar.DAY_OF_YEAR, 1);
        }

        // Search up to 370 days ahead for next matching start/end date & weekday
        for (int i = 0; i < 370; i++) {
            String dateStr = fmt.format(candidate.getTime());
            boolean afterStart = startDate.isEmpty() || dateStr.compareTo(startDate) >= 0;
            boolean beforeEnd = endDate.isEmpty() || dateStr.compareTo(endDate) <= 0;

            if (afterStart && beforeEnd && matchesDayOfWeek(candidate, freqMode, daysOfWeek)) {
                return candidate;
            }
            candidate.add(Calendar.DAY_OF_YEAR, 1);
        }
        return null;
    }

    private static boolean matchesDayOfWeek(Calendar cal, String freqMode, JSONArray days) {
        if ("every_day".equals(freqMode) || days == null || days.length() == 0) return true;
        int dow = cal.get(Calendar.DAY_OF_WEEK);
        String key;
        switch (dow) {
            case Calendar.MONDAY: key = "mon"; break;
            case Calendar.TUESDAY: key = "tue"; break;
            case Calendar.WEDNESDAY: key = "wed"; break;
            case Calendar.THURSDAY: key = "thu"; break;
            case Calendar.FRIDAY: key = "fri"; break;
            case Calendar.SATURDAY: key = "sat"; break;
            default: key = "sun"; break;
        }
        for (int i = 0; i < days.length(); i++) {
            if (key.equals(days.optString(i))) return true;
        }
        return false;
    }

    private static void saveScheduleRecord(Context context, String id, JSONObject obj) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            JSONObject all = new JSONObject(prefs.getString(KEY_SCHEDULES, "{}"));
            all.put(id, obj);
            prefs.edit().putString(KEY_SCHEDULES, all.toString()).apply();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static void appendPendingAction(
        Context context,
        String scheduleId,
        String doseDate,
        String scheduledTime,
        String action
    ) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            JSONArray arr = new JSONArray(prefs.getString(KEY_PENDING_ACTIONS, "[]"));
            JSONObject item = new JSONObject();
            item.put("scheduleId", scheduleId);
            item.put("doseDate", doseDate);
            item.put("scheduledTime", scheduledTime);
            item.put("action", action);
            arr.put(item);
            prefs.edit().putString(KEY_PENDING_ACTIONS, arr.toString()).apply();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static String consumePendingActionsJson(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String json = prefs.getString(KEY_PENDING_ACTIONS, "[]");
        prefs.edit().putString(KEY_PENDING_ACTIONS, "[]").apply();
        return json;
    }
}`;

export const ANDROID_MEDICATION_RECEIVERS_JAVA = `// --- MedicationAlarmReceiver.java ---
package com.findly.app;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.core.app.NotificationCompat;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

public class MedicationAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        MedicationScheduler.createNotificationChannel(context);

        String scheduleId = intent.getStringExtra("scheduleId");
        String medName = intent.getStringExtra("medicationName");
        String instructions = intent.getStringExtra("instructions");
        String scheduledTime = intent.getStringExtra("scheduledTime");
        int snoozeMinutes = intent.getIntExtra("snoozeMinutes", 15);
        boolean isSnooze = intent.getBooleanExtra("isSnooze", false);
        String scheduleJson = intent.getStringExtra("scheduleJson");

        if (scheduleId == null || medName == null) return;
        String todayDate = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        int notifId = Math.abs((scheduleId + "__" + scheduledTime).hashCode());

        // Friendly time-of-day header message
        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        String greeting = hour < 12
            ? "Good morning! You have a scheduled medication reminder."
            : (hour < 17 ? "Your scheduled reminder is here."
                         : "Here's your evening medication reminder.");

        String bodyText = greeting + "\\n" + medName +
            (instructions != null && !instructions.isEmpty() ? " — " + instructions : "");

        // Tap notification opens MainActivity WITHOUT marking taken automatically
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentPi = PendingIntent.getActivity(
            context, notifId, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        PendingIntent takenPi = buildActionIntent(
            context, notifId + 1, "taken", scheduleId, medName, instructions, todayDate, scheduledTime, snoozeMinutes, notifId
        );
        PendingIntent snoozePi = buildActionIntent(
            context, notifId + 2, "snooze", scheduleId, medName, instructions, todayDate, scheduledTime, snoozeMinutes, notifId
        );
        PendingIntent dismissPi = buildActionIntent(
            context, notifId + 3, "dismiss", scheduleId, medName, instructions, todayDate, scheduledTime, snoozeMinutes, notifId
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, MedicationScheduler.CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("Findly Reminder")
            .setContentText(medName + " — Tap to review")
            .setStyle(new NotificationCompat.BigTextStyle().bigText(bodyText))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(contentPi)
            .addAction(0, "Mark as Taken", takenPi)
            .addAction(0, "Remind Me Later", snoozePi)
            .addAction(0, "Dismiss", dismissPi);

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(notifId, builder.build());
        }

        // Schedule next repeating day's exact alarm (unless this was a one-off snooze)
        if (!isSnooze && scheduleJson != null) {
            try {
                MedicationScheduler.scheduleNextOccurrencesForObject(context, new JSONObject(scheduleJson));
            } catch (Exception ignored) {}
        }
    }

    private PendingIntent buildActionIntent(
        Context context, int reqCode, String action, String scheduleId,
        String medName, String instructions, String doseDate,
        String scheduledTime, int snoozeMinutes, int notifId
    ) {
        Intent i = new Intent(context, MedicationActionReceiver.class);
        i.setAction("com.findly.ACTION_" + action.toUpperCase(Locale.US));
        i.putExtra("actionType", action);
        i.putExtra("scheduleId", scheduleId);
        i.putExtra("medicationName", medName);
        i.putExtra("instructions", instructions);
        i.putExtra("doseDate", doseDate);
        i.putExtra("scheduledTime", scheduledTime);
        i.putExtra("snoozeMinutes", snoozeMinutes);
        i.putExtra("notifId", notifId);
        return PendingIntent.getBroadcast(
            context, reqCode, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }
}

// --- MedicationActionReceiver.java ---
package com.findly.app;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class MedicationActionReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String actionType = intent.getStringExtra("actionType");
        String scheduleId = intent.getStringExtra("scheduleId");
        String medName = intent.getStringExtra("medicationName");
        String instructions = intent.getStringExtra("instructions");
        String doseDate = intent.getStringExtra("doseDate");
        String scheduledTime = intent.getStringExtra("scheduledTime");
        int snoozeMinutes = intent.getIntExtra("snoozeMinutes", 15);
        int notifId = intent.getIntExtra("notifId", 0);

        if (notifId != 0) {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(notifId);
        }

        if (scheduleId == null || actionType == null) return;

        // Save to SharedPreferences so WebView picks up Taken / Snooze / Dismiss (never auto-marks taken on dismiss)
        MedicationScheduler.appendPendingAction(context, scheduleId, doseDate, scheduledTime, actionType);

        if ("snooze".equals(actionType)) {
            MedicationScheduler.scheduleSnoozeAlarm(
                context, scheduleId, medName, instructions, scheduledTime, snoozeMinutes
            );
        }
    }
}

// --- BootCompletedReceiver.java ---
package com.findly.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class BootCompletedReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String act = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(act) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(act)) {
            MedicationScheduler.rescheduleAllSavedAlarms(context);
        }
    }
}`;

export const ANDROID_MAIN_ACTIVITY_WITH_BRIDGE_JAVA = `package com.findly.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class MainActivity extends AppCompatActivity {
    private static final int PERMISSION_REQUEST_CODE = 1001;
    private WebView webView;
    private PermissionRequest pendingWebPermissionRequest;
    private TextToSpeech textToSpeech;
    private boolean ttsReady = false;
    private SpeechRecognizer speechRecognizer;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        MedicationScheduler.createNotificationChannel(this);
        initNativeTextToSpeech();

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        }

        // Expose FindlyAndroid bridge to JavaScript (React / WebView)
        webView.addJavascriptInterface(new FindlyAndroidBridge(), "FindlyAndroid");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                syncPendingNotificationActionsToJs();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    if (hasRequiredPermissions()) {
                        request.grant(request.getResources());
                    } else {
                        pendingWebPermissionRequest = request;
                        requestAppPermissions();
                    }
                });
            }
        });

        requestAppPermissions();
        webView.loadUrl("file:///android_asset/index.html");
    }

    private void initNativeTextToSpeech() {
        textToSpeech = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                int langRes = textToSpeech.setLanguage(Locale.getDefault());
                ttsReady = (langRes != TextToSpeech.LANG_MISSING_DATA && langRes != TextToSpeech.LANG_NOT_SUPPORTED);
                if (!ttsReady) {
                    ttsReady = textToSpeech.setLanguage(Locale.US) >= TextToSpeech.LANG_AVAILABLE;
                }
                textToSpeech.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override
                    public void onStart(String utteranceId) {
                        evalJs("if (window.__findlyOnTtsStart) { window.__findlyOnTtsStart(" + JSONObject.quote(utteranceId != null ? utteranceId : "") + "); }");
                    }

                    @Override
                    public void onDone(String utteranceId) {
                        evalJs("if (window.__findlyOnTtsDone) { window.__findlyOnTtsDone(" + JSONObject.quote(utteranceId != null ? utteranceId : "") + "); }");
                    }

                    @Override
                    public void onError(String utteranceId) {
                        evalJs("if (window.__findlyOnTtsError) { window.__findlyOnTtsError(" + JSONObject.quote(utteranceId != null ? utteranceId : "") + ", " + JSONObject.quote("Android speech playback could not complete.") + "); }");
                    }

                    @Override
                    public void onError(String utteranceId, int errorCode) {
                        evalJs("if (window.__findlyOnTtsError) { window.__findlyOnTtsError(" + JSONObject.quote(utteranceId != null ? utteranceId : "") + ", " + JSONObject.quote("Android speech playback error (code " + errorCode + ").") + "); }");
                    }
                });
            } else {
                ttsReady = false;
            }
        });
    }

    private void evalJs(final String script) {
        if (webView == null) return;
        webView.post(() -> webView.evaluateJavascript(script, null));
    }

    @Override
    protected void onResume() {
        super.onResume();
        syncPendingNotificationActionsToJs();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (speechRecognizer != null) {
            try {
                speechRecognizer.cancel();
            } catch (Exception ignored) {}
        }
        if (textToSpeech != null) {
            try {
                textToSpeech.stop();
            } catch (Exception ignored) {}
        }
    }

    @Override
    protected void onDestroy() {
        if (speechRecognizer != null) {
            try {
                speechRecognizer.destroy();
            } catch (Exception ignored) {}
            speechRecognizer = null;
        }
        if (textToSpeech != null) {
            try {
                textToSpeech.stop();
                textToSpeech.shutdown();
            } catch (Exception ignored) {}
            textToSpeech = null;
        }
        super.onDestroy();
    }

    private void syncPendingNotificationActionsToJs() {
        evalJs("if (window.dispatchEvent) { window.dispatchEvent(new Event('findly-sync-med-actions')); }");
    }

    public class FindlyAndroidBridge {
        @JavascriptInterface
        public void scheduleMedicationReminder(String scheduleJson) {
            MedicationScheduler.scheduleFromJson(MainActivity.this, scheduleJson);
        }

        @JavascriptInterface
        public void cancelMedicationAlarms(String reminderId) {
            MedicationScheduler.cancelAlarmsForId(MainActivity.this, reminderId);
        }

        @JavascriptInterface
        public void snoozeMedicationReminder(String snoozeJson) {
            try {
                JSONObject o = new JSONObject(snoozeJson);
                MedicationScheduler.scheduleSnoozeAlarm(
                    MainActivity.this,
                    o.getString("id"),
                    o.getString("name"),
                    o.optString("instructions", ""),
                    o.getString("scheduledTime"),
                    o.optInt("snoozeMinutes", 15)
                );
            } catch (Exception e) {
                e.printStackTrace();
            }
        }

        @JavascriptInterface
        public String consumePendingMedicationActions() {
            return MedicationScheduler.consumePendingActionsJson(MainActivity.this);
        }

        @JavascriptInterface
        public boolean isNativeSchedulerReady() {
            return true;
        }

        @JavascriptInterface
        public boolean isTtsAvailable() {
            return ttsReady && textToSpeech != null;
        }

        @JavascriptInterface
        public void speakText(final String text, final String langTag, final float rate, final float pitch, final String utteranceId) {
            runOnUiThread(() -> {
                if (!ttsReady || textToSpeech == null) {
                    evalJs("if (window.__findlyOnTtsError) { window.__findlyOnTtsError(" + JSONObject.quote(utteranceId) + ", " + JSONObject.quote("Text-to-Speech engine is unavailable on this Android device.") + "); }");
                    return;
                }
                try {
                    if (langTag != null && !langTag.isEmpty() && Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                        Locale loc = Locale.forLanguageTag(langTag);
                        if (textToSpeech.isLanguageAvailable(loc) >= TextToSpeech.LANG_AVAILABLE) {
                            textToSpeech.setLanguage(loc);
                        }
                    }
                    textToSpeech.setSpeechRate(Math.max(0.7f, Math.min(1.3f, rate)));
                    textToSpeech.setPitch(Math.max(0.8f, Math.min(1.2f, pitch)));
                    Bundle params = new Bundle();
                    params.putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId);
                    textToSpeech.speak(text, TextToSpeech.QUEUE_FLUSH, params, utteranceId);
                } catch (Exception e) {
                    evalJs("if (window.__findlyOnTtsError) { window.__findlyOnTtsError(" + JSONObject.quote(utteranceId) + ", " + JSONObject.quote("Could not start speaker playback on this device.") + "); }");
                }
            });
        }

        @JavascriptInterface
        public void stopSpeaking() {
            runOnUiThread(() -> {
                if (textToSpeech != null) {
                    try {
                        textToSpeech.stop();
                    } catch (Exception ignored) {}
                }
            });
        }

        @JavascriptInterface
        public boolean isSpeechRecognitionAvailable() {
            return SpeechRecognizer.isRecognitionAvailable(MainActivity.this);
        }

        @JavascriptInterface
        public void startSpeechRecognition(final String langTag) {
            runOnUiThread(() -> {
                if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO)
                        != PackageManager.PERMISSION_GRANTED) {
                    requestAppPermissions();
                    evalJs("if (window.__findlyOnSpeechError) { window.__findlyOnSpeechError('permission-denied', " + JSONObject.quote("Microphone permission is required for voice input. Please allow it and tap again.") + "); }");
                    return;
                }
                if (!SpeechRecognizer.isRecognitionAvailable(MainActivity.this)) {
                    evalJs("if (window.__findlyOnSpeechError) { window.__findlyOnSpeechError('unavailable', " + JSONObject.quote("Android Speech Recognition service is not available on this device.") + "); }");
                    return;
                }

                try {
                    if (speechRecognizer != null) {
                        speechRecognizer.cancel();
                        speechRecognizer.destroy();
                    }
                    speechRecognizer = SpeechRecognizer.createSpeechRecognizer(MainActivity.this);
                    speechRecognizer.setRecognitionListener(new RecognitionListener() {
                        @Override
                        public void onReadyForSpeech(Bundle params) {
                            evalJs("if (window.__findlyOnSpeechReady) { window.__findlyOnSpeechReady(); }");
                        }

                        @Override
                        public void onBeginningOfSpeech() {}

                        @Override
                        public void onRmsChanged(float rmsdB) {}

                        @Override
                        public void onBufferReceived(byte[] buffer) {}

                        @Override
                        public void onEndOfSpeech() {}

                        @Override
                        public void onError(int error) {
                            String code = "unknown";
                            String msg = "Could not recognize speech clearly. Please try again.";
                            if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                                code = "permission-denied";
                                msg = "Microphone permission was denied.";
                            } else if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                                code = "no-speech";
                                msg = "No speech was detected. Tap the microphone and speak clearly.";
                            } else if (error == SpeechRecognizer.ERROR_AUDIO) {
                                code = "audio-capture";
                                msg = "Microphone audio error. Please check your device mic.";
                            } else if (error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                                code = "network";
                                msg = "Speech recognition needs a stable network connection right now.";
                            }
                            evalJs("if (window.__findlyOnSpeechError) { window.__findlyOnSpeechError(" + JSONObject.quote(code) + ", " + JSONObject.quote(msg) + "); }");
                        }

                        @Override
                        public void onResults(Bundle results) {
                            ArrayList<String> matches = results != null
                                ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                : null;
                            String best = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                            evalJs("if (window.__findlyOnSpeechResult) { window.__findlyOnSpeechResult(" + JSONObject.quote(best) + "); }");
                        }

                        @Override
                        public void onPartialResults(Bundle partialResults) {
                            ArrayList<String> matches = partialResults != null
                                ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                : null;
                            String partial = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                            if (!partial.isEmpty()) {
                                evalJs("if (window.__findlyOnSpeechInterim) { window.__findlyOnSpeechInterim(" + JSONObject.quote(partial) + "); }");
                            }
                        }

                        @Override
                        public void onEvent(int eventType, Bundle params) {}
                    });

                    Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, (langTag != null && !langTag.isEmpty()) ? langTag : Locale.getDefault().toLanguageTag());
                    intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                    intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                    speechRecognizer.startListening(intent);
                } catch (Exception e) {
                    evalJs("if (window.__findlyOnSpeechError) { window.__findlyOnSpeechError('unavailable', " + JSONObject.quote("Could not start Android Speech Recognition.") + "); }");
                }
            });
        }

        @JavascriptInterface
        public void stopSpeechRecognition() {
            runOnUiThread(() -> {
                if (speechRecognizer != null) {
                    try {
                        speechRecognizer.stopListening();
                    } catch (Exception ignored) {}
                }
            });
        }

        @JavascriptInterface
        public void setSystemBarAppearance(final boolean isDarkTheme, final String bgHex) {
            runOnUiThread(() -> {
                try {
                    int parsedColor = Color.parseColor(bgHex);
                    getWindow().setStatusBarColor(parsedColor);
                    getWindow().setNavigationBarColor(parsedColor);
                    WindowInsetsControllerCompat controller =
                        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
                    if (controller != null) {
                        controller.setAppearanceLightStatusBars(!isDarkTheme);
                        controller.setAppearanceLightNavigationBars(!isDarkTheme);
                    }
                } catch (Exception ignored) {
                }
            });
        }
    }

    private boolean hasRequiredPermissions() {
        boolean audio = ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                == PackageManager.PERMISSION_GRANTED;
        boolean camera = ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA)
                == PackageManager.PERMISSION_GRANTED;
        boolean notif = Build.VERSION.SDK_INT < 33 ||
                ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                        == PackageManager.PERMISSION_GRANTED;
        return audio && camera && notif;
    }

    private void requestAppPermissions() {
        List<String> needed = new ArrayList<>();
        needed.add(Manifest.permission.RECORD_AUDIO);
        needed.add(Manifest.permission.CAMERA);
        if (Build.VERSION.SDK_INT >= 33) {
            needed.add(Manifest.permission.POST_NOTIFICATIONS);
        }
        ActivityCompat.requestPermissions(
            this,
            needed.toArray(new String[0]),
            PERMISSION_REQUEST_CODE
        );
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == PERMISSION_REQUEST_CODE && pendingWebPermissionRequest != null) {
            if (hasRequiredPermissions()) {
                pendingWebPermissionRequest.grant(pendingWebPermissionRequest.getResources());
            } else {
                pendingWebPermissionRequest.deny();
            }
            pendingWebPermissionRequest = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}`;
