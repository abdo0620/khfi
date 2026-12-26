package com.moroccospots.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Dialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Collections;
import java.util.Locale;

/** Morocco Spots: the web version, kept inside the app. Only the list of newly checked places comes from the internet; links open in other apps. */
public class MainActivity extends Activity {
    // A name Google reserves for pages that live inside an app. It never leaves the phone.
    private static final String HOME = "appassets.androidplatform.net";
    // Places the team added or hid since this version: a list, never code. The same address as in js/contact.js.
    private static final java.util.List<String> PHOTOS = java.util.Arrays.asList("thumb.wikimedia.org", "upload.wikimedia.org");
    private static final String LIVE = "https://abdo0620.github.io/khfi/added.json";
    private static final int LOCATION = 1;
    private WebView web;
    private long started;
    private FrameLayout frame;
    private GeolocationPermissions.Callback waiting;
    private String waitingFor;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        frame = new FrameLayout(this);
        frame.setBackgroundColor(getColor(R.color.parchment));
        setContentView(frame);
        edges(getWindow(), frame);
        start();
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void start() {
        started = System.currentTimeMillis();
        web = page();
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setGeolocationEnabled(true);
        web.addJavascriptInterface(new Bridge(), "KhfiApp");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (mayLocate()) { callback.invoke(origin, true, false); return; }
                waiting = callback;
                waitingFor = origin;
                requestPermissions(new String[] {Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION}, LOCATION);
            }
        });
        frame.addView(web);
        web.loadUrl("https://" + HOME + "/index.html");
    }

    /** A web view that only knows the files inside the app. */
    private WebView page() {
        WebView view = new WebView(this);
        view.setBackgroundColor(getColor(R.color.parchment));
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = view.getSettings();
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100); // the layout is measured for this size
        s.setSupportMultipleWindows(false);
        view.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
                if (LIVE.equals(request.getUrl().toString())) return null; // the list of new places
                if (PHOTOS.contains(request.getUrl().getHost()) && "https".equals(request.getUrl().getScheme())) return null; // more photos of a place
                return HOME.equals(request.getUrl().getHost()) ? file(request.getUrl().getPath()) : nothing();
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!HOME.equals(uri.getHost())) { outside(uri); return true; }
                if (v != web) return false;
                read(uri); // terms, privacy and credits, on top of Morocco Spots
                return true;
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
                if (v != web) return true;
                // Usually the phone ran out of memory: begin again. If it stops again at once, close instead of going round for ever.
                boolean again = System.currentTimeMillis() - started > 30000;
                frame.removeView(web);
                web.destroy();
                web = null;
                if (again) start(); else finish();
                return true;
            }
        });
        return view;
    }

    private WebResourceResponse file(String path) {
        String name = path == null || path.equals("/") ? "index.html" : path.substring(1);
        try {
            WebResourceResponse r = new WebResourceResponse(type(name), name.endsWith("png") || name.endsWith("jpg") || name.endsWith("woff2") ? null : "utf-8", getAssets().open("www/" + name));
            r.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-cache"));
            return r;
        } catch (IOException e) { return nothing(); }
    }
    private static WebResourceResponse nothing() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    private static String type(String name) {
        switch (name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT)) {
            case "html": return "text/html";
            case "css": return "text/css";
            case "js": return "text/javascript";
            case "json": return "application/json";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "jpg": return "image/jpeg";
            case "webp": return "image/webp";
            case "woff2": return "font/woff2";
            default: return "text/plain";
        }
    }

    /** Web pages, calls and messages open in the app the visitor uses for them. */
    private void outside(Uri uri) {
        String scheme = String.valueOf(uri.getScheme());
        String action = scheme.equals("tel") ? Intent.ACTION_DIAL : scheme.equals("mailto") ? Intent.ACTION_SENDTO : scheme.equals("https") || scheme.equals("http") ? Intent.ACTION_VIEW : null;
        if (action != null) open(new Intent(action, uri));
    }
    private void open(Intent intent) {
        try { startActivity(intent); } catch (ActivityNotFoundException e) { Toast.makeText(this, R.string.no_app, Toast.LENGTH_LONG).show(); }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void read(Uri uri) {
        Dialog dialog = new Dialog(this, R.style.Khfi);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setBackgroundColor(getColor(R.color.parchment));
        Button close = new Button(this);
        close.setText(R.string.close);
        close.setAllCaps(false);
        close.setOnClickListener(v -> dialog.dismiss());
        WebView view = page();
        view.getSettings().setJavaScriptEnabled(true); // chooses the language
        box.addView(view, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        box.addView(close, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        dialog.setContentView(box);
        dialog.setOnDismissListener(d -> view.destroy());
        edges(dialog.getWindow(), box);
        view.loadUrl(uri.toString());
        dialog.show();
        icons(dialog.getWindow(), true);
    }

    /** Keeps the page clear of the clock, the camera, the navigation buttons and the keyboard. */
    private static void edges(Window window, View view) {
        if (Build.VERSION.SDK_INT < 30) return;
        window.setDecorFitsSystemWindows(false);
        view.setOnApplyWindowInsetsListener((v, all) -> {
            Insets i = all.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
    }
    /** Dark clock and buttons on a light page, light ones on a dark page. */
    @SuppressWarnings("deprecation")
    private static void icons(Window window, boolean light) {
        if (Build.VERSION.SDK_INT >= 30) {
            int both = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            WindowInsetsController c = window.getInsetsController();
            if (c != null) c.setSystemBarsAppearance(light ? both : 0, both);
        } else window.getDecorView().setSystemUiVisibility(light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
    }

    private void back() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("!!(window.KhfiBack && KhfiBack())", did -> { if (!"true".equals(did)) finish(); });
    }
    @SuppressLint("GestureBackNavigation") // phones before Android 13
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { back(); }

    private boolean mayLocate() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }
    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code == LOCATION && waiting != null) { waiting.invoke(waitingFor, mayLocate(), false); waiting = null; }
    }

    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { frame.removeAllViews(); if (web != null) web.destroy(); super.onDestroy(); }

    /** What js/native.js may ask for. Only Morocco Spots's own page can reach it. */
    private class Bridge {
        @JavascriptInterface public void shareText(String text) {
            runOnUiThread(() -> open(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
        }
        @JavascriptInterface public void sharePicture(String png, String name) {
            try (OutputStream out = new FileOutputStream(PictureProvider.file(MainActivity.this))) { out.write(Base64.decode(png, Base64.DEFAULT)); }
            catch (IOException e) { return; }
            Intent send = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, PictureProvider.uri()).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(ClipData.newRawUri(null, PictureProvider.uri()));
            runOnUiThread(() -> open(Intent.createChooser(send, null)));
        }
        @JavascriptInterface public void savePicture(String png, String name) {
            if (Build.VERSION.SDK_INT < 29) { sharePicture(png, name); return; } // older phones: choose the gallery or Files
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/Morocco Spots");
            Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (uri == null) return;
            try (OutputStream out = getContentResolver().openOutputStream(uri)) { out.write(Base64.decode(png, Base64.DEFAULT)); }
            catch (IOException | NullPointerException e) { getContentResolver().delete(uri, null, null); return; }
            runOnUiThread(() -> Toast.makeText(MainActivity.this, R.string.saved, Toast.LENGTH_LONG).show());
        }
        @JavascriptInterface public void copy(String text) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Morocco Spots", text)));
        }
        @JavascriptInterface public void bars(String color) {
            runOnUiThread(() -> {
                int c;
                try { c = Color.parseColor(color); } catch (IllegalArgumentException e) { return; }
                frame.setBackgroundColor(c);
                icons(getWindow(), Color.luminance(c) > .4f);
            });
        }
    }
}
