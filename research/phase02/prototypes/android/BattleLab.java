package local.nv.phase02;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;

public class BattleLab extends Activity {
    private WebView view;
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
        view.loadUrl("file:///android_asset/web/index.html");
    }
    @Override public void onPause(){view.onPause();super.onPause();}
    @Override public void onResume(){super.onResume();view.onResume();}
    @Override public void onDestroy(){view.destroy();super.onDestroy();}
}
