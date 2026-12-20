package local.nv.phase03.test;

import android.app.Activity;
import android.app.Instrumentation;
import android.app.KeyguardManager;
import android.content.pm.PackageInfo;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.WindowManager;
import android.view.ViewGroup;
import android.webkit.WebView;
import org.json.JSONObject;
import org.json.JSONTokener;
import java.io.InputStream;
import java.util.Scanner;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;

public final class BattleCheck extends Instrumentation {
    private WebView web;

    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        start();
    }

    private WebView findWeb(View v) {
        if (v instanceof WebView) return (WebView)v;
        if (v instanceof ViewGroup) {
            ViewGroup group = (ViewGroup)v;
            for (int i = 0; i < group.getChildCount(); i++) {
                WebView child = findWeb(group.getChildAt(i));
                if (child != null) return child;
            }
        }
        return null;
    }

    private String eval(String js) throws Exception {
        ArrayBlockingQueue<String> result = new ArrayBlockingQueue<>(1);
        runOnMainSync(() -> web.evaluateJavascript(js, val -> result.offer(val == null ? "null" : val)));
        String raw = result.poll(8, TimeUnit.SECONDS);
        if (raw == null) throw new Exception("WebView timeout");
        return raw;
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        int code = Activity.RESULT_CANCELED;
        try {
            String script;
            try (InputStream in = getContext().getAssets().open("check.js");
                 Scanner reader = new Scanner(in, "UTF-8").useDelimiter("\\A")) {
                script = reader.next();
            }
            String pkg = getTargetContext().getPackageName();
            KeyguardManager lock = getTargetContext().getSystemService(KeyguardManager.class);
            if (lock.isKeyguardLocked()) throw new Exception("Unlock the phone before starting Battle Lab");
            ActivityMonitor monitor = addMonitor(pkg + ".BattleLab", null, false);
            Bundle ready = new Bundle();
            ready.putString("battleReady", "1");
            long started = SystemClock.elapsedRealtime();
            sendStatus(1, ready);
            Activity app = waitForMonitorWithTimeout(monitor, 20000);
            if (app == null) throw new Exception("Activity did not start");
            runOnMainSync(() -> {
                app.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                web = findWeb(app.getWindow().getDecorView());
            });
            if (web == null) throw new Exception("Missing WebView");
            while (!"true".equals(eval("location.href==='file:///android_asset/index.html' && " +
                    "document.readyState==='complete' && typeof start==='function' && !!document.getElementById('go').onclick"))) {
                if (SystemClock.elapsedRealtime() - started > 20000) throw new Exception("UI not ready");
                SystemClock.sleep(150);
            }
            long readyMs = SystemClock.elapsedRealtime() - started;
            PackageInfo provider = WebView.getCurrentWebViewPackage();
            eval(script);
            long deadline = SystemClock.elapsedRealtime() + 90000;
            while (true) {
                SystemClock.sleep(400);
                String raw = eval("JSON.stringify(window.battleCheck || null)");
                if ("null".equals(raw) || "\"null\"".equals(raw)) throw new Exception("Test script failed to load");
                JSONObject data = new JSONObject((String)new JSONTokener(raw).nextValue());
                if (!"running".equals(data.getString("status"))) {
                    data.put("launchRequestToReadyMs", readyMs);
                    if (provider != null) data.put("webview", provider.packageName + " " + provider.versionName);
                    result.putString("battle", data.toString());
                    if ("ok".equals(data.getString("status"))) code = Activity.RESULT_OK;
                    break;
                }
                if (SystemClock.elapsedRealtime() > deadline) throw new Exception("Timeout: " + data);
            }
        } catch (Exception ex) {
            result.putString("failure", ex.toString());
        }
        finish(code, result);
    }
}
