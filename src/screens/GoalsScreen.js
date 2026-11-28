import { useLayoutEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Plus from "lucide-react-native/icons/plus";
import Target from "lucide-react-native/icons/target";
import CirclePlus from "lucide-react-native/icons/circle-plus";
import CircleMinus from "lucide-react-native/icons/circle-minus";
import Pencil from "lucide-react-native/icons/pencil";
import { useFinance } from "../context/FinanceContext";
import { Screen, Card, EmptyState, Sheet, Input, DateField, FormError, Button, IconButton, Progress, Toast, confirm, Row } from "../components/ui";
import { IconByName } from "../components/CategoryIcon";
import { PiggyArt } from "../components/Illustrations";
import { daysUntil, currencySymbol } from "../lib/format";
import { colors, fonts } from "../theme";

const GOAL_ICONS = ["Target", "Home", "Car", "Plane", "GraduationCap", "Smartphone", "Laptop", "Shield", "Gift", "Baby", "PiggyBank", "HeartPulse"];
const GOAL_COLORS = ["#a5a0ff", "#10b981", "#60a5fa", "#f59e0b", "#f472b6", "#38bdf8", "#f87171", "#c084fc"];
const blank = () => ({ name: "", target: "", saved: "", deadline: null, icon: "Target", color: "#a5a0ff" });

export default function GoalsScreen({ navigation }) {
  const { goals, settings, money, fmtDate, add, update, remove, contributeToGoal, refreshing, refresh } = useFinance();
  const [form, setForm] = useState(null);
  const [moneyForm, setMoneyForm] = useState(null); // { goal, mode, amount }
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const symbol = currencySymbol(settings.currency).trim();

  useLayoutEffect(() => {
    navigation.setOptions({ headerRight: () => <IconButton icon={Plus} color={colors.greenSoft} label="New goal" onPress={() => { setError(""); setForm(blank()); }} /> });
  });

  const pct = (g) => (Number(g.target) > 0 ? (Number(g.saved) / Number(g.target)) * 100 : 0);
  const monthly = (g) => {
    if (!g.deadline) return null;
    const left = Number(g.target) - Number(g.saved || 0);
    const d = daysUntil(g.deadline);
    if (d < 0) return null;
    return left > 0 ? left / Math.max(1, Math.ceil(d / 30.4)) : 0;
  };
  const totalSaved = goals.reduce((s, g) => s + Number(g.saved || 0), 0);
  const totalTarget = goals.reduce((s, g) => s + Number(g.target), 0);
  const sorted = [...goals].sort((a, b) => (pct(a) >= 100) - (pct(b) >= 100));

  const save = async () => {
    const target = Number(String(form.target).replace(/,/g, ""));
    const saved = Number(String(form.saved || 0).replace(/,/g, ""));
    if (!form.name.trim()) return setError("Give your goal a name.");
    if (!(target > 0)) return setError("Target must be more than 0.");
    setSaving(true);
    setError("");
    try {
      const payload = { name: form.name.trim(), target, saved, deadline: form.deadline || null, icon: form.icon, color: form.color };
      if (form.id) await update("goals", form.id, payload);
      else await add("goals", payload);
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
    if (mode === "withdraw" && amount > Number(goal.saved || 0)) return setError("You can't take out more than you've saved.");
    setSaving(true);
    setError("");
    try {
      await contributeToGoal(goal, mode === "add" ? amount : -amount);
      const reached = mode === "add" && Number(goal.saved || 0) + amount >= Number(goal.target);
      setToast(reached ? `🎉 You reached “${goal.name}”!` : `${money(amount)} ${mode === "add" ? "added to" : "taken from"} ${goal.name}`);
      setMoneyForm(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (!(await confirm("Delete goal?", `“${form.name}” will be removed.`))) return;
    try {
      await remove("goals", form.id);
      setForm(null);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <Screen edges={[]} overlay={<Toast message={toast} onDone={() => setToast("")} />} refreshing={refreshing} onRefresh={refresh}>
      <Card style={{ backgroundColor: colors.purpleBg, borderColor: "#3d3a6b" }}>
        <Text style={[fonts.tiny, { color: "#c7c3ff" }]}>Saved across {goals.length} goal{goals.length === 1 ? "" : "s"}</Text>
        <Text style={{ color: colors.text, fontSize: 28, fontWeight: "800", marginVertical: 8 }}>{money(totalSaved)}</Text>
        <Progress pct={totalTarget ? (totalSaved / totalTarget) * 100 : 0} color={colors.purple} />
        <Text style={[fonts.tiny, { color: "#c7c3ff", marginTop: 8 }]}>{totalTarget ? `${((totalSaved / totalTarget) * 100).toFixed(0)}% of ${money(totalTarget)}` : "Create your first goal"}</Text>
      </Card>

      {goals.length === 0 ? (
        <Card>
          <View style={{ alignItems: "center", marginTop: 10 }}>
            <PiggyArt />
          </View>
          <EmptyState
            title="No savings goals yet"
            text="Emergency fund, new phone, a trip to Goa: set a target and date, and PaisaFlow tells you how much to save each month."
            action={<Button title="Create a goal" icon={Plus} small onPress={() => { setError(""); setForm(blank()); }} />}
          />
        </Card>
      ) : (
        sorted.map((g) => {
          const p = pct(g);
          const done = p >= 100;
          const per = monthly(g);
          return (
            <Card key={g.id} style={{ gap: 12 }}>
              <Row>
                <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: `${g.color}22`, alignItems: "center", justifyContent: "center" }}>
                  <IconByName name={g.icon} size={20} color={g.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={fonts.h3}>{g.name}</Text>
                  <Text style={fonts.tiny}>{g.deadline ? (daysUntil(g.deadline) < 0 && !done ? `Deadline passed (${fmtDate(g.deadline)})` : `By ${fmtDate(g.deadline)}`) : "No deadline"}</Text>
                </View>
                <IconButton icon={Pencil} size={17} label={`Edit ${g.name}`} onPress={() => { setError(""); setForm({ ...blank(), ...g, target: String(g.target), saved: String(g.saved || 0) }); }} />
              </Row>
              <Row gap={8} style={{ alignItems: "baseline" }}>
                <Text style={{ color: colors.text, fontSize: 22, fontWeight: "800" }}>{money(g.saved || 0)}</Text>
                <Text style={fonts.small}>of {money(g.target)}</Text>
              </Row>
              <Progress pct={p} color={done ? colors.green : g.color} height={7} />
              <Row>
                <Text style={[fonts.tiny, { flex: 1 }]}>{p.toFixed(0)}% saved</Text>
                <Text style={fonts.tiny}>{done ? "Goal reached 🎉" : `${money(Number(g.target) - Number(g.saved || 0))} to go`}</Text>
              </Row>
              {!done && per !== null ? (
                <View style={{ backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderStyle: "dashed", borderColor: colors.borderStrong, padding: 10 }}>
                  <Text style={fonts.small}>
                    Save about <Text style={{ color: colors.text, fontWeight: "700" }}>{money(per)}</Text> a month to reach it on time.
                  </Text>
                </View>
              ) : null}
              <Row gap={10}>
                <Button title="Add money" icon={CirclePlus} small variant="secondary" style={{ flex: 1 }} onPress={() => { setError(""); setMoneyForm({ goal: g, mode: "add", amount: "" }); }} />
                <Button title="Withdraw" icon={CircleMinus} small variant="secondary" style={{ flex: 1 }} disabled={!Number(g.saved)} onPress={() => { setError(""); setMoneyForm({ goal: g, mode: "withdraw", amount: "" }); }} />
              </Row>
            </Card>
          );
        })
      )}

      <Sheet open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? "Edit goal" : "New savings goal"} subtitle="What are you saving for?">
        {form ? (
          <>
            <Input label="Goal name" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholder="e.g. Emergency fund" maxLength={60} />
            <Row gap={12} style={{ alignItems: "flex-start" }}>
              <Input style={{ flex: 1 }} label={`Target (${symbol})`} value={form.target} onChangeText={(v) => setForm({ ...form, target: v.replace(/[^0-9.]/g, "") })} keyboardType="decimal-pad" placeholder="100000" />
              <Input style={{ flex: 1 }} label={`Saved (${symbol})`} value={form.saved} onChangeText={(v) => setForm({ ...form, saved: v.replace(/[^0-9.]/g, "") })} keyboardType="decimal-pad" placeholder="0" />
            </Row>
            <DateField label="Target date (optional)" value={form.deadline} onChange={(v) => setForm({ ...form, deadline: v })} format={fmtDate} allowClear />
            <Text style={fonts.small}>Icon</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {GOAL_ICONS.map((name) => (
                <Pressable
                  key={name}
                  onPress={() => setForm({ ...form, icon: name })}
                  style={{ width: 44, height: 44, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center", borderColor: form.icon === name ? form.color : colors.borderStrong, backgroundColor: form.icon === name ? `${form.color}22` : colors.surface }}
                  accessibilityLabel={name}
                >
                  <IconByName name={name} size={18} color={form.icon === name ? form.color : colors.muted} />
                </Pressable>
              ))}
            </View>
            <Text style={fonts.small}>Colour</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
              {GOAL_COLORS.map((c) => (
                <Pressable key={c} onPress={() => setForm({ ...form, color: c })} accessibilityLabel={c} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, borderWidth: 3, borderColor: form.color === c ? colors.text : "transparent" }} />
              ))}
            </View>
            <FormError message={error} />
            <Button title={form.id ? "Save changes" : "Create goal"} onPress={save} loading={saving} />
            {form.id ? <Button title="Delete goal" variant="danger" onPress={del} /> : null}
          </>
        ) : null}
      </Sheet>

      <Sheet
        open={Boolean(moneyForm)}
        onClose={() => setMoneyForm(null)}
        title={moneyForm?.mode === "withdraw" ? "Withdraw money" : "Add money"}
        subtitle={moneyForm ? `${moneyForm.goal.name}: ${money(moneyForm.goal.saved || 0)} saved so far` : ""}
      >
        {moneyForm ? (
          <>
            <Input label={`Amount (${symbol})`} value={moneyForm.amount} onChangeText={(v) => setMoneyForm({ ...moneyForm, amount: v.replace(/[^0-9.]/g, "") })} keyboardType="decimal-pad" autoFocus placeholder="0" />
            <FormError message={error} />
            <Button title={moneyForm.mode === "withdraw" ? "Withdraw" : "Add to goal"} onPress={saveMoney} loading={saving} />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
