// Fingerprint / face / phone PIN lock for PaisaFlow (premium lock screen).
// - Asks to unlock when the app opens.
// - Locks again if the app was in the background for more than 30 seconds.
// - If the phone has no fingerprint/face/PIN set up, the app just opens normally.
// The app stays loaded underneath, so nothing is lost while it's locked.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import FingerprintPattern from "lucide-react-native/icons/fingerprint-pattern";
import ScanFace from "lucide-react-native/icons/scan-face";
import LockKeyhole from "lucide-react-native/icons/lock-keyhole";
import { Button, haptic } from "./ui";
import Logo from "./Logo";
import { useAuth } from "../context/AuthContext";
import { colors, radius } from "../theme";

const native = Platform.OS !== "web";
const RELOCK_AFTER_MS = 30 * 1000;

function LockGlow() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="lockGlow" cx="50%" cy="42%" r="55%">
            <Stop offset="0" stopColor={colors.green} stopOpacity="0.16" />
            <Stop offset="0.5" stopColor="#0f3d32" stopOpacity="0.06" />
            <Stop offset="1" stopColor={colors.bg} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#lockGlow)" />
      </Svg>
    </View>
  );
}

export default function AppLock({ children }) {
  const { user, logout } = useAuth();
  const [locked, setLocked] = useState(null); // null = still checking the phone
  const [error, setError] = useState("");
  const [method, setMethod] = useState("pin"); // face | fingerprint | pin
  const available = useRef(false);
  const authenticating = useRef(false);
  const backgroundAt = useRef(null);

  const pulse = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  const doShake = () => {
    shake.setValue(0);
    Animated.sequence(
      [10, -10, 7, -7, 3, 0].map((x) =>
        Animated.timing(shake, {
          toValue: x,
          duration: 55,
          useNativeDriver: native,
        }),
      ),
    ).start();
  };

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
      if (result.success) {
        haptic.success();
        // fade the cover away instead of popping
        Animated.timing(fade, {
          toValue: 0,
          duration: 220,
          useNativeDriver: native,
        }).start(() => {
          setLocked(false);
          fade.setValue(1);
        });
      } else if (
        result.error !== "user_cancel" &&
        result.error !== "system_cancel"
      ) {
        haptic.warn();
        doShake();
        setError("Couldn't verify. Please try again.");
      }
    } catch {
      haptic.warn();
      doShake();
      setError("Couldn't verify. Please try again.");
    } finally {
      authenticating.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // On start: lock only if the phone has a fingerprint, face or screen lock set up.
  useEffect(() => {
    (async () => {
      try {
        // NONE = no lock at all; SECRET = PIN/pattern; BIOMETRIC = fingerprint/face
        const level = await LocalAuthentication.getEnrolledLevelAsync();
        available.current = level > LocalAuthentication.SecurityLevel.NONE;
        const types =
          await LocalAuthentication.supportedAuthenticationTypesAsync().catch(
            () => [],
          );
        const T = LocalAuthentication.AuthenticationType;
        if (level > LocalAuthentication.SecurityLevel.SECRET) {
          setMethod(
            types.includes(T.FACIAL_RECOGNITION) &&
              !types.includes(T.FINGERPRINT)
              ? "face"
              : "fingerprint",
          );
        }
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

  // Gentle breathing ring while locked.
  useEffect(() => {
    if (!locked) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1300,
          useNativeDriver: native,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1300,
          useNativeDriver: native,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [locked, pulse]);

  const Icon =
    method === "face"
      ? ScanFace
      : method === "fingerprint"
        ? FingerprintPattern
        : LockKeyhole;
  const label =
    method === "face"
      ? "Unlock with face"
      : method === "fingerprint"
        ? "Unlock with fingerprint"
        : "Unlock with phone PIN";
  const firstName = (user?.name || "").split(" ")[0];

  return (
    <View style={{ flex: 1 }}>
      {children}
      {locked !== false ? (
        <Animated.View style={[styles.cover, { opacity: fade }]}>
          <LockGlow />
          {locked ? (
            <>
              <View style={styles.logo}>
                <Logo size={30} textSize={19} />
              </View>

              <Animated.View
                style={{
                  alignItems: "center",
                  transform: [{ translateX: shake }],
                }}
              >
                <Pressable
                  onPress={unlock}
                  accessibilityLabel={label}
                  style={styles.iconWrap}
                >
                  <Animated.View
                    style={[
                      styles.halo,
                      {
                        opacity: pulse.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.25, 0.6],
                        }),
                        transform: [
                          {
                            scale: pulse.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0.92, 1.08],
                            }),
                          },
                        ],
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.icon,
                      error && { borderColor: colors.redBorder },
                    ]}
                  >
                    <Icon
                      size={40}
                      color={error ? colors.red : colors.green}
                      strokeWidth={1.6}
                    />
                  </View>
                </Pressable>
              </Animated.View>

              <Text style={styles.title}>
                {firstName
                  ? `Welcome back, ${firstName}`
                  : "PaisaFlow is locked"}
              </Text>
              <Text style={styles.sub}>
                Your money is protected. Verify it's you to continue.
              </Text>
              {error ? <Text style={styles.error}>{error}</Text> : null}

              <View style={styles.actions}>
                <Button title={label} icon={Icon} onPress={unlock} />
                <Pressable
                  onPress={logout}
                  hitSlop={10}
                  style={{ alignSelf: "center", padding: 6 }}
                >
                  <Text style={styles.switch}>Not you? Log out</Text>
                </Pressable>
              </View>
            </>
          ) : null}
        </Animated.View>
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
    padding: 28,
    zIndex: 100,
    elevation: 100,
  },
  logo: { position: "absolute", top: 70, alignSelf: "center" },
  iconWrap: {
    width: 150,
    height: 150,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
  },
  halo: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 1,
    borderColor: colors.greenBorder,
    backgroundColor: "rgba(47,211,154,0.06)",
  },
  icon: {
    width: 96,
    height: 96,
    borderRadius: 32,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.greenBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "600",
    letterSpacing: -0.4,
    textAlign: "center",
  },
  sub: {
    color: colors.muted,
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
    maxWidth: 280,
  },
  error: { color: colors.red, fontSize: 13, marginTop: 12 },
  actions: { position: "absolute", left: 24, right: 24, bottom: 50, gap: 12 },
  switch: { color: colors.muted, fontSize: 13, borderRadius: radius.sm },
});
