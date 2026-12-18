package com.hmjw0777.chasarok;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/** 차사록 앱: 배포된 게임(BuildConfig.GAME_URL)을 전체 화면 WebView 로 띄운다. 로그인 · 장부 · 까막이 AI 는 웹과 똑같이 동작한다. */
public class MainActivity extends Activity {
    private WebView web;
    private long lastBack = 0;
    private String host;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        host = Uri.parse(BuildConfig.GAME_URL).getHost();
        setContentView(makeWeb());
        hideBars();
        if (saved != null) web.restoreState(saved); else web.loadUrl(BuildConfig.GAME_URL);
    }

    /** WebView 를 만들어 설정한다. 화면을 그리는 프로세스가 죽으면 이것으로 새로 만든다. */
    private WebView makeWeb() {
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                   // 저장(localStorage) · 장부 토큰
        s.setMediaPlaybackRequiresUserGesture(false);   // 배경 음악
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setUserAgentString(s.getUserAgentString() + " ChasarokApp/" + BuildConfig.VERSION_NAME);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if ("chasarok".equals(u.getScheme())) { v.loadUrl(BuildConfig.GAME_URL); return true; }   // 연결 끊김 화면의 '다시 잇기'
                if (host != null && host.equals(u.getHost())) return false;                                // 게임 안의 이동
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }     // 바깥 주소는 브라우저로
                return true;
            }
            @Override
            public void onReceivedError(WebView v, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame()) v.loadUrl("file:///android_asset/offline.html");
            }
            /** 메모리가 모자라 화면 프로세스가 죽어도 앱은 꺼지지 않고 게임을 다시 연다 (저장은 기기에 남아 있다) */
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
                ViewGroup parent = (ViewGroup) v.getParent();
                if (parent != null) parent.removeView(v);
                v.destroy();
                if (isFinishing() || isDestroyed()) return true;
                setContentView(makeWeb());
                hideBars();
                web.loadUrl(BuildConfig.GAME_URL);
                return true;
            }
        });
        return web;
    }

    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) hideBars(); }

    /** 뒤로 가기: 게임 안의 창(길잡이 · 놀이 판 멈춤)은 Esc 로 닫고, 두 번 누르면 앱을 나간다 */
    @Override
    public void onBackPressed() {
        long now = System.currentTimeMillis();
        if (now - lastBack < 2000) { super.onBackPressed(); return; }
        lastBack = now;
        web.evaluateJavascript("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}))", null);
        Toast.makeText(this, "한 번 더 누르면 나갑니다", Toast.LENGTH_SHORT).show();
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }      // 배경 음악 · 놀이 판 멈춤
    @Override protected void onResume() { super.onResume(); web.onResume(); hideBars(); }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
