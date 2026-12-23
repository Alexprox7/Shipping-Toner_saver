package io.github.alexprox7.tonersaver;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;

/**
 * Hosts the Toner Saver web app (bundled in assets/www) in a WebView and adds
 * the native parts: receiving shared/opened PDFs, saving, sharing and printing
 * the processed PDF. The PDF bytes produced by the web app are passed through
 * untouched, so output quality is the same as the original document.
 */
public class MainActivity extends Activity {

    private static final String START_URL = "https://appassets.androidplatform.net/assets/www/index.html";
    private static final int REQ_SAVE = 1;
    private static final int REQ_PICK = 2;

    private WebView web;
    private final ArrayDeque<String> pendingPdfs = new ArrayDeque<>();   // {name, data(base64)} waiting for the page
    private byte[] pendingSave;             // bytes waiting for the "save as" location
    private ValueCallback<Uri[]> fileChooserCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);

        web = new WebView(this);
        setContentView(web);
        applySystemBarInsets(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClientCompat() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileChooserCallback != null) fileChooserCallback.onReceiveValue(null);
                fileChooserCallback = callback;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/pdf");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try {
                    startActivityForResult(i, REQ_PICK);
                } catch (ActivityNotFoundException e) {
                    fileChooserCallback = null;
                    return false;
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "TonerSaverNative");

        handleIntent(getIntent());
        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(START_URL);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIntent(intent);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    /** targetSdk 35 draws edge-to-edge: keep the page clear of the status/navigation bars. */
    private void applySystemBarInsets(View v) {
        v.setOnApplyWindowInsetsListener((view, insets) -> {
            int l, t, r, b;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                l = i.left; t = i.top; r = i.right; b = i.bottom;
            } else {
                l = insets.getSystemWindowInsetLeft(); t = insets.getSystemWindowInsetTop();
                r = insets.getSystemWindowInsetRight(); b = insets.getSystemWindowInsetBottom();
            }
            view.setPadding(l, t, r, b);
            return insets;
        });
    }

    // ------------------------------------------------------------ incoming PDFs

    private void handleIntent(Intent intent) {
        if (intent == null) return;
        final List<Uri> uris = new ArrayList<>();
        if (Intent.ACTION_SEND.equals(intent.getAction())) {
            Uri uri = Build.VERSION.SDK_INT >= 33
                    ? intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class)
                    : intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (uri != null) uris.add(uri);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(intent.getAction())) {
            ArrayList<Uri> list = Build.VERSION.SDK_INT >= 33
                    ? intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri.class)
                    : intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (list != null) for (Uri u : list) if (u != null) uris.add(u);
        } else if (Intent.ACTION_VIEW.equals(intent.getAction())) {
            if (intent.getData() != null) uris.add(intent.getData());
        }
        if (uris.isEmpty()) return;
        new Thread(() -> {
            // hand them over together, so the page asks "add or replace" only once
            List<String> ready = new ArrayList<>();
            for (Uri src : uris) {
                try {
                    byte[] bytes = readAll(getContentResolver().openInputStream(src));
                    JSONObject o = new JSONObject();
                    o.put("name", displayName(src));
                    o.put("data", Base64.encodeToString(bytes, Base64.NO_WRAP));
                    ready.add(o.toString());
                } catch (Exception e) {
                    runOnUiThread(() -> toast(getString(R.string.open_failed)));
                }
            }
            synchronized (pendingPdfs) { pendingPdfs.addAll(ready); }
            runOnUiThread(() -> web.evaluateJavascript(
                    "window.__tonerSaverNativePdf && window.__tonerSaverNativePdf()", null));
        }).start();
    }

    private String displayName(Uri uri) {
        String name = null;
        try (Cursor c = getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) name = c.getString(0);
        } catch (Exception ignored) { }
        if (name == null) name = uri.getLastPathSegment();
        if (name == null || name.isEmpty()) name = "etichetta.pdf";
        return name;
    }

    private static byte[] readAll(InputStream in) throws IOException {
        if (in == null) throw new IOException("no stream");
        try (InputStream is = in; ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[64 * 1024];
            int n;
            while ((n = is.read(buf)) > 0) bos.write(buf, 0, n);
            return bos.toByteArray();
        }
    }

    // ------------------------------------------------------------ results

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_PICK) {
            if (fileChooserCallback != null) {
                List<Uri> picked = new ArrayList<>();
                if (resultCode == RESULT_OK && data != null) {
                    ClipData clip = data.getClipData();
                    if (clip != null) for (int i = 0; i < clip.getItemCount(); i++) picked.add(clip.getItemAt(i).getUri());
                    else if (data.getData() != null) picked.add(data.getData());
                }
                fileChooserCallback.onReceiveValue(picked.isEmpty() ? null : picked.toArray(new Uri[0]));
                fileChooserCallback = null;
            }
        } else if (requestCode == REQ_SAVE) {
            byte[] bytes = pendingSave;
            pendingSave = null;
            if (resultCode != RESULT_OK || data == null || data.getData() == null || bytes == null) return;
            try (OutputStream os = getContentResolver().openOutputStream(data.getData(), "wt")) {
                if (os == null) throw new IOException("no stream");
                os.write(bytes);
                toast(getString(R.string.saved));
            } catch (Exception e) {
                toast(getString(R.string.save_failed));
            }
        }
    }

    private void toast(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    }

    private File writeCache(byte[] bytes, String name) throws IOException {
        File dir = new File(getCacheDir(), "out");
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("cache");
        File f = new File(dir, safeName(name));
        try (FileOutputStream fos = new FileOutputStream(f)) { fos.write(bytes); }
        return f;
    }

    private static String safeName(String name) {
        String n = name == null ? "etichetta.pdf" : name.replaceAll("[\\\\/:*?\"<>|]", "_");
        if (!n.toLowerCase().endsWith(".pdf")) n += ".pdf";
        return n;
    }

    // ------------------------------------------------------------ JS bridge

    private class Bridge {
        @JavascriptInterface
        public String appInfo() {
            return BuildConfig.VERSION_NAME + " · " + BuildConfig.GIT_COMMIT;
        }

        @JavascriptInterface
        public String takePendingPdf() {
            synchronized (pendingPdfs) {
                String s = pendingPdfs.poll();
                return s == null ? "" : s;
            }
        }

        @JavascriptInterface
        public void savePdf(String base64, String name) {
            final byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            runOnUiThread(() -> {
                pendingSave = bytes;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/pdf");
                i.putExtra(Intent.EXTRA_TITLE, safeName(name));
                try { startActivityForResult(i, REQ_SAVE); }
                catch (ActivityNotFoundException e) { pendingSave = null; toast(getString(R.string.save_failed)); }
            });
        }

        @JavascriptInterface
        public void sharePdf(String base64, String name) {
            final byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            runOnUiThread(() -> {
                try {
                    File f = writeCache(bytes, name);
                    Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("application/pdf");
                    send.putExtra(Intent.EXTRA_STREAM, uri);
                    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(send, getString(R.string.share_title)));
                } catch (Exception e) {
                    toast(getString(R.string.save_failed));
                }
            });
        }

        @JavascriptInterface
        public void printPdf(String base64, String name) {
            print(base64, name, null);
        }

        /** Same, with the paper size of the chosen format preselected (sizes in 1/1000 inch). */
        @JavascriptInterface
        public void printPdfSized(String base64, String name, String paper, int widthMils, int heightMils) {
            PrintAttributes.MediaSize size;
            switch (paper) {
                case "a4": size = PrintAttributes.MediaSize.ISO_A4; break;
                case "letter": size = PrintAttributes.MediaSize.NA_LETTER; break;
                case "4x6": size = PrintAttributes.MediaSize.NA_INDEX_4X6; break;
                default: size = new PrintAttributes.MediaSize("TONERSAVER_" + paper, paper + " cm", widthMils, heightMils);
            }
            print(base64, name, size);
        }

        private void print(String base64, String name, PrintAttributes.MediaSize size) {
            final byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            runOnUiThread(() -> {
                try {
                    File f = writeCache(bytes, name);
                    PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    PrintAttributes.Builder attrs = new PrintAttributes.Builder();
                    if (size != null) attrs.setMediaSize(size);
                    pm.print(safeName(name), new PdfPrintAdapter(f, safeName(name)), attrs.build());
                } catch (Exception e) {
                    toast(getString(R.string.save_failed));
                }
            });
        }
    }

    /** Hands the finished PDF to the Android print framework as-is (no re-rendering). */
    private static class PdfPrintAdapter extends PrintDocumentAdapter {
        private final File file;
        private final String name;

        PdfPrintAdapter(File file, String name) { this.file = file; this.name = name; }

        @Override
        public void onLayout(PrintAttributes oldAttrs, PrintAttributes newAttrs, CancellationSignal cancel,
                             LayoutResultCallback callback, Bundle extras) {
            if (cancel.isCanceled()) { callback.onLayoutCancelled(); return; }
            callback.onLayoutFinished(new PrintDocumentInfo.Builder(name)
                    .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), true);
        }

        @Override
        public void onWrite(PageRange[] pages, ParcelFileDescriptor dest, CancellationSignal cancel,
                            WriteResultCallback callback) {
            try (InputStream in = new FileInputStream(file);
                 OutputStream out = new FileOutputStream(dest.getFileDescriptor())) {
                byte[] buf = new byte[64 * 1024];
                int n;
                while ((n = in.read(buf)) > 0) {
                    if (cancel.isCanceled()) { callback.onWriteCancelled(); return; }
                    out.write(buf, 0, n);
                }
                callback.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
            } catch (IOException e) {
                callback.onWriteFailed(e.getMessage());
            }
        }
    }
}
