package cn.wanfan.jinwan;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.*;
import android.content.*;
public class MainActivity extends Activity {
 private ValueCallback<android.net.Uri[]> pending;
 private android.net.Uri capture;
 private void requestImage(ValueCallback<android.net.Uri[]> callback,boolean camera){
  if(pending!=null)pending.onReceiveValue(null);
  pending=callback;
  capture=null;
  try{
   Intent intent;
   if(camera){
    java.io.File file=new java.io.File(getCacheDir(),"plate.jpg");
    if(file.exists()&&!file.delete())throw new IllegalStateException();
    capture=android.net.Uri.parse("content://"+getPackageName()+".capture/plate.jpg");
    intent=new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE)
      .putExtra(android.provider.MediaStore.EXTRA_OUTPUT,capture)
      .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);
    intent.setClipData(ClipData.newRawUri("plate",capture));
   }else{
    intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
   }
   startActivityForResult(intent,42);
  }catch(RuntimeException e){
   pending.onReceiveValue(null);pending=null;
   android.widget.Toast.makeText(this,"无法打开，请尝试从相册选取",android.widget.Toast.LENGTH_LONG).show();
  }
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request!=42||pending==null)return;
  android.net.Uri uri=capture!=null?capture:data==null?null:data.getData();
  if(capture!=null)revokeUriPermission(capture,Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
  boolean ok=result==RESULT_OK&&uri!=null&&"content".equals(uri.getScheme());
  pending.onReceiveValue(ok?new android.net.Uri[]{uri}:null);
  pending=null;capture=null;
 }
 // Camera apps receive a temporary grant for one private cache file only.
 public static class CaptureProvider extends ContentProvider{
  public boolean onCreate(){return true;}
  public String getType(android.net.Uri uri){return "image/jpeg";}
  public android.os.ParcelFileDescriptor openFile(android.net.Uri uri,String mode) throws java.io.FileNotFoundException{
   if(!"/plate.jpg".equals(uri.getPath()))throw new java.io.FileNotFoundException();
   return android.os.ParcelFileDescriptor.open(new java.io.File(getContext().getCacheDir(),"plate.jpg"),android.os.ParcelFileDescriptor.parseMode(mode));
  }
  public android.database.Cursor query(android.net.Uri uri,String[] projection,String where,String[] args,String order){
   String[] columns=projection==null?new String[]{"_display_name","_size"}:projection;
   android.database.MatrixCursor c=new android.database.MatrixCursor(columns);
   android.database.MatrixCursor.RowBuilder row=c.newRow();
   for(String col:columns)row.add("_display_name".equals(col)?"plate.jpg":"_size".equals(col)?(Object)new java.io.File(getContext().getCacheDir(),"plate.jpg").length():null);
   return c;
  }
  public android.net.Uri insert(android.net.Uri u,ContentValues v){throw new UnsupportedOperationException();}
  public int update(android.net.Uri u,ContentValues v,String s,String[] a){return 0;}
  public int delete(android.net.Uri u,String s,String[] a){return 0;}
 }
 WebView w;
 public void onCreate(Bundle b){
  super.onCreate(b);
  getWindow().setStatusBarColor(0xfffbf3df);
  getWindow().setNavigationBarColor(0xfffffaef);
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
  w.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<android.net.Uri[]> callback,FileChooserParams params){
    requestImage(callback,params.isCaptureEnabled());return true;
   }
  });
  w.setWebViewClient(new WebViewClient(){public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}});
  w.addJavascriptInterface(new Object(){
   // Only expose packaged illustrations, even if a malformed ID is passed.
   @JavascriptInterface public String illustration(String id){
    if(id==null||!id.matches("i?[0-9]{1,3}"))return "";
    try(java.io.InputStream in=getAssets().open("img/"+id+".webp");
        java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream()){
     byte[] buf=new byte[8192];
     int n;
     while((n=in.read(buf))!=-1)bytes.write(buf,0,n);
     return "data:image/webp;base64,"+android.util.Base64.encodeToString(bytes.toByteArray(),android.util.Base64.NO_WRAP);
    }catch(java.io.IOException e){return "";}
   }
   @JavascriptInterface public void share(String text){
    runOnUiThread(()-> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text),"分享买菜清单")));
   }
  },"Dinner");
  w.loadUrl("file:///android_asset/index.html");
 }
 public void onBackPressed(){w.evaluateJavascript("goBack()",r->{if(!"true".equals(r))finish();});}
}

