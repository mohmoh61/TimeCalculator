package com.flighthistory;

import android.app.Service;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import java.io.IOException;

/** Plays the alarm sound and vibrates until stopped, at most ten minutes. */
public class AlarmService extends Service {
  private final Handler timer = new Handler(Looper.getMainLooper());
  private MediaPlayer player;

  @Override public IBinder onBind(Intent intent) { return null; }

  @Override public int onStartCommand(Intent intent, int flags, int id) {
    String title = intent == null ? "Flight alarm" : intent.getStringExtra("title");
    String text = intent == null ? "" : intent.getStringExtra("text");
    startForeground(Alarms.NOTE, Alarms.notification(this, title, text));
    silence();
    for (int type : new int[] {RingtoneManager.TYPE_ALARM, RingtoneManager.TYPE_RINGTONE, RingtoneManager.TYPE_NOTIFICATION}) {
      if (play(RingtoneManager.getDefaultUri(type))) break;
    }
    getSystemService(Vibrator.class).vibrate(VibrationEffect.createWaveform(new long[] {0, 800, 600}, 0),
        new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
    timer.removeCallbacksAndMessages(null);
    timer.postDelayed(this::stopSelf, 10 * 60000L);
    return START_NOT_STICKY;
  }

  private boolean play(Uri sound) {
    if (sound == null) return false;
    MediaPlayer next = new MediaPlayer();
    try {
      next.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
      next.setDataSource(this, sound);
      next.setLooping(true);
      next.prepare();
      next.start();
      player = next;
      return true;
    } catch (IOException | RuntimeException e) {
      next.release();
      return false;
    }
  }

  private void silence() {
    if (player != null) player.release();
    player = null;
    getSystemService(Vibrator.class).cancel();
  }

  @Override public void onDestroy() {
    timer.removeCallbacksAndMessages(null);
    silence();
    super.onDestroy();
  }
}
