// Fingerprint / face / phone PIN lock for PaisaFlow.
// - Asks to unlock when the app opens.
// - Locks again if the app was in the background for more than 30 seconds.
// - If the phone has no fingerprint/face/PIN set up, the app just opens normally.
// The app stays loaded underneath, so nothing is lost while it's locked.

import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, Text, View } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import Lock from "lucide-react-native/icons/lock";
import { Button } from "./ui";
import { colors, fonts } from "../theme";

const RELOCK_AFTER_MS = 30 * 1000;

export default function AppLock({ children }) {
  const [locked, setLocked] = useState(null); // null = still checking the phone
  const [error, setError] = useState("");
  const available = useRef(false);
  const authenticating = useRef(false);
  const backgroundAt = useRef(null);

  const unlock = useCallback(async () => {
    if (authenticating.current) return;
    authenticating.current = true;
    setError("");
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock PaisaFlow",
        cancelLabel: "Cancel",
        disableDeviceFallback: false, // lets the user use the phone PIN/pattern too
      });
      if (result.success) setLocked(false);
      else if (
        result.error !== "user_cancel" &&
        result.error !== "system_cancel"
      ) {
        setError("Couldn't verify. Please try again.");
      }
    } catch {
      setError("Couldn't verify. Please try again.");
    } finally {
      authenticating.current = false;
    }
  }, []);

  // On start: lock only if the phone has a fingerprint, face or screen lock set up.
  useEffect(() => {
    (async () => {
      try {
        // NONE = no lock at all; SECRET = PIN/pattern; BIOMETRIC = fingerprint/face
        const level = await LocalAuthentication.getEnrolledLevelAsync();
        available.current = level > LocalAuthentication.SecurityLevel.NONE;
      } catch {
        available.current = false;
      }
      if (available.current) {
        setLocked(true);
        unlock();
      } else {
        setLocked(false);
      }
    })();
  }, [unlock]);

  // Lock again after the app has been in the background for a while.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (!available.current || authenticating.current) return; // the unlock prompt itself changes app state
      if (state === "background") {
        backgroundAt.current = Date.now();
      } else if (state === "active" && backgroundAt.current) {
        const away = Date.now() - backgroundAt.current;
        backgroundAt.current = null;
        if (away > RELOCK_AFTER_MS) {
          setLocked(true);
          unlock();
        }
      }
    });
    return () => sub.remove();
  }, [unlock]);

  return (
    <View style={{ flex: 1 }}>
      {children}
      {locked !== false ? (
        <View style={styles.cover}>
          {locked ? (
            <>
              <View style={styles.icon}>
                <Lock size={34} color={colors.onGreen} />
              </View>
              <Text style={styles.title}>PaisaFlow is locked</Text>
              <Text style={[fonts.small, { textAlign: "center" }]}>
                Use your fingerprint, face or phone PIN to open your money.
              </Text>
              {error ? (
                <Text style={{ color: colors.red, fontSize: 13 }}>{error}</Text>
              ) : null}
              <Button
                title="Unlock"
                onPress={unlock}
                style={{ alignSelf: "stretch", marginTop: 8 }}
              />
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
    zIndex: 100,
    elevation: 100,
  },
  icon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  title: { color: colors.text, fontSize: 20, fontWeight: "800" },
});
