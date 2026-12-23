package cn.wanfan.jinwan;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.*;
import android.content.*;
public class MainActivity extends Activity {
 WebView w;
 public void onCreate(Bundle b){
  super.onCreate(b);
  getWindow().setStatusBarColor(0xfff8f7ee);
  getWindow().setNavigationBarColor(0xfffffef9);
  getWindow().getDecorView().setSystemUiVisibility(8208);
  w=new WebView(this);
  android.widget.FrameLayout root=new android.widget.FrameLayout(this);
  root.addView(w);
  if(android.os.Build.VERSION.SDK_INT>=35) root.setOnApplyWindowInsetsListener((v,i)->{
    android.graphics.Insets a=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(a.left,a.top,a.right,a.bottom);return WindowInsets.CONSUMED;});
  setContentView(root);
  w.getSettings().setJavaScriptEnabled(true);
  w.getSettings().setDomStorageEnabled(true);
  w.getSettings().setAllowFileAccess(false);
  w.getSettings().setAllowContentAccess(false);
  w.setWebViewClient(new WebViewClient(){public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}});
  w.addJavascriptInterface(new Object(){
   @JavascriptInterface public void share(String text){
    runOnUiThread(()-> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text),"分享买菜清单")));
   }
  },"Dinner");
  w.loadUrl("file:///android_asset/index.html");
 }
 public void onBackPressed(){w.evaluateJavascript("goBack()",r->{if(!"true".equals(r))finish();});}
}

