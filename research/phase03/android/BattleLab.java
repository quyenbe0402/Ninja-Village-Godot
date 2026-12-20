package local.nv.phase03;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;

public class BattleLab extends Activity {
    private WebView view;
    // Host process PSS only. WebView may run its renderer in another process.
    private final Runnable sampler=new Runnable(){
        @Override public void run(){
            long kib=android.os.Debug.getPss();
            view.evaluateJavascript("window.hostPssKiB="+kib,null);
            view.postDelayed(this,2500);
        }
    };
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        view=new WebView(this);
        setContentView(view);
        view.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets;
        });
        view.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
        });
        view.getSettings().setAllowFileAccess(false);
        view.getSettings().setAllowContentAccess(false);
        view.getSettings().setBlockNetworkLoads(true);
        view.getSettings().setJavaScriptEnabled(true);
        view.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onPause(){view.removeCallbacks(sampler);view.onPause();super.onPause();}
    @Override public void onResume(){super.onResume();view.onResume();view.postDelayed(sampler,1000);}
    @Override public void onDestroy(){view.removeCallbacks(sampler);view.destroy();super.onDestroy();}
}
