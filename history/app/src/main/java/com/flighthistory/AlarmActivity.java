package com.flighthistory;

import android.app.Activity;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Shown over the lock screen while the alarm rings. */
public class AlarmActivity extends Activity {
  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    setShowWhenLocked(true);
    setTurnScreenOn(true);
    LinearLayout box = new LinearLayout(this);
    box.setOrientation(LinearLayout.VERTICAL);
    box.setGravity(Gravity.CENTER);
    box.setPadding(48, 48, 48, 48);
    box.addView(line(getIntent().getStringExtra("title"), 28));
    box.addView(line(getIntent().getStringExtra("text"), 22));
    Button stop = new Button(this);
    stop.setText("STOP");
    stop.setTextSize(28);
    stop.setOnClickListener(v -> {
      Alarms.stop(this);
      finish();
    });
    box.addView(stop, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 260));
    setContentView(box);
  }

  private TextView line(String text, int size) {
    TextView view = new TextView(this);
    view.setText(text);
    view.setTextSize(size);
    view.setGravity(Gravity.CENTER);
    view.setPadding(0, 0, 0, 40);
    return view;
  }
}
