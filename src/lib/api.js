// Every call to the backend goes through here (same idea as the website's api.js).
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import * as ImageManipulator from "expo-image-manipulator";
import { API_URL } from "../config";

const TOKEN_KEY = "paisaflow_token";
const USER_KEY = "paisaflow_user";

const CANT_REACH =
  "Can't reach the PaisaFlow server. Check your internet connection and try again.";

// Login is kept in the phone's secure storage (encrypted).
// The web preview has no SecureStore, so it falls back to localStorage.
export const store = {
  get: (k) =>
    Platform.OS === "web"
      ? Promise.resolve(globalThis.localStorage?.getItem(k) ?? null)
      : SecureStore.getItemAsync(k),
  set: (k, v) =>
    Platform.OS === "web"
      ? Promise.resolve(globalThis.localStorage?.setItem(k, v))
      : SecureStore.setItemAsync(k, v),
  del: (k) =>
    Platform.OS === "web"
      ? Promise.resolve(globalThis.localStorage?.removeItem(k))
      : SecureStore.deleteItemAsync(k),
};

let token = null; // kept in memory so every request doesn't read storage
let onUnauthorized = () => {};

export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

export async function loadSession() {
  token = await store.get(TOKEN_KEY);
  const raw = await store.get(USER_KEY);
  let user = null;
  try {
    user = raw ? JSON.parse(raw) : null;
  } catch {
    user = null;
  }
  return token && user ? { token, user } : null;
}

export async function saveSession(newToken, user) {
  token = newToken;
  await store.set(TOKEN_KEY, newToken);
  await store.set(USER_KEY, JSON.stringify(user));
}

export const saveUser = (user) => store.set(USER_KEY, JSON.stringify(user));

// Replaces only the token (e.g. after a password change the server logs out
// other devices and sends this phone a fresh token).
export async function saveToken(newToken) {
  token = newToken;
  await store.set(TOKEN_KEY, newToken);
}

export async function clearSession() {
  token = null;
  await store.del(TOKEN_KEY);
  await store.del(USER_KEY);
}

export class ApiError extends Error {
  constructor(message, status, errors, { offline = false } = {}) {
    super(message);
    this.status = status; // 0 = server not reachable
    this.errors = errors;
    // true = the request never reached the server (no internet), so it's safe to retry later.
    this.offline = offline;
  }
}

export const isOfflineError = (e) => e instanceof ApiError && e.offline;

async function request(
  path,
  { method = "GET", body, form, timeout = 60000 } = {},
) {
  const headers = {};
  if (!form) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: form || (body ? JSON.stringify(body) : undefined),
      signal: controller.signal,
    });
  } catch (err) {
    // Shows the real reason in the Expo terminal
    console.log("Request failed:", path, err?.name, err?.message);
    if (err?.name === "AbortError") {
      throw new ApiError(
        "The server took too long to respond. Please try again.",
        0,
      );
    }
    throw new ApiError(CANT_REACH, 0, undefined, { offline: true });
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.log(
      "API error:",
      path,
      res.status,
      JSON.stringify(data).slice(0, 200),
    );
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(
      data.message || "Something went wrong.",
      res.status,
      data.errors,
    );
  }
  return data;
}

export const api = (path, options) => request(path, options);

// Photo uploads on the phone use XMLHttpRequest, because Expo's fetch
// can't send React Native file parts ({ uri, name, type }) in FormData
// ("Unsupported FormDataPart implementation").
function uploadForm(path, form, timeout) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}${path}`);
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.timeout = timeout;

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(data);
      if (xhr.status === 401 && token) onUnauthorized();
      reject(
        new ApiError(
          data.message || "Something went wrong.",
          xhr.status,
          data.errors,
        ),
      );
    };
    xhr.onerror = () => {
      console.log("Upload failed:", path);
      reject(new ApiError(CANT_REACH, 0));
    };
    xhr.ontimeout = () =>
      reject(
        new ApiError(
          "The server took too long to read the bill. Please try again.",
          0,
        ),
      );

    xhr.send(form);
  });
}

// Uploads a bill photo for scanning. `photo` = { uri, mimeType }.
export async function uploadBill(photo, categories = []) {
  const form = new FormData();
  form.append("categories", JSON.stringify(categories));

  if (Platform.OS === "web") {
    const blob = await (await fetch(photo.uri)).blob();
    form.append("image", blob, "bill.jpg");
    return request("/scan", { method: "POST", form, timeout: 60000 });
  }

  // Convert any format (HEIC, WEBP, PNG) to a smaller JPEG the server can always read
  const jpg = await ImageManipulator.manipulateAsync(
    photo.uri,
    [{ resize: { width: 1600 } }],
    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG },
  );
  form.append("image", {
    uri: jpg.uri,
    name: "bill.jpg",
    type: "image/jpeg",
  });

  return uploadForm("/scan", form, 60000);
}

// ---------- AI (Gemini, through your backend) ----------
export const ai = {
  status: () => request("/ai/status"),
  insights: (fresh) =>
    request(`/ai/insights${fresh ? "?fresh=1" : ""}`, { timeout: 60000 }),
  chat: (messages) =>
    request("/ai/chat", { method: "POST", body: { messages }, timeout: 60000 }),
};
// Wakes the server (Render free sleeps after 15 min) while the splash shows.
export const warmUpServer = () => fetch(`${API_URL}/health`).catch(() => {});
