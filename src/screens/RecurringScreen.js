import { useLayoutEffect, useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";
import Plus from "lucide-react-native/icons/plus";
import Repeat from "lucide-react-native/icons/repeat";
import CircleCheck from "lucide-react-native/icons/circle-check";
import { useFinance } from "../context/FinanceContext";
import { Screen, Card, SectionTitle, EmptyState, Sheet, Input, Select, DateField, TypeSwitch, FormError, Button, IconButton, Chip, Toast, confirm, Row } from "../components/ui";
import CategoryIcon from "../components/CategoryIcon";
import { PAYMENT_METHODS } from "./TransactionFormScreen";
import { FREQUENCIES, daysUntil, todayISO, currencySymbol } from "../lib/format";
import { colors, fonts } from "../theme";

const perMonth = (amount, f) => Number(amount) * ({ weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 }[f] || 1);
const blank = () => ({ name: "", amount: "", type: "expense", category: "", frequency: "monthly", nextDate: todayISO(), paymentMethod: "UPI", active: true });

function due(iso) {
  const d = daysUntil(iso);
  if (d < 0) return { text: `Overdue ${-d}d`, tone: "over" };
  if (d === 0) return { text: "Due today", tone: "warn" };
  if (d <= 3) return { text: `In ${d} day${d === 1 ? "" : "s"}`, tone: "warn" };
  return { text: `In ${d} days`, tone: "ok" };
}

export default function RecurringScreen({ navigation }) {
  const { recurring, categories, categoryByName, settings, money, fmtDate, add, update, remove, postRecurring, refreshing, refresh } = useFinance();
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState("");

  useLayoutEffect(() => {
    navigation.setOptions({ headerRight: () => <IconButton icon={Plus} color={colors.greenSoft} label="Add recurring" onPress={() => openNew()} /> });
  });

  const active = recurring.filter((r) => r.active !== false);
  const monthlyOut = active.filter((r) => r.type === "expense").reduce((s, r) => s + perMonth(r.amount, r.frequency), 0);
  const monthlyIn = active.filter((r) => r.type === "income").reduce((s, r) => s + perMonth(r.amount, r.frequency), 0);
  const dueNow = active.filter((r) => daysUntil(r.nextDate) <= 0);
  const sorted = [...recurring].sort((a, b) => (a.active === false) - (b.active === false) || String(a.nextDate).localeCompare(String(b.nextDate)));
  const options = categories.filter((c) => c.type === (form?.type || "expense")).map((c) => c.name);
  const defaultCategory = (type) =>
    (type === "income" ? ["Salary", "Other Income"] : ["Utilities", "Others"]).find((n) => options.includes(n)) || options[0] || "Others";

  function openNew() {
    setError("");
    setForm(blank());
  }

  const save = async () => {
    const amount = Number(String(form.amount).replace(/,/g, ""));
    if (!form.name.trim()) return setError("Please enter a name.");
    if (!(amount > 0)) return setError("Amount must be more than 0.");
    const category = options.includes(form.category) ? form.category : defaultCategory(form.type);
    setSaving(true);
    setError("");
    try {
      const payload = { name: form.name.trim(), amount, type: form.type, category, frequency: form.frequency, nextDate: form.nextDate, paymentMethod: form.paymentMethod, active: form.active !== false };
      if (form.id) await update("recurring", form.id, payload);
      else await add("recurring", payload);
      setForm(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const record = async (r) => {
    setBusyId(r.id);
    try {
      await postRecurring(r);
      setToast(`${r.name} added to transactions`);
    } catch (e) {
      setToast(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const del = async () => {
    if (!(await confirm("Delete?", `“${form.name}” will stop repeating. Past transactions stay.`))) return;
    try {
      await remove("recurring", form.id);
      setForm(null);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <Screen edges={[]} overlay={<Toast message={toast} onDone={() => setToast("")} />} refreshing={refreshing} onRefresh={refresh}>
      <Row gap={10}>
        <Card style={{ flex: 1, padding: 14 }}>
          <Text style={fonts.tiny}>Bills per month</Text>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: "800", marginTop: 6 }} numberOfLines={1} adjustsFontSizeToFit>
            {money(monthlyOut)}
          </Text>
        </Card>
        <Card style={{ flex: 1, padding: 14 }}>
          <Text style={fonts.tiny}>Income per month</Text>
          <Text style={{ color: "#39d7a2", fontSize: 18, fontWeight: "800", marginTop: 6 }} numberOfLines={1} adjustsFontSizeToFit>
            {money(monthlyIn)}
          </Text>
        </Card>
      </Row>

      {dueNow.length ? (
        <Button
          title={`Record ${dueNow.length} due now`}
          icon={CircleCheck}
          onPress={async () => {
            for (const r of dueNow) await record(r);
          }}
        />
      ) : null}

      <Card>
        <SectionTitle title="Bills & subscriptions" subtitle="“Record” adds it to Transactions and moves the date ahead" />
        {sorted.length === 0 ? (
          <EmptyState
            icon={Repeat}
            title="Nothing recurring yet"
            text="Add rent, Netflix, phone recharge, EMIs or your salary. Record each one in a single tap."
            action={<Button title="Add one" icon={Plus} small onPress={openNew} />}
          />
        ) : (
          sorted.map((r, i) => {
            const paused = r.active === false;
            const d = due(r.nextDate);
            return (
              <Pressable
                key={r.id}
                onPress={() => {
                  setError("");
                  setForm({ ...blank(), ...r, amount: String(r.amount) });
                }}
                style={{ paddingVertical: 12, gap: 10, borderBottomWidth: i === sorted.length - 1 ? 0 : 1, borderBottomColor: "#222d38", opacity: paused ? 0.55 : 1 }}
              >
                <Row>
                  <CategoryIcon category={r.category} categoryByName={categoryByName} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={{ color: colors.text, fontWeight: "700" }} numberOfLines={1}>
                      {r.name}
                    </Text>
                    <Text style={fonts.tiny}>
                      {FREQUENCIES.find((f) => f.value === r.frequency)?.label} · {paused ? "Paused" : `Next ${fmtDate(r.nextDate)}`}
                    </Text>
                  </View>
                  <Text style={{ color: r.type === "income" ? "#39d7a2" : colors.text, fontWeight: "700" }}>
                    {r.type === "income" ? "+" : "-"}
                    {money(r.amount)}
                  </Text>
                </Row>
                {!paused ? (
                  <Row style={{ paddingLeft: 52 }}>
                    <Chip text={d.text} tone={d.tone} />
                    <View style={{ flex: 1 }} />
                    <Button title="Record" icon={CircleCheck} small variant="secondary" loading={busyId === r.id} onPress={() => record(r)} />
                  </Row>
                ) : null}
              </Pressable>
            );
          })
        )}
      </Card>

      <Sheet open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? "Edit recurring" : "Add recurring"} subtitle="Bills, subscriptions, EMIs or regular income.">
        {form ? (
          <>
            <TypeSwitch value={form.type} onChange={(type) => setForm({ ...form, type })} />
            <Input label="Name" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholder="e.g. House rent, Netflix, Salary" maxLength={80} />
            <Row gap={12} style={{ alignItems: "flex-start" }}>
              <Input
                style={{ flex: 1 }}
                label={`Amount (${currencySymbol(settings.currency).trim()})`}
                value={form.amount}
                onChangeText={(v) => setForm({ ...form, amount: v.replace(/[^0-9.]/g, "") })}
                keyboardType="decimal-pad"
                placeholder="0"
              />
              <View style={{ flex: 1 }}>
                <Select label="Repeats" value={form.frequency} onChange={(v) => setForm({ ...form, frequency: v })} options={FREQUENCIES} />
              </View>
            </Row>
            <Select
              label="Category"
              value={options.includes(form.category) ? form.category : defaultCategory(form.type)}
              onChange={(v) => setForm({ ...form, category: v })}
              options={options}
              renderIcon={(name) => <CategoryIcon category={name} categoryByName={categoryByName} size={15} box={30} />}
            />
            <Row gap={12} style={{ alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <DateField label="Next due date" value={form.nextDate} onChange={(v) => setForm({ ...form, nextDate: v })} format={fmtDate} />
              </View>
              <View style={{ flex: 1 }}>
                <Select label="Paid via" value={form.paymentMethod} onChange={(v) => setForm({ ...form, paymentMethod: v })} options={PAYMENT_METHODS} />
              </View>
            </Row>
            {form.id ? (
              <Row>
                <Text style={[fonts.body, { flex: 1 }]}>Active</Text>
                <Switch value={form.active !== false} onValueChange={(v) => setForm({ ...form, active: v })} trackColor={{ true: colors.green, false: colors.borderStrong }} thumbColor="#fff" />
              </Row>
            ) : null}
            <FormError message={error} />
            <Button title={form.id ? "Save changes" : "Add recurring"} onPress={save} loading={saving} />
            {form.id ? <Button title="Delete" variant="danger" onPress={del} /> : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
