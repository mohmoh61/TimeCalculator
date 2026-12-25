package com.flighthistory;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AlarmReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context context, Intent intent) {
    String action = String.valueOf(intent.getAction());
    if (action.equals("com.flighthistory.RING")) {
      Alarms.show(context, intent.getStringExtra("title"), intent.getStringExtra("text"));
    } else if (action.equals("com.flighthistory.STOP")) {
      Alarms.stop(context);
    } else {
      Alarms.schedule(context); // phone restarted, app updated or clock changed
    }
  }
}
