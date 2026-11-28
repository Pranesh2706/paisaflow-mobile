import { useLayoutEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Plus from "lucide-react-native/icons/plus";
import Wallet from "lucide-react-native/icons/wallet";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { useFinance } from "../context/FinanceContext";
import { Screen, Card, SectionTitle, Progress, EmptyState, Sheet, Input, Select, FormError, Button, IconButton, confirm, Row } from "../components/ui";
import CategoryIcon from "../components/CategoryIcon";
import { spentFor, budgetLevel, byCategory } from "../lib/stats";
import { currentMonth, shiftMonth, monthName, currencySymbol } from "../lib/format";
import { colors, fonts } from "../theme";

export default function BudgetsScreen({ navigation }) {
  const { transactions, budgets, categories, categoryByName, settings, money, add, update, remove, refreshing, refresh } = useFinance();
  const [month, setMonth] = useState(currentMonth());
  const [form, setForm] = useState(null); // { id?, category, limit }
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const alertAt = Number(settings.budgetAlertPercent) || 80;
  const rows = budgets
    .map((b) => {
      const spent = spentFor(transactions, b.category, month);
      return { ...b, spent, remaining: Number(b.limit) - spent, ...budgetLevel(spent, Number(b.limit), alertAt) };
    })
    .sort((a, b) => b.pct - a.pct);
  const totalLimit = rows.reduce((s, b) => s + Number(b.limit), 0);
  const totalSpent = rows.reduce((s, b) => s + b.spent, 0);
  const overall = budgetLevel(totalSpent, totalLimit, alertAt);

  const budgeted = new Set(budgets.map((b) => b.category));
  const unbudgeted = byCategory(transactions, month).filter((c) => !budgeted.has(c.name) && categoryByName[c.name]);
  const freeFor = (keep) => categories.filter((c) => c.type === "expense" && (!budgeted.has(c.name) || c.name === keep)).map((c) => c.name);

  const isCurrent = month === currentMonth();
  const [y, m] = month.split("-").map(Number);
  const daysLeft = isCurrent ? new Date(y, m, 0).getDate() - new Date().getDate() + 1 : 0;

  const openNew = (category) => {
    const free = freeFor();
    if (!free.length) return;
    setError("");
    // Suggest the category you spend most on that has no budget yet.
    const suggested = unbudgeted.find((c) => free.includes(c.name))?.name;
    setForm({ category: category || suggested || free[0], limit: "" });
  };

  useLayoutEffect(() => {
    navigation.setOptions({ headerRight: () => <IconButton icon={Plus} color={colors.greenSoft} label="New budget" onPress={() => openNew()} /> });
  });

  const save = async () => {
    const limit = Number(String(form.limit).replace(/,/g, ""));
    if (!(limit > 0)) return setError("Limit must be more than 0.");
    setSaving(true);
    setError("");
    try {
      if (form.id) await update("budgets", form.id, { category: form.category, limit });
      else await add("budgets", { category: form.category, limit });
      setForm(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (!(await confirm("Delete budget?", `The ${form.category} budget will be removed.`))) return;
    try {
      await remove("budgets", form.id);
      setForm(null);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <Screen edges={[]} refreshing={refreshing} onRefresh={refresh}>
      <Row>
        <Pressable onPress={() => setMonth(shiftMonth(month, -1))} hitSlop={8} accessibilityLabel="Previous month">
          <ChevronLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={[fonts.h3, { flex: 1, textAlign: "center" }]}>{monthName(month)}</Text>
        <Pressable onPress={() => !isCurrent && setMonth(shiftMonth(month, 1))} hitSlop={8} style={{ opacity: isCurrent ? 0.3 : 1 }} accessibilityLabel="Next month">
          <ChevronRight size={22} color={colors.text} />
        </Pressable>
      </Row>

      <Card style={{ gap: 10 }}>
        <Row>
          <View style={{ flex: 1 }}>
            <Text style={fonts.tiny}>Spent</Text>
            <Text style={{ color: overall.level === "over" ? colors.red : colors.text, fontSize: 24, fontWeight: "800", marginTop: 4 }}>{money(totalSpent)}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={fonts.tiny}>Budget</Text>
            <Text style={{ color: colors.textSoft, fontSize: 16, fontWeight: "700", marginTop: 4 }}>{money(totalLimit)}</Text>
          </View>
        </Row>
        <Progress pct={overall.pct} level={overall.level} height={8} />
        <Text style={fonts.small}>
          {!totalLimit
            ? "No budgets yet"
            : totalLimit - totalSpent < 0
              ? `Over budget by ${money(totalSpent - totalLimit)}`
              : isCurrent
                ? `${money(totalLimit - totalSpent)} left · about ${money((totalLimit - totalSpent) / daysLeft)} a day for ${daysLeft} day${daysLeft === 1 ? "" : "s"}`
                : `${money(totalLimit - totalSpent)} was left unspent`}
        </Text>
      </Card>

      <Card>
        <SectionTitle title="Category budgets" subtitle={`Alerts at ${alertAt}% · tap to edit`} action={freeFor().length ? "+ Add" : undefined} onAction={() => openNew()} />
        {rows.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No budgets yet"
            text="Set a monthly limit for Food, Shopping or anything else. PaisaFlow warns you before you overspend."
            action={<Button title="Create a budget" icon={Plus} small onPress={() => openNew()} />}
          />
        ) : (
          rows.map((b, i) => (
            <Pressable
              key={b.id}
              onPress={() => {
                setError("");
                setForm({ id: b.id, category: b.category, limit: String(b.limit) });
              }}
              style={{ flexDirection: "row", gap: 12, alignItems: "center", paddingVertical: 12, borderBottomWidth: i === rows.length - 1 ? 0 : 1, borderBottomColor: "#222d38" }}
            >
              <CategoryIcon category={b.category} categoryByName={categoryByName} />
              <View style={{ flex: 1, gap: 7 }}>
                <Row>
                  <Text style={{ color: colors.text, fontWeight: "700", flex: 1 }}>{b.category}</Text>
                  <Text style={{ color: colors.text, fontWeight: "700", fontSize: 12 }}>
                    {money(b.spent)} <Text style={{ color: colors.muted, fontWeight: "500" }}>/ {money(b.limit)}</Text>
                  </Text>
                </Row>
                <Progress pct={b.pct} level={b.level} />
                <Text style={{ fontSize: 11, color: b.level === "over" ? colors.red : b.level === "warn" ? colors.amber : colors.muted }}>
                  {b.level === "over" ? `Over by ${money(-b.remaining)}` : `${money(b.remaining)} left · ${b.pct.toFixed(0)}% used`}
                </Text>
              </View>
            </Pressable>
          ))
        )}
      </Card>

      {unbudgeted.length ? (
        <Card>
          <SectionTitle title="Spending without a budget" subtitle={monthName(month)} />
          {unbudgeted.map((c) => (
            <Row key={c.name} style={{ paddingVertical: 9 }}>
              <CategoryIcon category={c.name} categoryByName={categoryByName} size={15} box={32} />
              <Text style={{ color: colors.textSoft, flex: 1 }}>{c.name}</Text>
              <Text style={{ color: colors.text, fontWeight: "700", marginRight: 6 }}>{money(c.amount)}</Text>
              <Button title="Set" small variant="secondary" onPress={() => openNew(c.name)} />
            </Row>
          ))}
        </Card>
      ) : null}

      <Sheet open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? "Edit budget" : "New budget"} subtitle="This limit repeats every month.">
        {form ? (
          <>
            <Select
              label="Category"
              value={form.category}
              onChange={(v) => setForm({ ...form, category: v })}
              options={freeFor(form.id ? budgets.find((b) => b.id === form.id)?.category : undefined)}
              renderIcon={(name) => <CategoryIcon category={name} categoryByName={categoryByName} size={15} box={30} />}
            />
            <Input
              label={`Monthly limit (${currencySymbol(settings.currency).trim()})`}
              value={form.limit}
              onChangeText={(v) => setForm({ ...form, limit: v.replace(/[^0-9.]/g, "") })}
              keyboardType="decimal-pad"
              placeholder="e.g. 8000"
            />
            <Text style={fonts.tiny}>
              Last month you spent {money(spentFor(transactions, form.category, shiftMonth(currentMonth(), -1)))} on {form.category}.
            </Text>
            <FormError message={error} />
            <Button title={form.id ? "Save changes" : "Create budget"} onPress={save} loading={saving} />
            {form.id ? <Button title="Delete budget" variant="danger" onPress={del} /> : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
