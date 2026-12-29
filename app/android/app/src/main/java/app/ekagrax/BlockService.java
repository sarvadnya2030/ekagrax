package app.ekagrax;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ResolveInfo;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.view.accessibility.AccessibilityEvent;

/** Watches which app is in front and brings EkagraX over it when it should be paused or blocked. */
public class BlockService extends AccessibilityService {
    static String pendingPkg, pendingMode;
    static long pendingAt;
    private String current;
    private final Handler handler = new Handler(Looper.getMainLooper());
    // ponytail: polls every 5s while a limited app is open, so a block can be up to 5s late
    private final Runnable tick = this::check;

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event.getPackageName() == null) return;
        String p = event.getPackageName().toString();
        ResolveInfo home = getPackageManager().resolveActivity(
            new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0);
        // keyboards and the notification shade are not "leaving the app"
        boolean isHome = home != null && p.equals(home.activityInfo.packageName);
        if (!isHome && getPackageManager().getLaunchIntentForPackage(p) == null) return;
        current = p;
        check();
    }

    private void check() {
        handler.removeCallbacks(tick);
        int limit = Store.limits(this).optInt(current == null ? "" : current, -1);
        if (limit < 0) return;
        handler.postDelayed(tick, 5000);
        if (!((PowerManager) getSystemService(POWER_SERVICE)).isInteractive()) return;
        SharedPreferences s = Store.prefs(this);
        long now = System.currentTimeMillis();
        if (s.getLong("focusUntil", 0) > now) block("focus");
        else if (s.getLong("until_" + current, 0) <= now
                && Store.usedToday(this).getOrDefault(current, 0L) >= limit * 60000L) block("limit");
        else if (s.getLong("pass_" + current, 0) <= now) block("breath");
        // still inside the app: keep the breath pass alive for a minute after leaving
        else s.edit().putLong("pass_" + current, now + 60000).apply();
    }

    private void block(String mode) {
        pendingPkg = current;
        pendingMode = mode;
        pendingAt = System.currentTimeMillis();
        current = null;
        handler.removeCallbacks(tick);
        startActivity(new Intent(this, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
    }

    @Override public void onInterrupt() {}
}
