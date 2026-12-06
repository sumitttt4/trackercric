import type { CapacitorConfig } from "@capacitor/cli";

/** Android app: the screens ship inside the APK (static export in out-android/), data stays on the phone. */
const config: CapacitorConfig = {
  appId: process.env.CADENCE_APP_ID || "app.cadence.athlete",
  appName: "Cadence",
  webDir: "out-android",
  android: { backgroundColor: "#F9F8F6" },
  // The generated Gradle project always includes the Cordova module; this makes `cap sync` set it up.
  forceCordovaInclusion: true,
};

export default config;
