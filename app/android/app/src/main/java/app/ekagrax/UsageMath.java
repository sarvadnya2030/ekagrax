package app.ekagrax;

import java.util.HashMap;
import java.util.Map;

/** Foreground time per app since midnight. Feed events in time order, from before midnight. */
class UsageMath {
    private final long midnight;
    private final Map<String, Long> open = new HashMap<>(), total = new HashMap<>();

    UsageMath(long midnight) { this.midnight = midnight; }

    void resumed(String pkg, long at) { if (!open.containsKey(pkg)) open.put(pkg, at); }

    void paused(String pkg, long at) {
        Long from = open.remove(pkg);
        if (from != null && at > midnight) total.merge(pkg, at - Math.max(from, midnight), Long::sum);
    }

    /** Screen off or shutdown ends every session, even when no pause was recorded. */
    void allStopped(long at) { for (String p : open.keySet().toArray(new String[0])) paused(p, at); }

    Map<String, Long> until(long now) { allStopped(now); return total; }
}
