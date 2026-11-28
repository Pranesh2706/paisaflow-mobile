// PaisaFlow Savings Goals (premium): gold hero, goal cards with progress rings,
// monthly plan hint, quick add amounts, refined icon + colour picker.
import { useLayoutEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, G } from "react-native-svg";
import Plus from "lucide-react-native/icons/plus";
import Target from "lucide-react-native/icons/target";
import CirclePlus from "lucide-react-native/icons/circle-plus";
import CircleMinus from "lucide-react-native/icons/circle-minus";
import Pencil from "lucide-react-native/icons/pencil";
import Trophy from "lucide-react-native/icons/trophy";
import CalendarClock from "lucide-react-native/icons/calendar-clock";
import { useFinance } from "../context/FinanceContext";
import {
  Screen,
  Card,
  EmptyState,
  Sheet,
  Input,
  DateField,
  FormError,
  Button,
  IconButton,
  Progress,
  Toast,
  confirm,
  Row,
  Label,
  PressableScale,
  haptic,
} from "../components/ui";
import { IconByName, withAlpha } from "../components/CategoryIcon";
import { daysUntil, currencySymbol } from "../lib/format";
import { colors, fonts, radius } from "../theme";

const GOAL_ICONS = [
  "Target",
  "Home",
  "Car",
  "Plane",
  "GraduationCap",
  "Smartphone",
  "Laptop",
  "Shield",
  "Gift",
  "Baby",
  "PiggyBank",
  "HeartPulse",
];
const GOAL_COLORS = [
  "#d9b56c",
  "#2fd39a",
  "#8b86f0",
  "#60a5fa",
  "#f0b45c",
  "#f472b6",
  "#38bdf8",
  "#f39b9b",
];
const blank = () => ({
  name: "",
  target: "",
  saved: "",
  deadline: null,
  icon: "Target",
  color: GOAL_COLORS[0],
});
const QUICK = [500, 1000, 2000, 5000];

// Icon in the middle of a progress ring.
function RingIcon({ pct, color, icon, size = 58, stroke = 4 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(100, Math.max(0, pct));
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colors.panelHigh}
            strokeWidth={stroke}
            fill="none"
          />
          {p > 0 ? (
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={color}
              strokeWidth={stroke}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${(p / 100) * c} ${c}`}
            />
          ) : null}
        </G>
      </Svg>
      <View
        style={{
          width: size - 16,
          height: size - 16,
          borderRadius: (size - 16) / 2,
          backgroundColor: withAlpha(color, 0.12),
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <IconByName name={icon} size={20} color={color} />
      </View>
    </View>
  );
}

export default function GoalsScreen({ navigation }) {
  const {
    goals,
    settings,
    money,
    fmtDate,
    add,
    update,
    remove,
    contributeToGoal,
    refreshing,
    refresh,
  } = useFinance();
  const [form, setForm] = useState(null);
  const [moneyForm, setMoneyForm] = useState(null); // { goal, mode, amount }
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const symbol = currencySymbol(settings.currency).trim();

  const openNew = () => {
    setError("");
    setForm(blank());
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <IconButton
          icon={Plus}
          color={colors.green}
          label="New goal"
          onPress={openNew}
        />
      ),
    });
  });

  const pct = (g) =>
    Number(g.target) > 0 ? (Number(g.saved) / Number(g.target)) * 100 : 0;
  const monthly = (g) => {
    if (!g.deadline) return null;
    const left = Number(g.target) - Number(g.saved || 0);
    const d = daysUntil(g.deadline);
    if (d < 0) return null;
    return left > 0 ? left / Math.max(1, Math.ceil(d / 30.4)) : 0;
  };
  const totalSaved = goals.reduce((s, g) => s + Number(g.saved || 0), 0);
  const totalTarget = goals.reduce((s, g) => s + Number(g.target), 0);
  const reachedCount = goals.filter((g) => pct(g) >= 100).length;
  const sorted = [...goals].sort((a, b) => (pct(a) >= 100) - (pct(b) >= 100));

  const save = async () => {
    const target = Number(String(form.target).replace(/,/g, ""));
    const saved = Number(String(form.saved || 0).replace(/,/g, ""));
    if (!form.name.trim()) return setError("Give your goal a name.");
    if (!(target > 0)) return setError("Target must be more than 0.");
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        target,
        saved,
        deadline: form.deadline || null,
        icon: form.icon,
        color: form.color,
      };
      if (form.id) await update("goals", form.id, payload);
      else await add("goals", payload);
      haptic.success();
      setForm(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const saveMoney = async () => {
    const amount = Number(String(moneyForm.amount).replace(/,/g, ""));
    const { goal, mode } = moneyForm;
    if (!(amount > 0)) return setError("Enter an amount more than 0.");
    if (mode === "withdraw" && amount > Number(goal.saved || 0))
      return setError("You can't take out more than you've saved.");
    setSaving(true);
    setError("");
    try {
      await contributeToGoal(goal, mode === "add" ? amount : -amount);
      const reached =
        mode === "add" &&
        Number(goal.saved || 0) + amount >= Number(goal.target);
      setToast(
        reached
          ? `You reached “${goal.name}”! 🎉`
          : `${money(amount)} ${mode === "add" ? "added to" : "taken from"} ${goal.name}`,
      );
      setMoneyForm(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (!(await confirm("Delete goal?", `“${form.name}” will be removed.`)))
      return;
    try {
      await remove("goals", form.id);
      setForm(null);
    } catch (e) {
      setError(e.message);
    }
  };

  const overall = totalTarget ? (totalSaved / totalTarget) * 100 : 0;

  return (
    <Screen
      edges={[]}
      overlay={<Toast message={toast} onDone={() => setToast("")} />}
      refreshing={refreshing}
      onRefresh={refresh}
    >
      {/* Hero */}
      <LinearGradient
        colors={["#2a2210", "#14110a", "#0d0b07"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View pointerEvents="none" style={styles.orb} />
        <Row style={{ justifyContent: "space-between" }}>
          <Text style={styles.heroLabel}>
            Saved across {goals.length} goal{goals.length === 1 ? "" : "s"}
          </Text>
          {reachedCount ? (
            <View style={styles.reachedPill}>
              <Trophy size={12} color={colors.gold} />
              <Text
                style={{
                  color: colors.goldSoft,
                  fontSize: 11,
                  fontWeight: "600",
                }}
              >
                {reachedCount} reached
              </Text>
            </View>
          ) : null}
        </Row>
        <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
          {money(totalSaved)}
        </Text>
        <Progress pct={overall} color={colors.gold} height={6} />
        <Text style={styles.heroNote}>
          {totalTarget
            ? `${overall.toFixed(0)}% of ${money(totalTarget)}`
            : "Create your first goal to start saving"}
        </Text>
      </LinearGradient>

      {goals.length === 0 ? (
        <Card>
          <EmptyState
            icon={Target}
            title="What are you saving for?"
            text="Emergency fund, a new phone, a trip to Goa. Set a target and a date, and PaisaFlow tells you how much to put aside each month."
            action={
              <Button
                title="Create a goal"
                icon={Plus}
                small
                onPress={openNew}
              />
            }
          />
        </Card>
      ) : (
        sorted.map((g) => {
          const p = pct(g);
          const done = p >= 100;
          const per = monthly(g);
          const late = g.deadline && daysUntil(g.deadline) < 0 && !done;
          const color = done ? colors.gold : g.color || colors.green;
          return (
            <View
              key={g.id}
              style={[styles.goal, done && { borderColor: colors.goldBorder }]}
            >
              <Row gap={14}>
                <RingIcon pct={p} color={color} icon={g.icon} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.goalName} numberOfLines={1}>
                    {g.name}
                  </Text>
                  <Row gap={5} style={{ marginTop: 3 }}>
                    <CalendarClock
                      size={12}
                      color={late ? colors.red : colors.faint}
                    />
                    <Text style={[fonts.tiny, late && { color: colors.red }]}>
                      {g.deadline
                        ? late
                          ? `Deadline passed · ${fmtDate(g.deadline)}`
                          : `By ${fmtDate(g.deadline)}`
                        : "No deadline"}
                    </Text>
                  </Row>
                </View>
                <IconButton
                  icon={Pencil}
                  size={16}
                  label={`Edit ${g.name}`}
                  style={{ backgroundColor: colors.panelHigh }}
                  onPress={() => {
                    setError("");
                    setForm({
                      ...blank(),
                      ...g,
                      target: String(g.target),
                      saved: String(g.saved || 0),
                    });
                  }}
                />
              </Row>

              <Row style={{ alignItems: "flex-end", marginTop: 16 }}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={styles.saved}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {money(g.saved || 0)}
                  </Text>
                  <Text style={fonts.tiny}>of {money(g.target)}</Text>
                </View>
                {done ? (
                  <View style={styles.donePill}>
                    <Trophy size={13} color={colors.gold} />
                    <Text
                      style={{
                        color: colors.goldSoft,
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      Reached
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.pct, { color }]}>{p.toFixed(0)}%</Text>
                )}
              </Row>
              <View style={{ marginTop: 10 }}>
                <Progress pct={p} color={color} height={6} />
              </View>

              {!done ? (
                <Text style={[fonts.small, { marginTop: 10 }]}>
                  {money(Number(g.target) - Number(g.saved || 0))} to go
                  {per !== null ? (
                    <Text>
                      {" · save "}
                      <Text style={{ color: colors.text, fontWeight: "600" }}>
                        {money(per)}
                      </Text>
                      {"/month"}
                    </Text>
                  ) : null}
                </Text>
              ) : null}

              <Row gap={10} style={{ marginTop: 14 }}>
                <Button
                  title="Add money"
                  icon={CirclePlus}
                  small
                  style={{ flex: 1 }}
                  variant={done ? "secondary" : "primary"}
                  onPress={() => {
                    setError("");
                    setMoneyForm({ goal: g, mode: "add", amount: "" });
                  }}
                />
                <Button
                  title="Withdraw"
                  icon={CircleMinus}
                  small
                  variant="secondary"
                  style={{ flex: 1 }}
                  disabled={!Number(g.saved)}
                  onPress={() => {
                    setError("");
                    setMoneyForm({ goal: g, mode: "withdraw", amount: "" });
                  }}
                />
              </Row>
            </View>
          );
        })
      )}

      {/* Create / edit goal */}
      <Sheet
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit goal" : "New savings goal"}
        subtitle="What are you saving for?"
      >
        {form ? (
          <>
            <View style={styles.preview}>
              <RingIcon
                pct={pct({ target: form.target, saved: form.saved })}
                color={form.color}
                icon={form.icon}
                size={52}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.goalName} numberOfLines={1}>
                  {form.name || "Your goal"}
                </Text>
                <Text style={fonts.tiny}>
                  {form.target
                    ? `Target ${money(Number(form.target) || 0)}`
                    : "Set a target below"}
                </Text>
              </View>
            </View>
            <Input
              label="Goal name"
              value={form.name}
              onChangeText={(v) => setForm({ ...form, name: v })}
              placeholder="Emergency fund"
              maxLength={60}
            />
            <Row gap={12} style={{ alignItems: "flex-start" }}>
              <Input
                style={{ flex: 1 }}
                label={`Target (${symbol})`}
                value={form.target}
                onChangeText={(v) =>
                  setForm({ ...form, target: v.replace(/[^0-9.]/g, "") })
                }
                keyboardType="decimal-pad"
                placeholder="100000"
              />
              <Input
                style={{ flex: 1 }}
                label={`Saved (${symbol})`}
                value={form.saved}
                onChangeText={(v) =>
                  setForm({ ...form, saved: v.replace(/[^0-9.]/g, "") })
                }
                keyboardType="decimal-pad"
                placeholder="0"
              />
            </Row>
            <DateField
              label="Target date (optional)"
              value={form.deadline}
              onChange={(v) => setForm({ ...form, deadline: v })}
              format={fmtDate}
              allowClear
            />

            <Label>Icon</Label>
            <View style={styles.iconGrid}>
              {GOAL_ICONS.map((name) => {
                const on = form.icon === name;
                return (
                  <Pressable
                    key={name}
                    onPress={() => {
                      haptic.select();
                      setForm({ ...form, icon: name });
                    }}
                    style={[
                      styles.iconPick,
                      on && {
                        borderColor: form.color,
                        backgroundColor: withAlpha(form.color, 0.14),
                      },
                    ]}
                    accessibilityLabel={name}
                  >
                    <IconByName
                      name={name}
                      size={18}
                      color={on ? form.color : colors.muted}
                    />
                  </Pressable>
                );
              })}
            </View>

            <Label>Colour</Label>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {GOAL_COLORS.map((c) => {
                const on = form.color === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => {
                      haptic.select();
                      setForm({ ...form, color: c });
                    }}
                    accessibilityLabel={c}
                    style={[styles.swatchRing, on && { borderColor: c }]}
                  >
                    <View style={[styles.swatch, { backgroundColor: c }]} />
                  </Pressable>
                );
              })}
            </View>

            <FormError message={error} />
            <Button
              title={form.id ? "Save changes" : "Create goal"}
              onPress={save}
              loading={saving}
            />
            {form.id ? (
              <Button title="Delete goal" variant="ghost" onPress={del} />
            ) : null}
          </>
        ) : null}
      </Sheet>

      {/* Add / withdraw */}
      <Sheet
        open={Boolean(moneyForm)}
        onClose={() => setMoneyForm(null)}
        title={moneyForm?.mode === "withdraw" ? "Withdraw money" : "Add money"}
        subtitle={
          moneyForm
            ? `${moneyForm.goal.name}: ${money(moneyForm.goal.saved || 0)} saved so far`
            : ""
        }
      >
        {moneyForm ? (
          <>
            <Input
              label={`Amount (${symbol})`}
              value={moneyForm.amount}
              onChangeText={(v) =>
                setMoneyForm({
                  ...moneyForm,
                  amount: v.replace(/[^0-9.]/g, ""),
                })
              }
              keyboardType="decimal-pad"
              autoFocus
              placeholder="0"
            />
            <Row gap={8} style={{ flexWrap: "wrap" }}>
              {QUICK.map((v) => (
                <PressableScale
                  key={v}
                  scaleTo={0.94}
                  onPress={() =>
                    setMoneyForm({
                      ...moneyForm,
                      amount: String((Number(moneyForm.amount) || 0) + v),
                    })
                  }
                  style={styles.quick}
                >
                  <Text style={styles.quickText}>+{money(v)}</Text>
                </PressableScale>
              ))}
              {moneyForm.mode === "add" &&
              Number(moneyForm.goal.target) >
                Number(moneyForm.goal.saved || 0) ? (
                <PressableScale
                  scaleTo={0.94}
                  onPress={() =>
                    setMoneyForm({
                      ...moneyForm,
                      amount: String(
                        Number(moneyForm.goal.target) -
                          Number(moneyForm.goal.saved || 0),
                      ),
                    })
                  }
                  style={[
                    styles.quick,
                    {
                      borderColor: colors.goldBorder,
                      backgroundColor: colors.goldBg,
                    },
                  ]}
                >
                  <Text style={[styles.quickText, { color: colors.goldSoft }]}>
                    Finish goal
                  </Text>
                </PressableScale>
              ) : null}
            </Row>
            <FormError message={error} />
            <Button
              title={moneyForm.mode === "withdraw" ? "Withdraw" : "Add to goal"}
              onPress={saveMoney}
              loading={saving}
              variant={moneyForm.mode === "withdraw" ? "secondary" : "primary"}
            />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.xl,
    padding: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.goldBorder,
    gap: 10,
  },
  orb: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(232,204,143,0.05)",
    right: -70,
    top: -80,
  },
  heroLabel: { color: "#c9b98f", fontSize: 13 },
  heroValue: {
    color: "#fff",
    fontSize: 34,
    fontWeight: "300",
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
  },
  heroNote: { color: "#c9b98f", fontSize: 12 },
  reachedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,0,0,0.3)",
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },

  goal: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: 16,
  },
  goalName: { color: colors.text, fontSize: 16, fontWeight: "600" },
  saved: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "300",
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
  },
  pct: { fontSize: 18, fontWeight: "500", fontVariant: ["tabular-nums"] },
  donePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.goldBg,
    borderColor: colors.goldBorder,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  preview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.panelHigh,
    borderRadius: radius.lg,
    padding: 12,
  },
  iconGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  iconPick: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  swatchRing: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  swatch: { width: 28, height: 28, borderRadius: 14 },

  quick: {
    backgroundColor: colors.panelHigh,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  quickText: { color: colors.textSoft, fontSize: 13, fontWeight: "500" },
});
