import { useState } from "react";
import { Platform, Share, Text, View } from "react-native";
import Save from "lucide-react-native/icons/save";
import Share2 from "lucide-react-native/icons/share-2";
import Tags from "lucide-react-native/icons/tags";
import TriangleExclamationPoint from "lucide-react-native/icons/triangle-exclamation-point";
import Minus from "lucide-react-native/icons/minus";
import Plus from "lucide-react-native/icons/plus";
import { useFinance, DEFAULT_SETTINGS } from "../context/FinanceContext";
import { Screen, Card, SectionTitle, Input, Select, FormError, Button, IconButton, Sheet, Toast, Row } from "../components/ui";
import { CURRENCIES, DATE_FORMATS, makeMoney, makeDate, todayISO } from "../lib/format";
import { API_URL } from "../config";
import { colors, fonts } from "../theme";

export default function SettingsScreen({ navigation }) {
  const { settings, updateSettings, resetAll, transactions } = useFinance();
  const [form, setForm] = useState({ ...DEFAULT_SETTINGS, ...settings, openingBalance: String(settings.openingBalance ?? 0) });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState("");
  const [resetError, setResetError] = useState("");

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await updateSettings({
        currency: form.currency,
        dateFormat: form.dateFormat,
        budgetAlertPercent: Number(form.budgetAlertPercent),
        openingBalance: Number(form.openingBalance) || 0,
      });
      setToast("Settings saved");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  // Shares all transactions as CSV text (WhatsApp, Gmail, Drive...).
  const exportCSV = async () => {
    const esc = (v) => {
      const s = v == null ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = [...transactions]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((t) => [t.date, t.name, t.type, t.category, t.amount, t.paymentMethod || "", t.note || ""].map(esc).join(","));
    const csv = ["Date,Title,Type,Category,Amount,Paid via,Note", ...rows].join("\n");
    try {
      await Share.share({ title: `PaisaFlow transactions ${todayISO()}`, message: csv });
    } catch (e) {
      setToast(e.message);
    }
  };

  const doReset = async () => {
    if (resetText !== "RESET") return setResetError("Type RESET in capitals to confirm.");
    try {
      await resetAll();
      setResetOpen(false);
      setResetText("");
      setToast("All finance data deleted");
    } catch (e) {
      setResetError(e.message);
    }
  };

  const alert = Number(form.budgetAlertPercent);

  return (
    <Screen edges={[]} overlay={<Toast message={toast} onDone={() => setToast("")} />}>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Preferences" subtitle="Same settings as the website" />
        <Select label="Currency" value={form.currency} onChange={(v) => setForm({ ...form, currency: v })} options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))} />
        <Text style={fonts.tiny}>Preview: {makeMoney(form.currency)(125000)}</Text>
        <Select label="Date format" value={form.dateFormat} onChange={(v) => setForm({ ...form, dateFormat: v })} options={DATE_FORMATS} />
        <Text style={fonts.tiny}>Preview: {makeDate(form.dateFormat)(todayISO())}</Text>

        <View style={{ gap: 8 }}>
          <Text style={{ color: colors.textSoft, fontSize: 12, fontWeight: "600" }}>Budget alert at</Text>
          <Row>
            <IconButton icon={Minus} color={colors.text} label="Lower" onPress={() => setForm({ ...form, budgetAlertPercent: Math.max(50, alert - 5) })} style={{ borderWidth: 1, borderColor: colors.borderStrong }} />
            <Text style={{ flex: 1, textAlign: "center", color: colors.text, fontSize: 22, fontWeight: "800" }}>{alert}%</Text>
            <IconButton icon={Plus} color={colors.text} label="Higher" onPress={() => setForm({ ...form, budgetAlertPercent: Math.min(100, alert + 5) })} style={{ borderWidth: 1, borderColor: colors.borderStrong }} />
          </Row>
          <Text style={fonts.tiny}>Warn me when a budget reaches this much.</Text>
        </View>

        <Input
          label="Opening balance"
          value={form.openingBalance}
          onChangeText={(v) => setForm({ ...form, openingBalance: v.replace(/[^0-9.-]/g, "") })}
          keyboardType={Platform.OS === "ios" ? "numbers-and-punctuation" : "numeric"}
        />
        <Text style={fonts.tiny}>Money you had before you started tracking.</Text>
        <FormError message={error} />
        <Button title="Save settings" icon={Save} onPress={save} loading={saving} />
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionTitle title="Your data" subtitle={`${transactions.length} transactions saved on your PaisaFlow server`} />
        <Button title="Share transactions (CSV)" icon={Share2} variant="secondary" onPress={exportCSV} disabled={!transactions.length} />
        <Button title="Manage categories" icon={Tags} variant="secondary" onPress={() => navigation.navigate("Categories")} />
      </Card>

      <Card style={{ gap: 10, borderColor: "#4a2a31" }}>
        <SectionTitle title="Danger zone" subtitle="This can't be undone" />
        <Text style={fonts.small}>Deletes all transactions, budgets, goals and recurring items. Your login stays.</Text>
        <Button title="Reset all data" icon={TriangleExclamationPoint} variant="danger" onPress={() => { setResetError(""); setResetText(""); setResetOpen(true); }} />
      </Card>

      <Text style={[fonts.tiny, { textAlign: "center", color: colors.faint }]}>Server: {API_URL}</Text>

      <Sheet open={resetOpen} onClose={() => setResetOpen(false)} title="Reset all data?" subtitle="This permanently deletes your finance data.">
        <Text style={fonts.small}>Type RESET to confirm.</Text>
        <Input value={resetText} onChangeText={setResetText} placeholder="RESET" autoCapitalize="characters" />
        <FormError message={resetError} />
        <Button title="Delete everything" variant="danger" onPress={doReset} disabled={resetText !== "RESET"} />
      </Sheet>
    </Screen>
  );
}
