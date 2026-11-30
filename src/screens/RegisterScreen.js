// PaisaFlow Register (premium): matches Login — glow, perks row, password strength, trust line.
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ScanLine from "lucide-react-native/icons/scan-line";
import Sparkles from "lucide-react-native/icons/sparkles";
import Target from "lucide-react-native/icons/target";
import Eye from "lucide-react-native/icons/eye";
import EyeOff from "lucide-react-native/icons/eye-off";
import { useAuth } from "../context/AuthContext";
import { utf8Length } from "../lib/format";
import {
  Button,
  Input,
  FormError,
  PressableScale,
  haptic,
} from "../components/ui";
import { colors, fonts, radius } from "../theme";
import { Brand, AuthGlow, TrustLine } from "./LoginScreen";

const PERKS = [
  { Icon: ScanLine, label: "Scan bills", color: colors.green },
  { Icon: Sparkles, label: "AI insights", color: colors.gold },
  { Icon: Target, label: "Budgets", color: colors.purple },
];

// 0-4 score from length and variety.
function strength(pw) {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 10) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s);
}
const STRENGTH = [
  ["", colors.border],
  ["Weak", colors.red],
  ["Okay", colors.amber],
  ["Good", colors.greenSoft],
  ["Strong", colors.green],
];

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      errs.email = "Enter a valid email.";
    // Same rule as the server: 8+ characters, max 72 bytes (bcrypt's limit).
    if (form.password.length < 8) errs.password = "At least 8 characters.";
    else if (utf8Length(form.password) > 72) errs.password = "Too long (max 72 characters).";
    if (form.confirm !== form.password) errs.confirm = "Passwords don't match.";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return haptic.warn();
    setBusy(true);
    setError("");
    const res = await register(
      form.name.trim(),
      form.email.trim().toLowerCase(),
      form.password,
    );
    setBusy(false);
    if (!res.success) {
      setError(res.message);
      if (res.errors) setFieldErrors(res.errors);
    } else haptic.success();
  };

  const score = strength(form.password);
  const [label, color] = STRENGTH[score];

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
          <View style={styles.top}>
            <PressableScale
              onPress={() => navigation.goBack()}
              scaleTo={0.9}
              style={styles.back}
              accessibilityLabel="Back to log in"
            >
              <ChevronLeft size={20} color={colors.text} />
            </PressableScale>
            <Brand />
          </View>

          <View style={{ gap: 6, marginTop: 26 }}>
            <Text style={styles.title}>Create your account</Text>
            <Text style={[fonts.small, { fontSize: 14 }]}>
              Start tracking every rupee in a minute. It's free.
            </Text>
          </View>

          <View style={styles.perks}>
            {PERKS.map(({ Icon, label: l, color: c }) => (
              <View key={l} style={styles.perk}>
                <Icon size={14} color={c} />
                <Text style={styles.perkText}>{l}</Text>
              </View>
            ))}
          </View>

          <View style={{ gap: 14 }}>
            <Input
              label="Full name"
              value={form.name}
              onChangeText={set("name")}
              placeholder="Harish Kumar"
              error={fieldErrors.name}
              autoComplete="name"
              textContentType="name"
            />
            <Input
              label="Email"
              value={form.email}
              onChangeText={set("email")}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              error={fieldErrors.email}
            />

            <View style={{ gap: 8 }}>
              <View>
                <Input
                  label="Password"
                  value={form.password}
                  onChangeText={set("password")}
                  placeholder="At least 8 characters"
                  secureTextEntry={!show}
                  autoComplete="new-password"
                  textContentType="newPassword"
                />
                <Pressable
                  onPress={() => {
                    haptic.select();
                    setShow((s) => !s);
                  }}
                  style={[styles.eye, fieldErrors.password && { bottom: 37 }]}
                  hitSlop={12}
                  accessibilityLabel={show ? "Hide password" : "Show password"}
                >
                  {show ? (
                    <EyeOff size={18} color={colors.muted} />
                  ) : (
                    <Eye size={18} color={colors.muted} />
                  )}
                </Pressable>
                {fieldErrors.password ? (
                  <Text style={styles.fieldError}>{fieldErrors.password}</Text>
                ) : null}
              </View>
              {form.password ? (
                <View style={styles.meterRow}>
                  {[1, 2, 3, 4].map((i) => (
                    <View
                      key={i}
                      style={[
                        styles.meterBar,
                        {
                          backgroundColor:
                            i <= score ? color : colors.panelHigh,
                        },
                      ]}
                    />
                  ))}
                  <Text style={[styles.meterLabel, { color }]}>{label}</Text>
                </View>
              ) : null}
            </View>

            <Input
              label="Confirm password"
              value={form.confirm}
              onChangeText={set("confirm")}
              placeholder="Type it again"
              secureTextEntry={!show}
              autoComplete="new-password"
              textContentType="newPassword"
              error={fieldErrors.confirm}
              returnKeyType="go"
              onSubmitEditing={submit}
            />
            <FormError message={error} />
            <Button
              title="Create account"
              onPress={submit}
              loading={busy}
              style={{ marginTop: 4 }}
            />
          </View>

          <View style={styles.footer}>
            <Text style={fonts.small}>Already have an account? </Text>
            <Pressable
              onPress={() => {
                haptic.select();
                navigation.goBack();
              }}
              hitSlop={8}
            >
              <Text style={styles.link}>Log in</Text>
            </Pressable>
          </View>

          <View style={{ flex: 1 }} />
          <TrustLine />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 24, paddingTop: 16, flexGrow: 1 },
  top: { flexDirection: "row", alignItems: "center", gap: 14 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "600",
    letterSpacing: -0.7,
  },

  perks: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 16,
    marginBottom: 22,
  },
  perk: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  perkText: { color: colors.textSoft, fontSize: 12 },

  eye: { position: "absolute", right: 16, bottom: 17 },
  fieldError: { color: colors.red, fontSize: 12, marginTop: 7 },

  meterRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  meterBar: { flex: 1, height: 4, borderRadius: 2 },
  meterLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginLeft: 6,
    minWidth: 44,
    textAlign: "right",
  },

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 22,
    flexWrap: "wrap",
  },
  link: { color: colors.green, fontWeight: "600", fontSize: 13 },
});
