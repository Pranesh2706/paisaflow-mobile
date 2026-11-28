import { useState } from "react";
import { Text, View } from "react-native";
import Save from "lucide-react-native/icons/save";
import KeyRound from "lucide-react-native/icons/key-round";
import { useAuth } from "../context/AuthContext";
import { useFinance } from "../context/FinanceContext";
import { Screen, Card, SectionTitle, Input, FormError, Button, Toast, Row } from "../components/ui";
import { totals } from "../lib/stats";
import { colors, fonts } from "../theme";

export default function ProfileScreen() {
  const { user } = useAuth();
  const { profile, transactions, goals, updateProfile, changePassword, money } = useFinance();

  const [form, setForm] = useState({
    name: profile?.name || user?.name || "",
    phone: profile?.phone || "",
    city: profile?.city || "",
    occupation: profile?.occupation || "",
    monthlyIncome: profile?.monthlyIncome ? String(profile.monthlyIncome) : "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [toast, setToast] = useState("");

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const name = form.name || user?.name || "My Account";
  const all = totals(transactions);
  const months = new Set(transactions.map((t) => t.date?.slice(0, 7))).size;

  const saveProfile = async () => {
    if (!form.name.trim()) return setError("Name can't be empty.");
    if (form.phone && !/^[+\d][\d\s-]{6,16}$/.test(form.phone.trim())) return setError("Enter a valid phone number.");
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
    if (pw.next.length < 6) return setPwError("New password must be at least 6 characters.");
    if (pw.next !== pw.confirm) return setPwError("New passwords don't match.");
    setPwSaving(true);
    setPwError("");
    try {
      await changePassword(pw.current, pw.next);
      setPw({ current: "", next: "", confirm: "" });
      setToast("Password changed");
    } catch (e) {
      setPwError(e.message);
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <Screen edges={[]} overlay={<Toast message={toast} onDone={() => setToast("")} />}>
      <Card style={{ backgroundColor: colors.greenDeep, borderColor: "#285c4b", alignItems: "center", gap: 6, paddingVertical: 22 }}>
        <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: "#275d50", alignItems: "center", justifyContent: "center", marginBottom: 6 }}>
          <Text style={{ color: "#75e1b9", fontSize: 28, fontWeight: "800" }}>{name.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={fonts.h2}>{name}</Text>
        <Text style={{ color: "#b5c8c0", fontSize: 13 }}>{user?.email}</Text>
        <Row gap={22} style={{ marginTop: 14 }}>
          {[
            [transactions.length, "Transactions"],
            [months, "Months"],
            [goals.length, "Goals"],
          ].map(([v, l]) => (
            <View key={l} style={{ alignItems: "center" }}>
              <Text style={{ color: colors.text, fontWeight: "800", fontSize: 17 }}>{v}</Text>
              <Text style={{ color: "#91b5a7", fontSize: 11 }}>{l}</Text>
            </View>
          ))}
        </Row>
        <Text style={{ color: "#91b5a7", fontSize: 12, marginTop: 8 }}>Saved all-time: {money(all.savings)}</Text>
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Personal details" />
        <Input label="Full name" value={form.name} onChangeText={set("name")} maxLength={60} />
        <Input label="Email" value={user?.email || ""} editable={false} />
        <Input label="Phone" value={form.phone} onChangeText={set("phone")} placeholder="+91 98765 43210" keyboardType="phone-pad" />
        <Input label="City" value={form.city} onChangeText={set("city")} placeholder="e.g. Chennai" maxLength={40} />
        <Input label="Occupation" value={form.occupation} onChangeText={set("occupation")} placeholder="e.g. Student" maxLength={60} />
        <Input label="Usual monthly income" value={form.monthlyIncome} onChangeText={(v) => set("monthlyIncome")(v.replace(/[^0-9.]/g, ""))} keyboardType="decimal-pad" placeholder="Optional" />
        <FormError message={error} />
        <Button title="Save profile" icon={Save} onPress={saveProfile} loading={saving} />
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Change password" subtitle="At least 6 characters" />
        <Input label="Current password" value={pw.current} onChangeText={(v) => setPw({ ...pw, current: v })} secureTextEntry />
        <Input label="New password" value={pw.next} onChangeText={(v) => setPw({ ...pw, next: v })} secureTextEntry />
        <Input label="Confirm new password" value={pw.confirm} onChangeText={(v) => setPw({ ...pw, confirm: v })} secureTextEntry />
        <FormError message={pwError} />
        <Button title="Update password" icon={KeyRound} variant="secondary" onPress={savePassword} loading={pwSaving} />
      </Card>
    </Screen>
  );
}
