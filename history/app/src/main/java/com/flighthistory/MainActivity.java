package com.flighthistory;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
  private static final int PICK = 1, SAVE = 2;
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

  private void askToNotify() {
    if (Build.VERSION.SDK_INT >= 33
        && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
      requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 3);
    }
  }

  private class Bridge {
    @JavascriptInterface public String alarms(String flights) {
      String next = Alarms.save(MainActivity.this, flights);
      if (!next.isEmpty()) runOnUiThread(() -> askToNotify());
      return next;
    }

    @JavascriptInterface public void testAlarm() {
      runOnUiThread(() -> askToNotify());
      Alarms.test(MainActivity.this);
    }

    @JavascriptInterface public void startBackup(final String name) {
      runOnUiThread(() -> {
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
      try {
        backup.close();
        return true;
      } catch (IOException e) {
        return false;
      } finally {
        backup = null;
      }
    }
  }

  @Override protected void onActivityResult(int request, int result, Intent data) {
    super.onActivityResult(request, result, data);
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
        try {
          backup = getContentResolver().openOutputStream(data.getData(), "wt");
          ready = backup != null;
        } catch (IOException e) {
          ready = false;
        }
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
