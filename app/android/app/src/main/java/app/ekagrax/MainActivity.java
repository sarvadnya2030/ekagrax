package app.ekagrax;

import android.os.Bundle;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /** Leaving the app drops the block screen, unless it was only just requested. */
    @Override
    public void onStop() {
        super.onStop();
        if (System.currentTimeMillis() - BlockService.pendingAt > 2000) BlockService.pendingPkg = null;
    }

    @Override
    public void onCreate(Bundle state) {
        registerPlugin(BlockerPlugin.class);
        super.onCreate(state);
        // the app is dark: light status bar icons on a dark backdrop
        getWindow().getDecorView().setBackgroundColor(0xFF0A0605);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        ((android.view.View) getBridge().getWebView().getParent()).setBackgroundColor(0xFF0A0605);
        bars.setAppearanceLightStatusBars(false);
        bars.setAppearanceLightNavigationBars(false);
    }
}
