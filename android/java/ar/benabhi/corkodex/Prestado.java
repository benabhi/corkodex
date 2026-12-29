package ar.benabhi.corkodex;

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

/** Le presta a la cámara un archivo de la caché para que deje la foto o el video. No muestra nada más de la app. */
public class Prestado extends ContentProvider {
    static final String AUTORIDAD = "ar.benabhi.corkodex.prestado";

    static File carpeta(Context c) {
        File d = new File(c.getCacheDir(), "fotos");
        d.mkdirs();
        return d;
    }

    static Uri de(File f) {
        return new Uri.Builder().scheme("content").authority(AUTORIDAD).appendPath(f.getName()).build();
    }

    private File archivo(Uri u) throws FileNotFoundException {
        String n = u.getLastPathSegment();
        if (n == null || !n.matches("foto-\\d+\\.(jpg|mp4)")) throw new FileNotFoundException();
        return new File(carpeta(getContext()), n);
    }

    @Override public boolean onCreate() { return true; }

    @Override public ParcelFileDescriptor openFile(Uri u, String modo) throws FileNotFoundException {
        return ParcelFileDescriptor.open(archivo(u), ParcelFileDescriptor.parseMode(modo));
    }

    @Override public String getType(Uri u) { return String.valueOf(u.getLastPathSegment()).endsWith(".mp4") ? "video/mp4" : "image/jpeg"; }

    @Override public Cursor query(Uri u, String[] cols, String s, String[] a, String o) {
        MatrixCursor c = new MatrixCursor(new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        try {
            File f = archivo(u);
            c.addRow(new Object[] {f.getName(), f.length()});
        } catch (FileNotFoundException e) { /* sin filas */ }
        return c;
    }

    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
