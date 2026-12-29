package app.ekagrax;

public class UsageMathTest {
    static void eq(long want, Long got, String what) {
        if (got == null) got = 0L;
        if (got != want) throw new AssertionError(what + ": wanted " + want + " got " + got);
    }
    public static void main(String[] args) {
        UsageMath m = new UsageMath(1000);
        m.resumed("a", 1100); m.paused("a", 1400);
        m.resumed("a", 1500); m.resumed("a", 1550); m.paused("a", 1600);
        eq(400, m.until(2000).get("a"), "two sessions, duplicate resume");
        m = new UsageMath(1000);
        m.resumed("a", 500); m.paused("a", 1300);
        eq(300, m.until(2000).get("a"), "open across midnight counts only today");
        m = new UsageMath(1000);
        m.resumed("a", 100); m.paused("a", 200);
        eq(0, m.until(2000).get("a"), "yesterday is ignored");
        m = new UsageMath(1000);
        m.resumed("a", 1100); m.allStopped(1200);
        eq(100, m.until(9000).get("a"), "screen off ends the session");
        m = new UsageMath(1000);
        m.resumed("a", 1900);
        eq(100, m.until(2000).get("a"), "still open");
        System.out.println("UsageMath ok");
    }
}
