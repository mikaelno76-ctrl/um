package se.sprangskiktet.spel;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Locale;

/** Visar spelet i helskärm. Hela spelet ligger i assets/spel, så inget internet behövs. */
public class MainActivity extends Activity {
    private static final String LOGG = "Sprang", VARD = "appassets.androidplatform.net";
    private WebView web;
    private String kanter = "";
    private int omstarter;
    private long senastOmstart;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        start();
        kollaWebView();
    }

    @SuppressWarnings("deprecation")
    private void start() {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(6, 33, 28));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);              // här sparas framstegen
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                Log.i(LOGG, m.messageLevel() + ": " + m.message());
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return hamta(r); }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !VARD.equals(r.getUrl().getHost()); }

            @Override
            public void onPageFinished(WebView v, String url) { satt(); }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // Om telefonen får ont om minne startar vi om spelet i stället för att krascha
                v.destroy();
                long nu = SystemClock.elapsedRealtime();
                omstarter = nu - senastOmstart < 60000 ? omstarter + 1 : 1;
                senastOmstart = nu;
                if (omstarter > 3) finish(); else start();
                return true;
            }
        });
        web.setOnApplyWindowInsetsListener((v, i) -> { mat(i); return i.consumeSystemWindowInsets(); });
        setContentView(web);
        hideBars();
        web.loadUrl("https://" + VARD + "/index.html");
    }

    /** Spelets filer läses ur appen. Allt annat får svaret 404, så inget kan hämtas från internet. */
    private WebResourceResponse hamta(WebResourceRequest r) {
        String fil = r.getUrl().getPath();
        if (VARD.equals(r.getUrl().getHost()) && fil != null && !fil.contains("..")) {
            try { return new WebResourceResponse(typ(fil), "utf-8", getAssets().open("spel" + fil)); }
            catch (IOException ignored) { /* finns inte */ }
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Finns inte",
                Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private static String typ(String f) {
        switch (f.substring(f.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "json": return "application/json";
            case "jpg": return "image/jpeg";
            case "webp": return "image/webp";
            case "css": return "text/css";
            case "woff2": return "font/woff2";
            default: return "text/plain";
        }
    }

    /** Talar om för spelet var kamerahålet och tangentbordet är, så att inga knappar hamnar under dem. */
    @SuppressWarnings("deprecation")
    private void mat(WindowInsets i) {
        float d = getResources().getDisplayMetrics().density;
        int l = 0, t = 0, r = 0, b = 0, kb;
        if (Build.VERSION.SDK_INT >= 28) {
            DisplayCutout c = i.getDisplayCutout();
            if (c != null) { l = c.getSafeInsetLeft(); t = c.getSafeInsetTop(); r = c.getSafeInsetRight(); b = c.getSafeInsetBottom(); }
        }
        if (Build.VERSION.SDK_INT >= 30) kb = i.getInsets(WindowInsets.Type.ime()).bottom;
        else { kb = i.getSystemWindowInsetBottom(); if (kb < 120 * d) kb = 0; }
        kanter = String.format(Locale.ROOT, "(()=>{const e=document.documentElement;if(!e)return;const s=(k,v)=>e.style.setProperty(k,v+'px');"
                + "s('--sl',%.1f);s('--st',%.1f);s('--sr',%.1f);s('--sb',%.1f);s('--kb',%.1f);e.classList.toggle('kb',%b);dispatchEvent(new Event('resize'))})()",
                l / d, t / d, r / d, b / d, kb / d, kb > 0);
        satt();
    }

    private void satt() { if (!kanter.isEmpty()) web.evaluateJavascript(kanter, null); }

    /** Spelet behöver en någorlunda ny Android System WebView. Den uppdateras i Play Butik. */
    private void kollaWebView() {
        if (Build.VERSION.SDK_INT < 26) return;
        PackageInfo p = WebView.getCurrentWebViewPackage();
        if (p == null || p.versionName == null) return;
        try {
            if (Integer.parseInt(p.versionName.split("\\.")[0]) < 105)
                new AlertDialog.Builder(this).setTitle("Spelet behöver en uppdatering")
                        .setMessage("Uppdatera ”Android System WebView” och ”Chrome” i Play Butik och starta spelet igen.")
                        .setPositiveButton("Okej", null).show();
        } catch (NumberFormatException ignored) { }
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    private void back() {
        web.evaluateJavascript("window.appBack?appBack():false", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { back(); }

    @Override
    public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideBars(); }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); hideBars(); }

    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
