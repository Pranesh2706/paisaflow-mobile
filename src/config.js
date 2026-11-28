// Where the app finds the PaisaFlow API.
//
// Order of priority:
//   1. EXPO_PUBLIC_API_URL  -> set per build profile in eas.json, or in .env.local
//   2. Dev (expo start)     -> your laptop's LAN IP, read from the Metro dev server
//                              address, so you never hard-code 192.168.x.x again
//   3. Fallback             -> the Railway production URL below
import Constants from "expo-constants";

const PROD_API_URL = "https://paisaflow-backend-production.up.railway.app/api";
const DEV_API_PORT = 5000; // backend PORT in backend/.env

// Only private-network / local hosts can reach the backend on your laptop.
// (Tunnel hosts like "abc.exp.direct" can't, so those fall back to Railway.)
const LOCAL_HOST_RE =
  /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/;

function devApiUrl() {
  // e.g. "192.168.1.7:8081" when the phone loads JS from your laptop
  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri ? hostUri.split(":")[0] : null;
  if (!host || !LOCAL_HOST_RE.test(host)) return null;
  return `http://${host}:${DEV_API_PORT}/api`;
}

// Must be read as process.env.EXPO_PUBLIC_* (statically) so Expo can inline it.
const fromEnv = process.env.EXPO_PUBLIC_API_URL;

export const APP_ENV =
  process.env.EXPO_PUBLIC_APP_ENV || (__DEV__ ? "development" : "production");

export const API_URL = (
  fromEnv ||
  (__DEV__ && devApiUrl()) ||
  PROD_API_URL
).replace(/\/+$/, "");

if (__DEV__) {
  console.log(`[config] APP_ENV=${APP_ENV}  API_URL=${API_URL}`);
}
