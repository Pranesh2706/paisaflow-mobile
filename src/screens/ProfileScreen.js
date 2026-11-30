// PaisaFlow Profile (premium): emerald identity card with stats, tidy details form,
// locked email row, password section that opens only when needed.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Save from "lucide-react-native/icons/save";
import KeyRound from "lucide-react-native/icons/key-round";
import Lock from "lucide-react-native/icons/lock";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import Mail from "lucide-react-native/icons/mail";
import TrendingUp from "lucide-react-native/icons/trending-up";
import { useAuth } from "../context/AuthContext";
import { useFinance } from "../context/FinanceContext";
import {
  Screen,
  Card,
  SectionTitle,
  Input,
  FormError,
  Button,
  Toast,
  Row,
  Label,
  haptic,
} from "../components/ui";
import { totals } from "../lib/stats";
import { utf8Length } from "../lib/format";
import { colors, fonts, gradients, radius, shadows } from "../theme";

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "P";

export default function ProfileScreen() {
  const { user } = useAuth();
  const { profile, transactions, goals, updateProfile, changePassword, money } =
    useFinance();

  const [form, setForm] = useState({
    name: profile?.name || user?.name || "",
    phone: profile?.phone || "",
    city: profile?.city || "",
    occupation: profile?.occupation || "",
    monthlyIncome: profile?.monthlyIncome ? String(profile.monthlyIncome) : "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [toast, setToast] = useState("");

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const name = form.name || user?.name || "My account";
  const all = totals(transactions);
  const months = new Set(transactions.map((t) => t.date?.slice(0, 7))).size;

  const saveProfile = async () => {
    if (!form.name.trim()) return setError("Name can't be empty.");
    if (form.phone && !/^[+\d][\d\s-]{6,16}$/.test(form.phone.trim()))
      return setError("Enter a valid phone number.");
    setSaving(true);
    setError("");
    try {
      await updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        occupation: form.occupation.trim(),
        monthlyIncome: form.monthlyIncome ? Number(form.monthlyIncome) : null,
      });
      setToast("Profile saved");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async () => {
    if (!pw.current) return setPwError("Enter your current password.");
    // Same rule as the server: 8+ characters, max 72 bytes (bcrypt's limit).
    if (pw.next.length < 8)
      return setPwError("New password must be at least 8 characters.");
    if (utf8Length(pw.next) > 72)
      return setPwError("New password is too long (max 72 characters).");
    if (pw.next === pw.current)
      return setPwError("New password must be different from the current one.");
    if (pw.next !== pw.confirm) return setPwError("New passwords don't match.");
    setPwSaving(true);
    setPwError("");
    try {
      await changePassword(pw.current, pw.next);
      setPw({ current: "", next: "", confirm: "" });
      setPwOpen(false);
      setToast("Password changed");
    } catch (e) {
      setPwError(e.message);
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <Screen
      edges={[]}
      overlay={<Toast message={toast} onDone={() => setToast("")} />}
    >
      {/* Identity card */}
      <View style={[{ borderRadius: radius.xl }, shadows.glow]}>
        <LinearGradient
          colors={gradients.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View pointerEvents="none" style={styles.orb} />
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(name)}</Text>
          </View>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {user?.email}
          </Text>

          <View style={styles.stats}>
            {[
              [transactions.length, "Transactions"],
              [months, "Months"],
              [goals.length, "Goals"],
            ].map(([v, l], i) => (
              <View
                key={l}
                style={[styles.statCol, i > 0 && styles.statDivider]}
              >
                <Text style={styles.statNum}>{v}</Text>
                <Text style={styles.statLabel}>{l}</Text>
              </View>
            ))}
          </View>

          <Row gap={6} style={styles.savedRow}>
            <TrendingUp
              size={14}
              color={all.savings < 0 ? colors.red : colors.greenSoft}
            />
            <Text style={styles.savedText}>
              Saved all-time{" "}
              <Text
                style={{
                  color: all.savings < 0 ? colors.red : "#fff",
                  fontWeight: "600",
                }}
              >
                {money(all.savings)}
              </Text>
            </Text>
          </Row>
        </LinearGradient>
      </View>

      {/* Details */}
      <Card style={{ gap: 14 }}>
        <SectionTitle
          title="Personal details"
          subtitle="Helps PaisaFlow AI give better tips"
        />
        <Input
          label="Full name"
          value={form.name}
          onChangeText={set("name")}
          maxLength={60}
          autoComplete="name"
        />

        <View style={{ gap: 8 }}>
          <Label>Email</Label>
          <View style={styles.locked}>
            <Mail size={16} color={colors.muted} />
            <Text
              style={{ color: colors.textSoft, fontSize: 15, flex: 1 }}
              numberOfLines={1}
            >
              {user?.email || ""}
            </Text>
            <Lock size={14} color={colors.faint} />
          </View>
        </View>

        <Input
          label="Phone"
          value={form.phone}
          onChangeText={set("phone")}
          placeholder="+91 98765 43210"
          keyboardType="phone-pad"
          autoComplete="tel"
        />
        <Row gap={12} style={{ alignItems: "flex-start" }}>
          <Input
            style={{ flex: 1 }}
            label="City"
            value={form.city}
            onChangeText={set("city")}
            placeholder="Chennai"
            maxLength={40}
          />
          <Input
            style={{ flex: 1 }}
            label="Occupation"
            value={form.occupation}
            onChangeText={set("occupation")}
            placeholder="Student"
            maxLength={60}
          />
        </Row>
        <Input
          label="Usual monthly income"
          value={form.monthlyIncome}
          onChangeText={(v) => set("monthlyIncome")(v.replace(/[^0-9.]/g, ""))}
          keyboardType="decimal-pad"
          placeholder="Optional"
        />
        <FormError message={error} />
        <Button
          title="Save profile"
          icon={Save}
          onPress={saveProfile}
          loading={saving}
        />
      </Card>

      {/* Password */}
      <Card style={{ gap: 14 }}>
        <Pressable
          onPress={() => {
            haptic.select();
            setPwOpen((o) => !o);
            setPwError("");
          }}
          style={styles.pwHead}
        >
          <View style={styles.pwIcon}>
            <KeyRound size={17} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={fonts.h3}>Change password</Text>
            <Text style={fonts.tiny}>8 to 72 characters</Text>
          </View>
          <ChevronDown
            size={18}
            color={colors.muted}
            style={{ transform: [{ rotate: pwOpen ? "180deg" : "0deg" }] }}
          />
        </Pressable>

        {pwOpen ? (
          <>
            <Input
              label="Current password"
              value={pw.current}
              onChangeText={(v) => setPw({ ...pw, current: v })}
              secureTextEntry
              autoComplete="current-password"
            />
            <Input
              label="New password"
              value={pw.next}
              onChangeText={(v) => setPw({ ...pw, next: v })}
              secureTextEntry
              autoComplete="new-password"
            />
            <Input
              label="Confirm new password"
              value={pw.confirm}
              onChangeText={(v) => setPw({ ...pw, confirm: v })}
              secureTextEntry
              autoComplete="new-password"
            />
            <FormError message={pwError} />
            <Button
              title="Update password"
              icon={KeyRound}
              variant="gold"
              onPress={savePassword}
              loading={pwSaving}
            />
          </>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.xl,
    padding: 20,
    paddingTop: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.greenBorder,
    alignItems: "center",
  },
  orb: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,255,255,0.045)",
    right: -80,
    top: -100,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: colors.gold,
    backgroundColor: "rgba(0,0,0,0.25)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  avatarText: {
    color: colors.goldSoft,
    fontSize: 26,
    fontWeight: "500",
    letterSpacing: 0.5,
  },
  name: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "600",
    letterSpacing: -0.4,
  },
  email: { color: colors.cardText, fontSize: 13, marginTop: 3 },

  stats: {
    flexDirection: "row",
    alignSelf: "stretch",
    marginTop: 18,
    backgroundColor: "rgba(0,0,0,0.22)",
    borderRadius: radius.md,
    paddingVertical: 12,
  },
  statCol: { flex: 1, alignItems: "center" },
  statDivider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: "rgba(159,216,194,0.25)",
  },
  statNum: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  statLabel: { color: colors.cardText, fontSize: 11, marginTop: 2 },
  savedRow: { marginTop: 14 },
  savedText: { color: colors.cardText, fontSize: 13 },

  locked: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    minHeight: 52,
  },

  pwHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  pwIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.goldBg,
    borderColor: colors.goldBorder,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
