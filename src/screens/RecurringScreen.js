// PaisaFlow Recurring (premium): monthly in/out summary, due-now banner,
// grouped list (Due soon / Upcoming / Paused) with date tiles, one-tap record.
import { useLayoutEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import Plus from "lucide-react-native/icons/plus";
import Repeat from "lucide-react-native/icons/repeat";
import CircleCheck from "lucide-react-native/icons/circle-check";
import BellRing from "lucide-react-native/icons/bell-ring";
import ArrowDownLeft from "lucide-react-native/icons/arrow-down-left";
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right";
import { useFinance } from "../context/FinanceContext";
import {
  Screen,
  Card,
  EmptyState,
  Sheet,
  Input,
  Select,
  DateField,
  TypeSwitch,
  FormError,
  Button,
  IconButton,
  Toast,
  confirm,
  Row,
  Label,
  PressableScale,
  haptic,
} from "../components/ui";
import CategoryIcon from "../components/CategoryIcon";
import { PAYMENT_METHODS } from "./TransactionFormScreen";
import {
  FREQUENCIES,
  daysUntil,
  todayISO,
  currencySymbol,
} from "../lib/format";
import { colors, fonts, radius } from "../theme";

const perMonth = (amount, f) =>
  Number(amount) *
  ({ weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 }[f] || 1);
const blank = () => ({
  name: "",
  amount: "",
  type: "expense",
  category: "",
  frequency: "monthly",
  nextDate: todayISO(),
  paymentMethod: "UPI",
  active: true,
});

function due(iso) {
  const d = daysUntil(iso);
  if (d < 0) return { text: `Overdue ${-d}d`, tone: "over" };
  if (d === 0) return { text: "Due today", tone: "warn" };
  if (d <= 3) return { text: `In ${d} day${d === 1 ? "" : "s"}`, tone: "warn" };
  return { text: `In ${d} days`, tone: "ok" };
}
const TONE = {
  over: [colors.red, colors.redBg],
  warn: [colors.amber, colors.amberBg],
  ok: [colors.textSoft, colors.panelHigh],
};

// "12" over "NOV" — calendar-style date tile.
function DateTile({ iso, tone }) {
  const d = iso ? new Date(`${iso}T12:00:00`) : null;
  const [fg] = TONE[tone] || TONE.ok;
  return (
    <View style={[styles.dateTile, tone !== "ok" && { borderColor: fg }]}>
      <Text
        style={[styles.dateMon, { color: tone === "ok" ? colors.muted : fg }]}
      >
        {d ? d.toLocaleString("en-IN", { month: "short" }).toUpperCase() : "--"}
      </Text>
      <Text style={styles.dateDay}>{d ? d.getDate() : "–"}</Text>
    </View>
  );
}

export default function RecurringScreen({ navigation }) {
  const {
    recurring,
    categories,
    categoryByName,
    settings,
    money,
    fmtDate,
    add,
    update,
    remove,
    postRecurring,
    refreshing,
    refresh,
  } = useFinance();
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState("");

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <IconButton
          icon={Plus}
          color={colors.green}
          label="Add recurring"
          onPress={() => openNew()}
        />
      ),
    });
  });

  const active = recurring.filter((r) => r.active !== false);
  const monthlyOut = active
    .filter((r) => r.type === "expense")
    .reduce((s, r) => s + perMonth(r.amount, r.frequency), 0);
  const monthlyIn = active
    .filter((r) => r.type === "income")
    .reduce((s, r) => s + perMonth(r.amount, r.frequency), 0);
  const dueNow = active.filter((r) => daysUntil(r.nextDate) <= 0);
  const byDate = (a, b) => String(a.nextDate).localeCompare(String(b.nextDate));
  const soon = active.filter((r) => daysUntil(r.nextDate) <= 7).sort(byDate);
  const later = active.filter((r) => daysUntil(r.nextDate) > 7).sort(byDate);
  const paused = recurring.filter((r) => r.active === false);

  const options = categories
    .filter((c) => c.type === (form?.type || "expense"))
    .map((c) => c.name);
  const defaultCategory = (type) =>
    (type === "income"
      ? ["Salary", "Other Income"]
      : ["Utilities", "Others"]
    ).find((n) => options.includes(n)) ||
    options[0] ||
    "Others";

  function openNew() {
    setError("");
    setForm(blank());
  }

  const save = async () => {
    const amount = Number(String(form.amount).replace(/,/g, ""));
    if (!form.name.trim()) return setError("Please enter a name.");
    if (!(amount > 0)) return setError("Amount must be more than 0.");
    const category = options.includes(form.category)
      ? form.category
      : defaultCategory(form.type);
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        amount,
        type: form.type,
        category,
        frequency: form.frequency,
        nextDate: form.nextDate,
        paymentMethod: form.paymentMethod,
        active: form.active !== false,
      };
      if (form.id) await update("recurring", form.id, payload);
      else await add("recurring", payload);
      haptic.success();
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
    if (
      !(await confirm(
        "Delete?",
        `“${form.name}” will stop repeating. Past transactions stay.`,
      ))
    )
      return;
    try {
      await remove("recurring", form.id);
      setForm(null);
    } catch (e) {
      setError(e.message);
    }
  };

  const Item = ({ r }) => {
    const isPaused = r.active === false;
    const d = due(r.nextDate);
    const income = r.type === "income";
    const freq = FREQUENCIES.find((f) => f.value === r.frequency)?.label;
    const [fg, bg] = TONE[d.tone];
    return (
      <PressableScale
        scaleTo={0.985}
        onPress={() => {
          setError("");
          setForm({ ...blank(), ...r, amount: String(r.amount) });
        }}
        style={[
          styles.item,
          isPaused && { opacity: 0.5 },
          d.tone === "over" && !isPaused && { borderColor: colors.redBorder },
        ]}
      >
        <Row gap={12}>
          <DateTile iso={r.nextDate} tone={isPaused ? "ok" : d.tone} />
          <View style={{ flex: 1, gap: 3 }}>
            <Row gap={6}>
              <CategoryIcon
                category={r.category}
                categoryByName={categoryByName}
                size={11}
                box={20}
              />
              <Text style={styles.name} numberOfLines={1}>
                {r.name}
              </Text>
            </Row>
            <Text style={fonts.tiny}>
              {freq}
              {r.paymentMethod ? ` · ${r.paymentMethod}` : ""}
            </Text>
          </View>
          <Text
            style={[styles.amt, { color: income ? colors.green : colors.text }]}
          >
            {income ? "+" : "−"}
            {money(r.amount)}
          </Text>
        </Row>
        {!isPaused ? (
          <Row style={styles.itemFoot}>
            <View style={[styles.tonePill, { backgroundColor: bg }]}>
              <Text style={{ color: fg, fontSize: 11, fontWeight: "600" }}>
                {d.text}
              </Text>
            </View>
            <View style={{ flex: 1 }} />
            <Button
              title="Record"
              icon={CircleCheck}
              small
              variant={d.tone === "ok" ? "secondary" : "primary"}
              loading={busyId === r.id}
              onPress={() => record(r)}
            />
          </Row>
        ) : (
          <Text style={[fonts.tiny, { marginTop: 10, marginLeft: 60 }]}>
            Paused · tap to resume
          </Text>
        )}
      </PressableScale>
    );
  };

  const Group = ({ title, data }) =>
    data.length ? (
      <View style={{ gap: 10 }}>
        <Text style={styles.groupTitle}>
          {title} <Text style={{ color: colors.faint }}>· {data.length}</Text>
        </Text>
        {data.map((r) => (
          <Item key={r.id} r={r} />
        ))}
      </View>
    ) : null;

  return (
    <Screen
      edges={[]}
      overlay={<Toast message={toast} onDone={() => setToast("")} />}
      refreshing={refreshing}
      onRefresh={refresh}
    >
      {/* Summary */}
      <Card style={{ padding: 0 }}>
        <Row gap={0}>
          <View style={styles.sumCol}>
            <Row gap={6}>
              <View style={[styles.sumIcon, { backgroundColor: colors.redBg }]}>
                <ArrowUpRight size={13} color={colors.red} />
              </View>
              <Text style={fonts.tiny}>Bills / month</Text>
            </Row>
            <Text
              style={styles.sumValue}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {money(monthlyOut)}
            </Text>
          </View>
          <View style={[styles.sumCol, styles.sumDivider]}>
            <Row gap={6}>
              <View
                style={[styles.sumIcon, { backgroundColor: colors.greenBg }]}
              >
                <ArrowDownLeft size={13} color={colors.greenSoft} />
              </View>
              <Text style={fonts.tiny}>Income / month</Text>
            </Row>
            <Text
              style={[styles.sumValue, { color: colors.greenSoft }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {money(monthlyIn)}
            </Text>
          </View>
        </Row>
        <View style={styles.sumFoot}>
          <Text style={fonts.tiny}>
            {active.length} active
            {paused.length ? ` · ${paused.length} paused` : ""} · Net{" "}
            {monthlyIn - monthlyOut < 0 ? "−" : "+"}
            {money(Math.abs(monthlyIn - monthlyOut))}/month
          </Text>
        </View>
      </Card>

      {/* Due now */}
      {dueNow.length ? (
        <View style={styles.dueBanner}>
          <Row gap={10}>
            <View style={styles.dueIcon}>
              <BellRing size={17} color={colors.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{ color: colors.amber, fontWeight: "600", fontSize: 14 }}
              >
                {dueNow.length} payment{dueNow.length === 1 ? "" : "s"} due now
              </Text>
              <Text style={[fonts.tiny, { color: "#c9b083", marginTop: 2 }]}>
                {money(dueNow.reduce((s, r) => s + Number(r.amount), 0))} in
                total
              </Text>
            </View>
          </Row>
          <Button
            title="Record all"
            icon={CircleCheck}
            small
            style={{ marginTop: 12 }}
            onPress={async () => {
              for (const r of dueNow) await record(r);
              haptic.success();
            }}
          />
        </View>
      ) : null}

      {recurring.length === 0 ? (
        <Card>
          <EmptyState
            icon={Repeat}
            title="Nothing recurring yet"
            text="Add rent, Netflix, phone recharge, EMIs or your salary. Record each one in a single tap."
            action={
              <Button title="Add one" icon={Plus} small onPress={openNew} />
            }
          />
        </Card>
      ) : (
        <>
          <Group title="Due soon" data={soon} />
          <Group title="Upcoming" data={later} />
          <Group title="Paused" data={paused} />
          <Text style={[fonts.tiny, { textAlign: "center" }]}>
            “Record” adds it to your transactions and moves the date ahead.
          </Text>
        </>
      )}

      <Sheet
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit recurring" : "Add recurring"}
        subtitle="Bills, subscriptions, EMIs or regular income."
      >
        {form ? (
          <>
            <TypeSwitch
              value={form.type}
              onChange={(type) => setForm({ ...form, type })}
            />
            <Input
              label="Name"
              value={form.name}
              onChangeText={(v) => setForm({ ...form, name: v })}
              placeholder="House rent, Netflix, Salary"
              maxLength={80}
            />
            <Input
              label={`Amount (${currencySymbol(settings.currency).trim()})`}
              value={form.amount}
              onChangeText={(v) =>
                setForm({ ...form, amount: v.replace(/[^0-9.]/g, "") })
              }
              keyboardType="decimal-pad"
              placeholder="0"
            />
            <View style={{ gap: 8 }}>
              <Label>Repeats</Label>
              <View style={styles.freqRow}>
                {FREQUENCIES.map((f) => {
                  const on = f.value === form.frequency;
                  return (
                    <Pressable
                      key={f.value}
                      onPress={() => {
                        haptic.select();
                        setForm({ ...form, frequency: f.value });
                      }}
                      style={[styles.freq, on && styles.freqOn]}
                    >
                      <Text
                        style={{
                          color: on ? colors.text : colors.muted,
                          fontSize: 12,
                          fontWeight: "600",
                        }}
                        numberOfLines={1}
                      >
                        {f.value === "quarterly" ? "Quarterly" : f.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <Select
              label="Category"
              value={
                options.includes(form.category)
                  ? form.category
                  : defaultCategory(form.type)
              }
              onChange={(v) => setForm({ ...form, category: v })}
              options={options}
              renderIcon={(name) => (
                <CategoryIcon
                  category={name}
                  categoryByName={categoryByName}
                  size={15}
                  box={30}
                />
              )}
            />
            <Row gap={12} style={{ alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <DateField
                  label="Next due date"
                  value={form.nextDate}
                  onChange={(v) => setForm({ ...form, nextDate: v })}
                  format={fmtDate}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Select
                  label="Paid via"
                  value={form.paymentMethod}
                  onChange={(v) => setForm({ ...form, paymentMethod: v })}
                  options={PAYMENT_METHODS}
                />
              </View>
            </Row>
            {form.id ? (
              <View style={styles.activeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={fonts.h3}>Active</Text>
                  <Text style={fonts.tiny}>Turn off to pause reminders</Text>
                </View>
                <Switch
                  value={form.active !== false}
                  onValueChange={(v) => {
                    haptic.select();
                    setForm({ ...form, active: v });
                  }}
                  trackColor={{
                    true: colors.green,
                    false: colors.borderStrong,
                  }}
                  thumbColor="#fff"
                />
              </View>
            ) : null}
            <FormError message={error} />
            <Button
              title={form.id ? "Save changes" : "Add recurring"}
              onPress={save}
              loading={saving}
            />
            {form.id ? (
              <Button title="Delete" variant="ghost" onPress={del} />
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sumCol: { flex: 1, padding: 16, gap: 8 },
  sumDivider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.borderStrong,
  },
  sumIcon: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  sumValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "300",
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
  sumFoot: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingVertical: 10,
    alignItems: "center",
  },

  dueBanner: {
    backgroundColor: colors.amberBg,
    borderColor: "#4a3a18",
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 14,
  },
  dueIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(240,180,92,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },

  groupTitle: {
    color: colors.textSoft,
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 4,
    marginTop: 4,
  },
  item: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 12,
  },
  itemFoot: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  name: { color: colors.text, fontWeight: "500", fontSize: 15, flex: 1 },
  amt: { fontWeight: "600", fontSize: 15, fontVariant: ["tabular-nums"] },
  tonePill: {
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },

  dateTile: {
    width: 48,
    height: 52,
    borderRadius: 13,
    backgroundColor: colors.panelHigh,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  dateMon: { fontSize: 9, fontWeight: "700", letterSpacing: 1 },
  dateDay: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "500",
    marginTop: 1,
    fontVariant: ["tabular-nums"],
  },

  freqRow: {
    flexDirection: "row",
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  freq: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: radius.sm,
  },
  freqOn: {
    backgroundColor: colors.panelHigh,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  activeRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.panelHigh,
    borderRadius: radius.md,
    padding: 14,
  },
});
