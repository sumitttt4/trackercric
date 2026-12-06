/**
 * Where the app's API routes live. Empty on the web (same origin). The Android app ships the screens
 * inside the APK, so set NEXT_PUBLIC_API_BASE to your deployed site to give it Coach AI, briefs and checkout;
 * without it those calls fail and the app uses its on-device coach.
 */
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";
export const api = (path: string) => `${API_BASE}${path}`;
