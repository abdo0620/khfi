package com.hiddenmorocco.app;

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

/** Lends one picture, made by the visitor, to the app they choose to share it with. */
public class PictureProvider extends ContentProvider {
    static File file(Context context) { return new File(context.getCacheDir(), "khfi.png"); }
    static Uri uri() { return Uri.parse("content://com.hiddenmorocco.app.pictures/khfi.png"); }

    private void check(Uri uri) throws FileNotFoundException { if (!uri().equals(uri)) throw new FileNotFoundException(); }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri uri) { return "image/png"; }
    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        check(uri);
        return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri uri, String[] columns, String where, String[] args, String order) {
        String[] names = columns != null ? columns : new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        Object[] row = new Object[names.length];
        for (int i = 0; i < names.length; i++)
            row[i] = OpenableColumns.DISPLAY_NAME.equals(names[i]) ? "khfi.png" : OpenableColumns.SIZE.equals(names[i]) ? file(getContext()).length() : null;
        MatrixCursor cursor = new MatrixCursor(names, 1);
        cursor.addRow(row);
        return cursor;
    }
    @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri uri, String where, String[] args) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri, ContentValues values, String where, String[] args) { throw new UnsupportedOperationException(); }
}
