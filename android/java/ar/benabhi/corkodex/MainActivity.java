package ar.benabhi.corkodex;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Corkodex en Android: la misma app de la web, guardada adentro, con lo que necesita del teléfono:
 * micrófono, cámara, elegir y guardar archivos, el botón de atrás y los atajos del ícono.
 */
public class MainActivity extends Activity {
    /** Dirección inventada que Android reserva para esto: nunca sale a internet. De ella dependen los datos guardados: no cambiarla. */
    static final String SITIO = "appassets.androidplatform.net";
    static final String VUELTA = "com.googleusercontent.apps.1022821747994-m8f76ok03lsi2n87fh4hjun40f10ro9l";
    static final int ELEGIR = 1, GUARDAR = 2, MICROFONO = 3;
    static final String CSP = "default-src 'self';script-src 'self';style-src 'self' 'unsafe-inline';img-src 'self' data: blob:;"
        + "font-src 'self' data: blob:;connect-src 'self' data: blob: https://api.github.com https://www.googleapis.com https://oauth2.googleapis.com;media-src 'self' blob:;"
        + "worker-src 'self' blob:;object-src 'none'";

    private WebView web;
    private ValueCallback<Uri[]> eligiendo;
    private PermissionRequest pidiendo;
    private File foto;
    private volatile String accion = "";

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        FrameLayout raiz = new FrameLayout(this);
        raiz.setBackgroundColor(getColor(R.color.fondo));
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.fondo));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        raiz.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(raiz);
        // en todas las versiones, la app se encarga de los bordes y del teclado
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        getWindow().setStatusBarColor(0);
        getWindow().setNavigationBarColor(0);
        raiz.setOnApplyWindowInsetsListener((v, in) -> { bordes(v, in); return in.consumeSystemWindowInsets(); });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Puente(), "CELU");
        web.setWebViewClient(new Paginas());
        web.setWebChromeClient(new Permisos());
        limpiar(Prestado.carpeta(this));
        limpiar(new File(getCacheDir(), "guardar"));
        tomarAccion(getIntent(), b != null);
        web.loadUrl("https://" + SITIO + "/index.html");
    }

    /** La app ocupa lo que dejan libre las barras del teléfono y el teclado. */
    private void bordes(View v, WindowInsets in) {
        boolean t;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            t = in.getInsets(WindowInsets.Type.ime()).bottom > 100 * getResources().getDisplayMetrics().density;
        } else {
            v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
            t = in.getSystemWindowInsetBottom() > 150 * getResources().getDisplayMetrics().density;
        }
        teclado = t;
        decirTeclado();
        v.removeCallbacks(decir);
        v.postDelayed(decir, 350); // por si la página no estaba lista
    }

    private boolean teclado;
    private final Runnable decir = this::decirTeclado;

    private void decirTeclado() { js("window.celuTeclado&&window.celuTeclado(" + teclado + ")"); }

    private void js(String s) { web.evaluateJavascript(s, null); }

    /* ---------- atajos del ícono ---------- */
    private void tomarAccion(Intent i, boolean vuelve) {
        String a = i == null || i.getAction() == null ? "" : i.getAction();
        if (vuelve || (i != null && (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0)) return;
        accion = a.endsWith(".GRABAR") ? "grabar" : a.endsWith(".FICHA") ? "ficha" : "";
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        Uri u = i.getData();
        if (u != null && VUELTA.equals(u.getScheme())) { // vuelve del navegador, después de iniciar sesión en Google
            js("window.celuVolvio&&window.celuVolvio(" + org.json.JSONObject.quote(u.toString()) + ")");
            return;
        }
        tomarAccion(i, false);
        js("window.celuAccion&&window.celuAccion()");
    }

    /** Atrás cierra lo que esté abierto; si no hay nada, la app queda en segundo plano. */
    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.celuAtras&&window.celuAtras())", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    @Override protected void onResume() {
        super.onResume();
        decirTeclado();
    }

    /** Con la pantalla apagada, el teléfono se duerme a los pocos segundos: esto lo sostiene hasta terminar de subir, y nunca más de un minuto. */
    private PowerManager.WakeLock vela;

    private synchronized void sostener(boolean si) {
        if (vela == null) {
            vela = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "corkodex:subir");
            vela.setReferenceCounted(false);
        }
        if (si) vela.acquire(60_000);
        else if (vela.isHeld()) vela.release();
    }

    @Override protected void onDestroy() {
        sostener(false);
        web.destroy();
        super.onDestroy();
    }

    /* ---------- lo que la página le pide al teléfono ---------- */
    private class Puente {
        private FileOutputStream sale;
        private File listo;

        @JavascriptInterface public String accion() { String a = accion; accion = ""; return a; }

        @JavascriptInterface public void prendida(boolean si) {
            runOnUiThread(() -> {
                if (si) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface public void subiendo(boolean si) { sostener(si); }

        /* el block en pantalla completa se usa parado; al achicarlo o cerrarlo, vuelve a girar como siempre */
        @JavascriptInterface public void vertical(boolean si) {
            runOnUiThread(() -> setRequestedOrientation(si ? ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED));
        }

        /* un archivo para guardar llega en pedazos, y al final Android pregunta dónde va */
        @JavascriptInterface public synchronized boolean abre() {
            try {
                if (sale != null) sale.close();
                File d = new File(getCacheDir(), "guardar");
                d.mkdirs();
                limpiar(d);
                listo = new File(d, "copia-" + System.currentTimeMillis());
                sale = new FileOutputStream(listo);
                return true;
            } catch (IOException e) { return false; }
        }

        @JavascriptInterface public synchronized boolean suma(String b64) {
            try {
                sale.write(Base64.decode(b64, Base64.DEFAULT));
                return true;
            } catch (IOException | RuntimeException e) { return false; }
        }

        @JavascriptInterface public synchronized void cierra(String nombre, String tipo) {
            try {
                sale.close();
                sale = null;
            } catch (IOException | RuntimeException e) { guardado(false); return; }
            File f = listo;
            runOnUiThread(() -> {
                porGuardar = f;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(tipo.isEmpty() ? "application/octet-stream" : tipo).putExtra(Intent.EXTRA_TITLE, nombre);
                try { startActivityForResult(i, GUARDAR); } catch (ActivityNotFoundException e) { guardado(false); }
            });
        }
    }

    private File porGuardar;

    private void guardado(boolean ok) { runOnUiThread(() -> js("window.celuGuardado&&window.celuGuardado(" + ok + ")")); }

    private void copiar(Uri a) {
        File f = porGuardar;
        porGuardar = null;
        new Thread(() -> {
            boolean ok = false;
            try (InputStream i = new FileInputStream(f); OutputStream o = getContentResolver().openOutputStream(a, "wt")) {
                byte[] b = new byte[65536];
                for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
                ok = true;
            } catch (IOException | RuntimeException e) { android.util.Log.w("corkodex", e); }
            f.delete();
            guardado(ok);
        }).start();
    }

    private static void limpiar(File d) {
        File[] l = d.listFiles();
        if (l != null) for (File f : l) f.delete();
    }

    /* ---------- micrófono, cámara y archivos ---------- */
    private class Permisos extends WebChromeClient {
        /** Mientras un video no tiene un cuadro listo, Android dibuja un ▷ gris gigante: en su lugar, nada. */
        @Override public Bitmap getDefaultVideoPoster() { return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888); }

        @Override public void onPermissionRequest(PermissionRequest r) {
            boolean mic = SITIO.equals(r.getOrigin().getHost());
            for (String x : r.getResources()) mic &= PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x);
            if (!mic) { r.deny(); return; }
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { r.grant(r.getResources()); return; }
            if (pidiendo != null) pidiendo.deny();
            pidiendo = r;
            requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, MICROFONO);
        }

        @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (pidiendo == r) pidiendo = null; }

        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (eligiendo != null) eligiendo.onReceiveValue(null);
            eligiendo = cb;
            foto = null;
            Intent i;
            if (p.isCaptureEnabled()) {
                boolean video = tipos(p.getAcceptTypes())[0].startsWith("video/");
                foto = new File(Prestado.carpeta(MainActivity.this), "foto-" + System.currentTimeMillis() + (video ? ".mp4" : ".jpg"));
                Uri u = Prestado.de(foto);
                i = new Intent(video ? MediaStore.ACTION_VIDEO_CAPTURE : MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, u)
                    .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                i.setClipData(ClipData.newRawUri("", u));
            } else {
                String[] t = tipos(p.getAcceptTypes());
                i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(t.length == 1 ? t[0] : "*/*")
                    .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                if (t.length > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, t);
            }
            try {
                startActivityForResult(i, ELEGIR);
            } catch (ActivityNotFoundException e) {
                eligiendo = null;
                cb.onReceiveValue(null);
                js("say(tr('No encontré una app para eso en este teléfono'))");
            }
            return true;
        }
    }

    /** La página puede pedir tipos (image/*) o extensiones (.zip); Android solo entiende tipos. */
    private static String[] tipos(String[] pide) {
        java.util.LinkedHashSet<String> l = new java.util.LinkedHashSet<>();
        for (String g : pide) for (String x : g.split(",")) {
            x = x.trim();
            if (x.isEmpty()) continue;
            if (!x.contains("/")) {
                x = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(x.replace(".", ""));
                if (x == null) return new String[] {"*/*"};
            }
            l.add(x);
        }
        return l.isEmpty() ? new String[] {"*/*"} : l.toArray(new String[0]);
    }

    @Override public void onRequestPermissionsResult(int que, String[] p, int[] r) {
        PermissionRequest q = pidiendo;
        if (que != MICROFONO || q == null) return;
        pidiendo = null;
        if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) q.grant(q.getResources());
        else q.deny();
    }

    @Override protected void onActivityResult(int que, int r, Intent d) {
        if (que == GUARDAR) {
            if (r == RESULT_OK && d != null && d.getData() != null && porGuardar != null) copiar(d.getData());
            else guardado(false);
        } else if (que == ELEGIR && eligiendo != null) {
            Uri[] l = null;
            if (r == RESULT_OK) {
                if (foto != null) l = foto.length() > 0 ? new Uri[] {Prestado.de(foto)} : null;
                else if (d != null && d.getClipData() != null) {
                    l = new Uri[d.getClipData().getItemCount()];
                    for (int i = 0; i < l.length; i++) l[i] = d.getClipData().getItemAt(i).getUri();
                } else if (d != null && d.getData() != null) l = new Uri[] {d.getData()};
            }
            eligiendo.onReceiveValue(l);
            eligiendo = null;
        }
    }

    /* ---------- las páginas salen de adentro de la app ---------- */
    private class Paginas extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (!SITIO.equals(u.getHost())) return null;
            String p = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath();
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            h.put("X-Content-Type-Options", "nosniff");
            if (p.endsWith(".html")) h.put("Content-Security-Policy", CSP);
            try {
                return new WebResourceResponse(tipo(p), p.matches(".*\\.(html|js|css)") ? "utf-8" : null, 200, "OK", h, getAssets().open("www" + p));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "No esta", h, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (SITIO.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme()) || "http".equals(u.getScheme()) || "mailto".equals(u.getScheme())) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* sin navegador */ }
            }
            return true;
        }

        /** Si Android cierra la página por falta de memoria, se vuelve a abrir: todo ya estaba guardado. */
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            recreate();
            return true;
        }
    }

    private static String tipo(String p) {
        switch (p.substring(p.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }
}
