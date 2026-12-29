# EkagraX

A focus app that limits distracting apps and grows a lily while you focus.

- Daily limits per app, a short breath before opening, a full block when time is up
- 25 minute focus sessions with a blooming lily and a night garden
- Colour themes and lily styles
- No accounts, no data collection

**Status:** Android passes the end-to-end test on an emulator; not yet tried on a physical phone. iOS has the screens but no app blocking yet. Group leaderboard and duels are design mockups only (`mockup_v4.html`).

## Build (Android)

    cd app && npm install && npx cap sync android
    cd android && ./gradlew assembleDebug

End-to-end test, with an emulator running and the debug APK installed: `node test/e2e.mjs`
