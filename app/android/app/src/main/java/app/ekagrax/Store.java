package app.ekagrax;

import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.SharedPreferences;
import java.util.Calendar;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

/** Limits and timestamps, kept on the phone only. */
class Store {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("ekagrax", Context.MODE_PRIVATE); }

    /** package name -> daily limit in minutes */
    static JSONObject limits(Context c) {
        try { return new JSONObject(prefs(c).getString("limits", "{}")); }
        catch (JSONException e) { return new JSONObject(); }
    }

    static final int EXTRAS_PER_DAY = 2;

    private static String extrasKey(String pkg) {
        Calendar d = Calendar.getInstance();
        return "extra_" + d.get(Calendar.YEAR) + "_" + d.get(Calendar.DAY_OF_YEAR) + "_" + pkg;
    }
    static int extrasLeft(Context c, String pkg) { return Math.max(0, EXTRAS_PER_DAY - prefs(c).getInt(extrasKey(pkg), 0)); }
    static void useExtra(Context c, String pkg) { prefs(c).edit().putInt(extrasKey(pkg), prefs(c).getInt(extrasKey(pkg), 0) + 1).apply(); }

    /** package name -> milliseconds in the foreground since midnight */
    static Map<String, Long> usedToday(Context c) {
        Calendar day = Calendar.getInstance();
        day.set(Calendar.HOUR_OF_DAY, 0); day.set(Calendar.MINUTE, 0);
        day.set(Calendar.SECOND, 0); day.set(Calendar.MILLISECOND, 0);
        long now = System.currentTimeMillis(), midnight = day.getTimeInMillis();
        // start 12h early so an app already open at midnight is still counted
        UsageEvents events = ((UsageStatsManager) c.getSystemService(Context.USAGE_STATS_SERVICE))
            .queryEvents(midnight - 12 * 3600000L, now);
        UsageMath math = new UsageMath(midnight);
        UsageEvents.Event e = new UsageEvents.Event();
        while (events != null && events.getNextEvent(e)) {
            int type = e.getEventType();
            if (type == UsageEvents.Event.MOVE_TO_FOREGROUND) math.resumed(e.getPackageName(), e.getTimeStamp());
            else if (type == UsageEvents.Event.MOVE_TO_BACKGROUND) math.paused(e.getPackageName(), e.getTimeStamp());
            // 16 = screen off, 26 = device shutdown (constants are API 28+)
            else if (type == 16 || type == 26) math.allStopped(e.getTimeStamp());
        }
        return math.until(now);
    }
}
