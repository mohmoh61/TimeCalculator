package com.flighthistory;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Lets the app chosen in "Share" read the photo or backup being sent, and nothing else. */
public class ShareProvider extends ContentProvider {
  static final Uri PHOTO = Uri.parse("content://com.flighthistory.share/photo.jpg");

  static final String BACKUP_NAME = "FlightHistory-backup.txt";
  static final Uri BACKUP = Uri.parse("content://com.flighthistory.share/" + BACKUP_NAME);

  @Override public boolean onCreate() { return true; }
  @Override public String getType(Uri uri) { return BACKUP.equals(uri) ? "text/plain" : "image/jpeg"; }

  static File outgoing(Context c) {
    return new File(c.getCacheDir(), BACKUP_NAME);
  }

  private File file(Uri uri) throws FileNotFoundException {
    if (BACKUP.equals(uri)) return outgoing(getContext());
    if (PHOTO.equals(uri)) return Photos.shared(getContext());
    throw new FileNotFoundException();
  }

  @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
    return ParcelFileDescriptor.open(file(uri), ParcelFileDescriptor.MODE_READ_ONLY);
  }

  @Override public Cursor query(Uri uri, String[] columns, String selection, String[] args, String order) {
    if (columns == null) columns = new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
    MatrixCursor cursor = new MatrixCursor(columns);
    Object[] row = new Object[columns.length];
    for (int i = 0; i < columns.length; i++) {
      if (columns[i].equals(OpenableColumns.DISPLAY_NAME)) row[i] = uri.getLastPathSegment();
      else if (columns[i].equals(OpenableColumns.SIZE)) row[i] = BACKUP.equals(uri) ? outgoing(getContext()).length() : Photos.shared(getContext()).length();
    }
    cursor.addRow(row);
    return cursor;
  }

  @Override public Uri insert(Uri uri, ContentValues values) { return null; }
  @Override public int delete(Uri uri, String selection, String[] args) { return 0; }
  @Override public int update(Uri uri, ContentValues values, String selection, String[] args) { return 0; }
}
