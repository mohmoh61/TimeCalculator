package com.flighthistory;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.Base64;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

/** Photos in the gallery album "Flight History" and the copy handed to other apps. */
final class Photos {
  /** A new, empty picture in the gallery; needs no storage permission. */
  static Uri create(Context c) {
    ContentValues v = new ContentValues();
    v.put(MediaStore.Images.Media.DISPLAY_NAME, "FlightHistory_" + System.currentTimeMillis() + ".jpg");
    v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
    v.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Flight History");
    return c.getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
  }

  static boolean save(Context c, String base64) {
    ContentResolver resolver = c.getContentResolver();
    Uri uri = null;
    try {
      uri = create(c);
      try (OutputStream out = resolver.openOutputStream(uri)) {
        out.write(Base64.decode(base64, Base64.DEFAULT));
      }
      return true;
    } catch (IOException | RuntimeException e) {
      if (uri != null) resolver.delete(uri, null, null);
      return false;
    }
  }

  static File shared(Context c) {
    return new File(c.getCacheDir(), "photo.jpg");
  }

  static boolean prepareShare(Context c, String base64) {
    try (OutputStream out = new FileOutputStream(shared(c))) {
      out.write(Base64.decode(base64, Base64.DEFAULT));
      return true;
    } catch (IOException | RuntimeException e) {
      return false;
    }
  }
}
