package com.fincazerostudio.bytepet;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;

/**
 * The whole Android side of Byte Pet: one full-screen window that shows the game.
 * The game files are packed inside the app, so it never goes online.
 */
public class MainActivity extends Activity {
    // A made-up address. Requests to it are answered from inside the app, below.
    // Android files the saved pet under this name, so never change it.
    private static final String HOST = "bytepet.invalid";

    private WebView game;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        game = new WebView(this);
        game.setBackgroundColor(0xFF120C0B);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);              // lets the game save the pet
        settings.setMediaPlaybackRequiresUserGesture(false); // lets it beep
        settings.setTextZoom(100);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);

        game.setWebViewClient(new PackedFiles());
        setContentView(game, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        game.loadUrl("https://" + HOST + "/index.html");
    }

    /** Answers every request from the files packed in the app, and refuses all others. */
    private class PackedFiles extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri address = request.getUrl();
            String path = address.getPath();
            if (HOST.equals(address.getHost()) && path != null && path.length() > 1) {
                try {
                    return new WebResourceResponse(typeOf(path), "utf-8", getAssets().open("game" + path));
                } catch (IOException missing) {
                    // Fall through to the empty "not found" answer.
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null,
                    new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return true; // stay in the game
        }
    }

    private static String typeOf(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    /** Hide the clock and navigation bars. Swipe from an edge to see them. */
    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /** Back closes a menu first. If nothing is open, it leaves the game. */
    @Override
    public void onBackPressed() {
        game.evaluateJavascript("window.goBack ? goBack() : false", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onPause() {
        game.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        game.onResume();
    }

    @Override
    protected void onDestroy() {
        game.destroy();
        super.onDestroy();
    }
}
