# EkagraX

A focus app that limits distracting apps and grows a lily while you focus.

- Daily limits per app, a short breath before opening, a locked app until tomorrow when time is up
- 25 minute focus sessions with a blooming lily and a night garden
- Colour themes and lily styles
- Friend scorecard and 1 v 1 duels by sharing a score code (no server)
- No accounts, no data collection

**Status:** Android passes the end-to-end test on an emulator; not yet tried on a physical phone. iOS has the screens but no app blocking yet. Live groups that sync by themselves are not built.

## Install on Android

1. Download **EkagraX-1.0.apk** from the [latest release](https://github.com/sarvadnya2030/ekagrax/releases/latest).
2. Open it and allow your browser to install apps.
3. Open EkagraX and switch on the permissions it asks for.
4. If the Accessibility switch is greyed out: Settings, Apps, EkagraX, ⋮, **Allow restricted settings**.

Not available for iPhone.

## Build (Android)

    cd app && npm install && npx cap sync android
    cd android && ./gradlew assembleDebug

End-to-end test, with an emulator running and the debug APK installed: `node test/e2e.mjs`
