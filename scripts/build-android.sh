#!/usr/bin/env bash
# Builds the Cadence Android app.
#   1. Static export of the screens (API routes stay on your web deployment) into out-android/
#   2. Syncs it into the Capacitor Android project
#   3. Builds a debug APK with Gradle (needs JDK 21 and the Android SDK; ANDROID_HOME set)
# Usage: scripts/build-android.sh            -> android/app/build/outputs/apk/debug/app-debug.apk
#        scripts/build-android.sh release    -> unsigned release APK and AAB (sign for Play)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
STASH="$ROOT/.android-stash"

# Static export can't include API routes, and the app should open on Today rather than the
# marketing page, so both are moved aside for the build and always put back.
restore() {
  [ -d "$STASH/api" ] && rm -rf app/api && mv "$STASH/api" app/api
  [ -f "$STASH/page.tsx" ] && mv "$STASH/page.tsx" app/page.tsx
  rm -rf "$STASH"
}
trap restore EXIT
[ -d "$STASH" ] && restore
mkdir -p "$STASH"
mv app/api "$STASH/api"
mv app/page.tsx "$STASH/page.tsx"
cat > app/page.tsx <<'TSX'
"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
export default function Start() {
  const router = useRouter();
  useEffect(() => { router.replace("/today/"); }, [router]);
  return null;
}
TSX

echo "› Static export"
rm -rf out out-android
CADENCE_EXPORT=1 npx next build
mv out out-android
restore
trap - EXIT

echo "› Capacitor sync"
[ -d android ] || npx cap add android
npx cap sync android
# Capacitor 9.1 only writes this when a Cordova plugin is installed, but the Gradle project always reads it.
CDV=android/capacitor-cordova-android-plugins/cordova.variables.gradle
[ -f "$CDV" ] || cat > "$CDV" <<'GRADLE'
// Written by scripts/build-android.sh (no Cordova plugins in use).
ext {
  cdvMinSdkVersion = rootProject.hasProperty('minSdkVersion') ? rootProject.ext.minSdkVersion : 24
  cdvPluginPostBuildExtras = []
  cordovaConfig = [:]
}
GRADLE

echo "› Gradle"
cd android
if [ "${1:-}" = "release" ]; then
  ./gradlew --no-daemon assembleRelease bundleRelease
  ls -1 app/build/outputs/apk/release/*.apk app/build/outputs/bundle/release/*.aab
else
  ./gradlew --no-daemon assembleDebug
  ls -1 app/build/outputs/apk/debug/*.apk
fi
