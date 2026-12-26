package com.flighthistory;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.os.Build;
import android.os.PowerManager;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Rings before each departure from Cairo, by the time the user chose (3:40 unless changed). */
final class Alarms {
  private static final int BEFORE = 3 * 60 + 40; // minutes
  private static final String CHANNEL = "flight-alarm-2";
  private static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
  private static final int MAX = 60, TEST = 1000;
  static final int NOTE = 1;

  private static SharedPreferences prefs(Context c) {
    return c.getSharedPreferences("alarms", Context.MODE_PRIVATE);
  }

  /** Departure times are Cairo time, whatever zone the phone is in. */
  private static SimpleDateFormat cairo(String pattern) {
    SimpleDateFormat f = new SimpleDateFormat(pattern, Locale.US);
    f.setTimeZone(TimeZone.getTimeZone("Africa/Cairo"));
    return f;
  }

  private static PendingIntent ring(Context c, int code, String title, String text) {
    Intent i = new Intent(c, AlarmReceiver.class).setAction("com.flighthistory.RING")
        .putExtra("title", title).putExtra("text", text);
    return PendingIntent.getBroadcast(c, code, i, FLAGS);
  }

  private static void set(Context c, long at, PendingIntent ring) {
    PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), FLAGS);
    c.getSystemService(AlarmManager.class).setAlarmClock(new AlarmManager.AlarmClockInfo(at, open), ring);
  }

  /** Saves the flight list and schedules it; returns the next alarm time, or "". */
  static String save(Context c, String flights) {
    prefs(c).edit().putString("flights", flights).apply();
    return schedule(c);
  }

  static synchronized String schedule(Context c) {
    AlarmManager manager = c.getSystemService(AlarmManager.class);
    for (int i = 0; i < MAX; i++) manager.cancel(ring(c, i, "", ""));
    long now = System.currentTimeMillis(), next = 0;
    int count = 0;
    try {
      JSONArray list = new JSONArray(prefs(c).getString("flights", "[]"));
      for (int i = 0; i < list.length() && count < MAX; i++) {
        JSONObject f = list.getJSONObject(i);
        try {
          long at = cairo("yyyy-MM-dd HH:mm").parse(f.getString("date") + " " + f.getString("std")).getTime() - f.optInt("before", BEFORE) * 60000L;
          if (at <= now) continue;
          set(c, at, ring(c, count++, f.getString("no") + "  " + f.getString("name"), "Departure " + f.getString("std")));
          if (next == 0 || at < next) next = at;
        } catch (ParseException | SecurityException e) {
          // unreadable time, or exact alarms turned off: skip this flight
        }
      }
    } catch (JSONException e) {
      return "";
    }
    return next == 0 ? "" : cairo("dd/MM HH:mm").format(new Date(next));
  }

  static void test(Context c) {
    set(c, System.currentTimeMillis() + 10000, ring(c, TEST, "Test alarm", "Flight History"));
  }

  /** What could stop the alarm on this phone, for the warning in the app. */
  static String status(Context c) {
    NotificationManager notes = c.getSystemService(NotificationManager.class);
    NotificationChannel channel = notes.getNotificationChannel(CHANNEL);
    boolean notify = notes.areNotificationsEnabled()
        && (channel == null || channel.getImportance() >= NotificationManager.IMPORTANCE_HIGH);
    boolean exact = Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    boolean full = Build.VERSION.SDK_INT < 34 || notes.canUseFullScreenIntent();
    boolean volume = c.getSystemService(AudioManager.class).getStreamVolume(AudioManager.STREAM_ALARM) > 0;
    boolean battery = c.getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(c.getPackageName());
    long rang = prefs(c).getLong("rang", 0);
    try {
      return new JSONObject().put("notify", notify).put("exact", exact).put("full", full).put("battery", battery).put("volume", volume)
          .put("xiaomi", Build.MANUFACTURER.equalsIgnoreCase("Xiaomi"))
          .put("rang", rang == 0 ? "" : cairo("dd/MM HH:mm").format(new Date(rang))).toString();
    } catch (JSONException e) {
      return "{}";
    }
  }

  /** Starts the service that plays the alarm itself, so muted notifications cannot silence it. */
  static void show(Context c, String title, String text) {
    prefs(c).edit().putLong("rang", System.currentTimeMillis()).apply();
    Intent play = new Intent(c, AlarmService.class).putExtra("title", title).putExtra("text", text);
    try {
      c.startForegroundService(play);
    } catch (RuntimeException e) {
      c.getSystemService(NotificationManager.class).notify(NOTE, notification(c, title, text));
    }
  }

  static Notification notification(Context c, String title, String text) {
    NotificationManager manager = c.getSystemService(NotificationManager.class);
    manager.deleteNotificationChannel("flight-alarm");
    NotificationChannel channel = new NotificationChannel(CHANNEL, "Flight alarm", NotificationManager.IMPORTANCE_HIGH);
    channel.setSound(null, null); // AlarmService makes the noise
    manager.createNotificationChannel(channel);

    Intent screen = new Intent(c, AlarmActivity.class).putExtra("title", title).putExtra("text", text)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    PendingIntent full = PendingIntent.getActivity(c, 1, screen, FLAGS);
    PendingIntent stop = PendingIntent.getBroadcast(c, 2,
        new Intent(c, AlarmReceiver.class).setAction("com.flighthistory.STOP"), FLAGS);
    return new Notification.Builder(c, CHANNEL)
        .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
        .setContentTitle(title).setContentText(text)
        .setCategory(Notification.CATEGORY_ALARM)
        .setVisibility(Notification.VISIBILITY_PUBLIC)
        .setContentIntent(full).setFullScreenIntent(full, true)
        .setDeleteIntent(stop)
        .addAction(new Notification.Action.Builder(null, "Stop", stop).build())
        .build();
  }

  static void stop(Context c) {
    c.stopService(new Intent(c, AlarmService.class));
    c.getSystemService(NotificationManager.class).cancel(NOTE);
  }
}
