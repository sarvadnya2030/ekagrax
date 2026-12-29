package app.ekagrax;

import android.app.AppOpsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Process;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Iterator;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(name = "Blocker")
public class BlockerPlugin extends Plugin {
    private String label(String pkg) {
        PackageManager pm = getContext().getPackageManager();
        try { return pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString(); }
        catch (PackageManager.NameNotFoundException e) { return pkg; }
    }

    @PluginMethod
    public void status(PluginCall call) {
        Context c = getContext();
        int mode = ((AppOpsManager) c.getSystemService(Context.APP_OPS_SERVICE))
            .checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName());
        String on = Settings.Secure.getString(c.getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        call.resolve(new JSObject()
            .put("usage", mode == AppOpsManager.MODE_ALLOWED)
            .put("service", on != null && on.contains(c.getPackageName() + "/"))
            .put("battery", ((android.os.PowerManager) c.getSystemService(Context.POWER_SERVICE)).isIgnoringBatteryOptimizations(c.getPackageName())));
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        String which = call.getString("which", "");
        Intent page = "usage".equals(which) ? new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
            // the app's own info page: Battery, then Unrestricted. Needs no extra permission.
            : "battery".equals(which) ? new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                android.net.Uri.parse("package:" + getContext().getPackageName()))
            : new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
        getContext().startActivity(page.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    @PluginMethod
    public void apps(PluginCall call) {
        JSArray out = new JSArray();
        Intent launcher = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        for (ResolveInfo r : getContext().getPackageManager().queryIntentActivities(launcher, 0)) {
            String p = r.activityInfo.packageName;
            if (!p.equals(getContext().getPackageName())) out.put(new JSObject().put("pkg", p).put("name", label(p)));
        }
        call.resolve(new JSObject().put("apps", out));
    }

    @PluginMethod
    public void limits(PluginCall call) {
        JSONObject limits = Store.limits(getContext());
        Map<String, Long> used = Store.usedToday(getContext());
        JSArray out = new JSArray();
        for (Iterator<String> it = limits.keys(); it.hasNext();) {
            String p = it.next();
            out.put(new JSObject().put("pkg", p).put("name", label(p))
                .put("limit", limits.optInt(p)).put("used", used.getOrDefault(p, 0L) / 60000));
        }
        long total = 0;
        PackageManager pm = getContext().getPackageManager();
        ResolveInfo home = pm.resolveActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0);
        for (Map.Entry<String, Long> u : used.entrySet()) {
            String p = u.getKey();
            boolean skip = p.equals(getContext().getPackageName()) || (home != null && p.equals(home.activityInfo.packageName));
            if (!skip && pm.getLaunchIntentForPackage(p) != null) total += u.getValue();
        }
        call.resolve(new JSObject().put("apps", out).put("total", total / 60000));
    }

    @PluginMethod
    public void setLimit(PluginCall call) {
        String pkg = call.getString("pkg");
        if (pkg == null) { call.reject("pkg required"); return; }
        int minutes = call.getInt("minutes", 0);
        JSONObject limits = Store.limits(getContext());
        try {
            if (minutes > 0) limits.put(pkg, minutes); else limits.remove(pkg);
        } catch (JSONException e) { call.reject(e.getMessage()); return; }
        Store.prefs(getContext()).edit().putString("limits", limits.toString()).apply();
        call.resolve();
    }

    @PluginMethod
    public void focus(PluginCall call) {
        long until = call.getData().optLong("until", 0);
        Store.prefs(getContext()).edit().putLong("focusUntil", until).apply();
        call.resolve();
    }

    /** The block screen that is waiting to be shown, if any. */
    @PluginMethod
    public void pending(PluginCall call) {
        JSObject out = new JSObject();
        if (BlockService.pendingPkg != null)
            out.put("pkg", BlockService.pendingPkg).put("mode", BlockService.pendingMode)
               .put("name", label(BlockService.pendingPkg));
        call.resolve(out);
    }

    /** Let the user into the app after a breath. Never once the day's time is used up. */
    @PluginMethod
    public void allow(PluginCall call) {
        String pkg = call.getString("pkg");
        if (pkg == null) { call.reject("pkg required"); return; }
        if (Store.spent(getContext(), pkg)) { call.reject("time is up for today"); return; }
        BlockService.pendingPkg = null;
        Store.prefs(getContext()).edit().putLong("pass_" + pkg, System.currentTimeMillis() + 60000).apply();
        Intent open = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
        if (open != null) getContext().startActivity(open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    @PluginMethod
    public void share(PluginCall call) {
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, call.getString("text", ""));
        getContext().startActivity(Intent.createChooser(send, "Send my score").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    @PluginMethod
    public void goHome(PluginCall call) {
        BlockService.pendingPkg = null;
        getContext().startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }
}
