// PaisaFlow Login (premium): emerald glow, stacked "card" visual, clean form, trust line.
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import Eye from "lucide-react-native/icons/eye";
import EyeOff from "lucide-react-native/icons/eye-off";
import Lock from "lucide-react-native/icons/lock";
import Wifi from "lucide-react-native/icons/wifi";
import Crown from "lucide-react-native/icons/crown";
import Logo from "../components/Logo";
import { useAuth } from "../context/AuthContext";
import { Button, Input, FormError, haptic } from "../components/ui";
import { colors, fonts, gradients, radius, shadows } from "../theme";
import { API_URL } from "../config";

const native = Platform.OS !== "web";

export function Brand() {
  return <Logo size={42} textSize={26} />;
}

// Soft emerald light at the top of auth screens.
export function AuthGlow() {
  return (
    <View pointerEvents="none" style={styles.glow}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="authGlow" cx="50%" cy="0%" r="70%">
            <Stop offset="0" stopColor={colors.green} stopOpacity="0.22" />
            <Stop offset="0.6" stopColor="#0f3d32" stopOpacity="0.07" />
            <Stop offset="1" stopColor={colors.bg} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#authGlow)" />
      </Svg>
    </View>
  );
}

// Two tilted "cards" — a premium preview of the app instead of a cartoon.
export function CardStack() {
  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 2200,
          useNativeDriver: native,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 2200,
          useNativeDriver: native,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float]);
  const y = float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });

  return (
    <View style={styles.stack}>
      {/* back card */}
      <View style={[styles.backCard, { transform: [{ rotate: "8deg" }] }]}>
        <LinearGradient
          colors={["#1c1708", "#0e0b05"]}
          style={styles.cardFill}
        />
      </View>
      {/* front card */}
      <Animated.View
        style={[
          styles.frontWrap,
          shadows.glow,
          { transform: [{ translateY: y }, { rotate: "-5deg" }] },
        ]}
      >
        <LinearGradient
          colors={gradients.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.frontCard}
        >
          <View pointerEvents="none" style={styles.cardOrb} />
          <View style={styles.cardRow}>
            <Text style={styles.cardBrand}>PAISAFLOW</Text>
            <Crown size={15} color={colors.gold} />
          </View>
          <View style={[styles.cardRow, { marginTop: 14 }]}>
            <LinearGradient colors={gradients.gold} style={styles.chip} />
            <Wifi
              size={16}
              color={colors.cardText}
              style={{ transform: [{ rotate: "90deg" }] }}
            />
          </View>
          <Text style={styles.cardLabel}>Total balance</Text>
          <Text style={styles.cardValue}>
            <Text style={{ fontSize: 16, color: colors.cardText }}>₹</Text>
            48,250
          </Text>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

export function TrustLine() {
  return (
    <View style={styles.trust}>
      <Lock size={12} color={colors.faint} />
      <Text style={styles.trustText}>
        Encrypted login · Your data stays private
      </Text>
    </View>
  );
}

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password)
      return setError("Enter your email and password.");
    setBusy(true);
    setError("");
    const res = await login(email.trim().toLowerCase(), password);
    setBusy(false);
    if (!res.success) setError(res.message);
    else haptic.success();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <AuthGlow />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.wrap}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Brand />
          <CardStack />

          <View style={{ gap: 6, marginBottom: 22 }}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={[fonts.small, { fontSize: 14 }]}>
              Log in to see where your money goes.
            </Text>
          </View>

          <View style={{ gap: 16 }}>
            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />
            <View>
              <Input
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Your password"
                secureTextEntry={!show}
                autoComplete="password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={submit}
              />
              <Pressable
                onPress={() => {
                  haptic.select();
                  setShow((s) => !s);
                }}
                style={styles.eye}
                hitSlop={12}
                accessibilityLabel={show ? "Hide password" : "Show password"}
              >
                {show ? (
                  <EyeOff size={18} color={colors.muted} />
                ) : (
                  <Eye size={18} color={colors.muted} />
                )}
              </Pressable>
            </View>
            <FormError message={error} />
            <Button
              title="Log in"
              onPress={submit}
              loading={busy}
              style={{ marginTop: 4 }}
            />
          </View>

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.or}>New here?</Text>
            <View style={styles.line} />
          </View>

          <Button
            title="Create a free account"
            variant="secondary"
            onPress={() => navigation.navigate("Register")}
          />

          <View style={{ flex: 1 }} />
          <TrustLine />
          {__DEV__ ? (
            <Text style={styles.server}>Server: {API_URL}</Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const CARD_W = 250;
const CARD_H = 150;

const styles = StyleSheet.create({
  glow: { position: "absolute", top: 0, left: 0, right: 0, height: 420 },
  wrap: { padding: 24, paddingTop: 24, flexGrow: 1 },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "600",
    letterSpacing: -0.8,
  },

  stack: {
    height: CARD_H + 60,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 18,
  },
  backCard: {
    position: "absolute",
    width: CARD_W,
    height: CARD_H,
    borderRadius: radius.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.goldBorder,
    marginLeft: 40,
    marginTop: -14,
  },
  cardFill: { flex: 1 },
  frontWrap: { width: CARD_W, height: CARD_H, borderRadius: radius.xl },
  frontCard: {
    flex: 1,
    borderRadius: radius.xl,
    padding: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.greenBorder,
  },
  cardOrb: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255,255,255,0.05)",
    right: -60,
    top: -80,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardBrand: {
    color: colors.cardText,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 2.2,
  },
  chip: { width: 34, height: 25, borderRadius: 6 },
  cardLabel: { color: colors.cardText, fontSize: 11, marginTop: 14 },
  cardValue: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "300",
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
  },

  eye: { position: "absolute", right: 16, bottom: 17 },

  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 26,
    marginBottom: 16,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderStrong,
  },
  or: { color: colors.muted, fontSize: 12 },

  trust: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 28,
  },
  trustText: { color: colors.faint, fontSize: 11 },
  server: {
    color: colors.faint,
    fontSize: 10,
    textAlign: "center",
    marginTop: 6,
  },
});
