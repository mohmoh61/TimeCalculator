package com.flighthistory;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
  private static final int PICK = 1, SAVE = 2, SHOOT = 3;
  private Uri shot;
  private WebView web;
  private ValueCallback<Uri[]> picker;
  private OutputStream backup;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    web = new WebView(this);
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setDomStorageEnabled(true);
    web.setWebViewClient(new WebViewClient());
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
        if (picker != null) picker.onReceiveValue(null);
        picker = callback;
        if (params.isCaptureEnabled()) {
          takePhoto();
          return true;
        }
        String[] accept = params.getAcceptTypes();
        boolean images = accept.length > 0 && accept[0].startsWith("image");
        Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(images ? "image/*" : "*/*");
        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
        try {
          startActivityForResult(intent, PICK);
        } catch (ActivityNotFoundException e) {
          picker.onReceiveValue(null);
          picker = null;
        }
        return true;
      }
    });
    web.addJavascriptInterface(new Bridge(), "Native");
    web.loadUrl("file:///android_asset/index.html");
    setContentView(web);
  }

  /* the camera writes straight into the gallery, so the original is kept */
  private void takePhoto() {
    try {
      shot = Photos.create(this);
      Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
      camera.putExtra(MediaStore.EXTRA_OUTPUT, shot);
      camera.setClipData(ClipData.newRawUri("", shot));
      camera.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
      startActivityForResult(camera, SHOOT);
    } catch (RuntimeException e) {
      shotDone(false);
    }
  }

  private void shotDone(boolean taken) {
    if (!taken && shot != null) getContentResolver().delete(shot, null, null);
    if (picker != null) picker.onReceiveValue(taken && shot != null ? new Uri[] {shot} : null);
    picker = null;
    shot = null;
  }

  private void askToNotify() {
    if (Build.VERSION.SDK_INT >= 33
        && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
      requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 3);
    }
  }

  @Override protected void onResume() {
    super.onResume();
    if (web != null) web.evaluateJavascript("window.appResumed&&appResumed()", null);
  }

  private void openSettings(String problem) {
    Uri app = Uri.parse("package:" + getPackageName());
    Intent page = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app);
    if (problem.equals("notify")) {
      page = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
    } else if (problem.equals("volume")) {
      page = new Intent(Settings.ACTION_SOUND_SETTINGS);
    } else if (problem.equals("full") && Build.VERSION.SDK_INT >= 34) {
      page = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, app);
    }
    try {
      startActivity(page);
    } catch (ActivityNotFoundException e) {
      startActivity(new Intent(Settings.ACTION_SETTINGS));
    }
  }

  private class Bridge {
    @JavascriptInterface public String alarmStatus() {
      return Alarms.status(MainActivity.this);
    }

    @JavascriptInterface public void fixAlarm(String problem) {
      runOnUiThread(() -> openSettings(problem));
    }

    /* The report is copied, then the company site opens in the browser to sign in and paste it. */
    @JavascriptInterface public void openCompany(String report) {
      runOnUiThread(() -> {
        getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Flight report", report));
        try {
          startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.egyptaircrew.com")));
        } catch (ActivityNotFoundException e) {
          web.evaluateJavascript("say('Could not open the browser')", null);
        }
      });
    }

    @JavascriptInterface public void shareText(String text) {
      runOnUiThread(() -> {
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("text/plain");
        send.putExtra(Intent.EXTRA_TEXT, text);
        startActivity(Intent.createChooser(send, null));
      });
    }

    @JavascriptInterface public boolean savePhoto(String base64) {
      return Photos.save(MainActivity.this, base64);
    }

    @JavascriptInterface public boolean sharePhoto(String base64) {
      if (!Photos.prepareShare(MainActivity.this, base64)) return false;
      runOnUiThread(() -> share("image/jpeg", ShareProvider.PHOTO));
      return true;
    }

    @JavascriptInterface public String alarms(String flights) {
      String next = Alarms.save(MainActivity.this, flights);
      if (!next.isEmpty()) runOnUiThread(() -> askToNotify());
      return next;
    }

    @JavascriptInterface public void testAlarm() {
      runOnUiThread(() -> askToNotify());
      Alarms.test(MainActivity.this);
    }

    /* The backup is built in the cache first, then replaces the chosen file. */
    @JavascriptInterface public void startBackup(final String name) {
      runOnUiThread(() -> {
        if (backupFile() != null) {
          web.evaluateJavascript("backupReady(" + openDraft() + ")", null);
          return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("text/plain");
        intent.putExtra(Intent.EXTRA_TITLE, name);
        try {
          startActivityForResult(intent, SAVE);
        } catch (ActivityNotFoundException e) {
          web.evaluateJavascript("backupReady(false)", null);
        }
      });
    }

    /* "Send backup": build the file in the cache, then open the share list. */
    @JavascriptInterface public boolean startSend() {
      try {
        backup = new FileOutputStream(ShareProvider.outgoing(MainActivity.this));
        return true;
      } catch (IOException e) {
        return false;
      }
    }

    @JavascriptInterface public boolean finishSend() {
      if (backup == null) return false;
      try {
        backup.close();
      } catch (IOException e) {
        return false;
      } finally {
        backup = null;
      }
      runOnUiThread(() -> share("text/plain", ShareProvider.BACKUP));
      return true;
    }

    @JavascriptInterface public boolean write(String chunk) {
      if (backup == null) return false;
      try {
        backup.write(chunk.getBytes(StandardCharsets.UTF_8));
        return true;
      } catch (IOException e) {
        return false;
      }
    }

    @JavascriptInterface public boolean finishBackup() {
      if (backup == null) return false;
      Uri target = backupFile();
      try {
        backup.close();
        if (target == null) return false;
        try (InputStream in = new FileInputStream(draft());
            OutputStream out = getContentResolver().openOutputStream(target, "wt")) {
          byte[] part = new byte[65536];
          for (int n; (n = in.read(part)) > 0; ) out.write(part, 0, n);
        }
        return true;
      } catch (IOException | RuntimeException e) {
        // the file is gone or no longer writable: ask for a place next time
        prefs().edit().remove("uri").apply();
        return false;
      } finally {
        backup = null;
        draft().delete();
      }
    }
  }

  private void share(String type, Uri uri) {
    Intent send = new Intent(Intent.ACTION_SEND);
    send.setType(type);
    send.putExtra(Intent.EXTRA_STREAM, uri);
    send.setClipData(ClipData.newRawUri("", uri));
    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    startActivity(Intent.createChooser(send, null));
  }

  private SharedPreferences prefs() {
    return getSharedPreferences("backup", MODE_PRIVATE);
  }

  private Uri backupFile() {
    String saved = prefs().getString("uri", null);
    return saved == null ? null : Uri.parse(saved);
  }

  private File draft() {
    return new File(getCacheDir(), "backup.tmp");
  }

  private boolean openDraft() {
    try {
      backup = new FileOutputStream(draft());
      return true;
    } catch (IOException e) {
      return false;
    }
  }

  @Override protected void onActivityResult(int request, int result, Intent data) {
    super.onActivityResult(request, result, data);
    if (request == SHOOT) { // the camera returns no data, only OK
      shotDone(result == RESULT_OK);
      return;
    }
    boolean ok = result == RESULT_OK && data != null;
    if (request == PICK && picker != null) {
      Uri[] uris = null;
      if (ok) {
        ClipData clip = data.getClipData();
        if (clip != null) {
          uris = new Uri[clip.getItemCount()];
          for (int i = 0; i < uris.length; i++) uris[i] = clip.getItemAt(i).getUri();
        } else if (data.getData() != null) {
          uris = new Uri[] { data.getData() };
        }
      }
      picker.onReceiveValue(uris);
      picker = null;
    } else if (request == SAVE) {
      boolean ready = false;
      if (ok && data.getData() != null) {
        Uri uri = data.getData();
        try {
          getContentResolver().takePersistableUriPermission(uri, Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (SecurityException e) {
          // this storage does not allow keeping access: it still works this time
        }
        prefs().edit().putString("uri", uri.toString()).apply();
        ready = openDraft();
      }
      web.evaluateJavascript("backupReady(" + ready + ")", null);
    }
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("goBack()", handled -> {
      if (!"true".equals(handled)) finish();
    });
  }
}
