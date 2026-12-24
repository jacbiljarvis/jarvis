#!/usr/bin/env bash
# Requiere: Node 20+, Android Studio (SDK) y JDK 21. La primera vez necesita internet.
set -e
npm install
npm run build
[ -d android ] || npx cap add android
node scripts/apply-android.mjs
npx cap sync android
node scripts/check-android.mjs
(cd android && chmod +x gradlew && ./gradlew assembleDebug)
echo "APK: android/app/build/outputs/apk/debug/app-debug.apk"
echo "Guardá una copia de ~/.android/debug.keystore: es tu firma."
