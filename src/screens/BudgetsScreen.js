// PaisaFlow Budgets (premium): month bar, ring gauge hero with daily allowance,
// category budget cards with status pills, unbudgeted spending, smart limit suggestions.
import { useEffect, useLayoutEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";
import Plus from "lucide-react-native/icons/plus";
import Wallet from "lucide-react-native/icons/wallet";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { useFinance } from "../context/FinanceContext";
import {
  Screen,
  Card,
  SectionTitle,
  Progress,
  EmptyState,
  Sheet,
  Input,
  Select,
  FormError,
  Button,
  IconButton,
  confirm,
  Row,
  PressableScale,
  haptic,
} from "../components/ui";
import CategoryIcon from "../components/CategoryIcon";
import { spentFor, budgetLevel, byCategory } from "../lib/stats";
import {
  currentMonth,
  shiftMonth,
  monthName,
  currencySymbol,
} from "../lib/format";
import { colors, fonts, radius } from "../theme";

const LEVEL = {
  ok: { color: colors.green, bg: colors.greenBg, label: "On track" },
  warn: { color: colors.amber, bg: colors.amberBg, label: "Careful" },
  over: { color: colors.red, bg: colors.redBg, label: "Over" },
};

// Animated ring showing % of the month's budget used.
function Gauge({ pct, level, size = 132, stroke = 12 }) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    let raf;
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / 800);
      setT(1 - Math.pow(1 - p, 3));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [pct]);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const shown = Math.min(100, Math.max(0, pct)) * t;
  const color = LEVEL[level]?.color || colors.green;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colors.panelHigh}
            strokeWidth={stroke}
            fill="none"
          />
          {shown > 0.5 ? (
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={color}
              strokeWidth={stroke}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${(shown / 100) * c} ${c}`}
            />
          ) : null}
        </G>
      </Svg>
      <View style={styles.gaugeCenter}>
        <Text style={styles.gaugePct}>{Math.round(pct * t)}%</Text>
        <Text style={styles.gaugeSub}>used</Text>
      </View>
    </View>
  );
}

function StatusPill({ level }) {
  const l = LEVEL[level] || LEVEL.ok;
  return (
    <View style={[styles.pill, { backgroundColor: l.bg }]}>
      <View style={[styles.pillDot, { backgroundColor: l.color }]} />
      <Text style={{ color: l.color, fontSize: 11, fontWeight: "600" }}>
        {l.label}
      </Text>
    </View>
  );
}

export default function BudgetsScreen({ navigation }) {
  const {
    transactions,
    budgets,
    categories,
    categoryByName,
    settings,
    money,
    add,
    update,
    remove,
    refreshing,
    refresh,
  } = useFinance();
  const [month, setMonth] = useState(currentMonth());
  const [form, setForm] = useState(null); // { id?, category, limit }
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const alertAt = Number(settings.budgetAlertPercent) || 80;
  const rows = budgets
    .map((b) => {
      const spent = spentFor(transactions, b.category, month);
      return {
        ...b,
        spent,
        remaining: Number(b.limit) - spent,
        ...budgetLevel(spent, Number(b.limit), alertAt),
      };
    })
    .sort((a, b) => b.pct - a.pct);
  const totalLimit = rows.reduce((s, b) => s + Number(b.limit), 0);
  const totalSpent = rows.reduce((s, b) => s + b.spent, 0);
  const overall = budgetLevel(totalSpent, totalLimit, alertAt);
  const counts = rows.reduce(
    (acc, b) => ({ ...acc, [b.level]: (acc[b.level] || 0) + 1 }),
    {},
  );

  const budgeted = new Set(budgets.map((b) => b.category));
  const unbudgeted = byCategory(transactions, month).filter(
    (c) => !budgeted.has(c.name) && categoryByName[c.name],
  );
  const freeFor = (keep) =>
    categories
      .filter(
        (c) =>
          c.type === "expense" && (!budgeted.has(c.name) || c.name === keep),
      )
      .map((c) => c.name);

  const isCurrent = month === currentMonth();
  const [y, m] = month.split("-").map(Number);
  const daysLeft = isCurrent
    ? new Date(y, m, 0).getDate() - new Date().getDate() + 1
    : 0;
  const left = totalLimit - totalSpent;

  const openNew = (category) => {
    const free = freeFor();
    if (!free.length) return;
    setError("");
    // Suggest the category you spend most on that has no budget yet.
    const suggested = unbudgeted.find((c) => free.includes(c.name))?.name;
    setForm({ category: category || suggested || free[0], limit: "" });
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: freeFor().length
        ? () => (
            <IconButton
              icon={Plus}
              color={colors.green}
              label="New budget"
              onPress={() => openNew()}
            />
          )
        : undefined,
    });
  });

  const save = async () => {
    const limit = Number(String(form.limit).replace(/,/g, ""));
    if (!(limit > 0)) return setError("Limit must be more than 0.");
    setSaving(true);
    setError("");
    try {
      if (form.id)
        await update("budgets", form.id, { category: form.category, limit });
      else await add("budgets", { category: form.category, limit });
      haptic.success();
      setForm(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (
      !(await confirm(
        "Delete budget?",
        `The ${form.category} budget will be removed.`,
      ))
    )
      return;
    try {
      await remove("budgets", form.id);
      setForm(null);
    } catch (e) {
      setError(e.message);
    }
  };

  // Limit ideas for the sheet, based on last month's spend in that category.
  const lastMonthSpent = form
    ? spentFor(transactions, form.category, shiftMonth(currentMonth(), -1))
    : 0;
  const roundUp = (v) => Math.ceil(v / 500) * 500;
  const ideas =
    lastMonthSpent > 0
      ? [
          ...new Set([
            roundUp(lastMonthSpent * 0.9),
            roundUp(lastMonthSpent),
            roundUp(lastMonthSpent * 1.1),
          ]),
        ]
      : [2000, 5000, 10000];

  return (
    <Screen edges={[]} refreshing={refreshing} onRefresh={refresh}>
      {/* Month switcher */}
      <View style={styles.monthBar}>
        <PressableScale
          onPress={() => setMonth(shiftMonth(month, -1))}
          scaleTo={0.9}
          style={styles.monthBtn}
          accessibilityLabel="Previous month"
        >
          <ChevronLeft size={18} color={colors.text} />
        </PressableScale>
        <Text style={styles.monthTitle}>{monthName(month)}</Text>
        <PressableScale
          onPress={() => !isCurrent && setMonth(shiftMonth(month, 1))}
          disabled={isCurrent}
          scaleTo={0.9}
          style={[styles.monthBtn, isCurrent && { opacity: 0.3 }]}
          accessibilityLabel="Next month"
        >
          <ChevronRight size={18} color={colors.text} />
        </PressableScale>
      </View>

      {/* Overview */}
      {totalLimit ? (
        <Card style={{ padding: 18 }}>
          <Row gap={18}>
            <Gauge pct={overall.pct} level={overall.level} />
            <View style={{ flex: 1, gap: 12 }}>
              <View>
                <Text style={fonts.tiny}>Spent</Text>
                <Text
                  style={[
                    styles.big,
                    {
                      color:
                        overall.level === "over" ? colors.red : colors.text,
                    },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {money(totalSpent)}
                </Text>
              </View>
              <View>
                <Text style={fonts.tiny}>Budget</Text>
                <Text style={styles.mid} numberOfLines={1} adjustsFontSizeToFit>
                  {money(totalLimit)}
                </Text>
              </View>
            </View>
          </Row>

          <View
            style={[
              styles.allowance,
              left < 0 && {
                backgroundColor: colors.redBg,
                borderColor: colors.redBorder,
              },
            ]}
          >
            <Text
              style={[styles.allowanceText, left < 0 && { color: colors.red }]}
            >
              {left < 0
                ? `Over budget by ${money(-left)}`
                : isCurrent
                  ? `${money(left)} left · about ${money(left / Math.max(1, daysLeft))} a day for ${daysLeft} day${daysLeft === 1 ? "" : "s"}`
                  : `${money(left)} was left unspent`}
            </Text>
          </View>

          <Row gap={8} style={{ marginTop: 12 }}>
            {["ok", "warn", "over"].map((k) =>
              counts[k] ? (
                <View
                  key={k}
                  style={[styles.pill, { backgroundColor: LEVEL[k].bg }]}
                >
                  <Text
                    style={{
                      color: LEVEL[k].color,
                      fontSize: 11,
                      fontWeight: "600",
                    }}
                  >
                    {counts[k]} {LEVEL[k].label.toLowerCase()}
                  </Text>
                </View>
              ) : null,
            )}
          </Row>
        </Card>
      ) : null}

      {/* Category budgets */}
      <View>
        <SectionTitle
          title="Category budgets"
          subtitle={`Alerts at ${alertAt}% · tap to edit`}
          action={rows.length && freeFor().length ? "Add" : undefined}
          onAction={() => openNew()}
        />
        {rows.length === 0 ? (
          <Card>
            <EmptyState
              icon={Wallet}
              title="Set your first budget"
              text="Pick a monthly limit for Food, Shopping or anything else. PaisaFlow warns you before you overspend."
              action={
                <Button
                  title="Create a budget"
                  icon={Plus}
                  small
                  onPress={() => openNew()}
                />
              }
            />
          </Card>
        ) : (
          <View style={{ gap: 10 }}>
            {rows.map((b) => {
              const l = LEVEL[b.level] || LEVEL.ok;
              return (
                <PressableScale
                  key={b.id}
                  scaleTo={0.985}
                  onPress={() => {
                    setError("");
                    setForm({
                      id: b.id,
                      category: b.category,
                      limit: String(b.limit),
                    });
                  }}
                  style={[
                    styles.budgetCard,
                    b.level === "over" && { borderColor: colors.redBorder },
                  ]}
                >
                  <Row gap={12}>
                    <CategoryIcon
                      category={b.category}
                      categoryByName={categoryByName}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.catName}>{b.category}</Text>
                      <Text style={styles.catFig}>
                        {money(b.spent)}{" "}
                        <Text style={{ color: colors.muted }}>
                          of {money(b.limit)}
                        </Text>
                      </Text>
                    </View>
                    <StatusPill level={b.level} />
                  </Row>
                  <View style={{ marginTop: 12, gap: 7 }}>
                    <Progress pct={b.pct} level={b.level} height={6} />
                    <Row>
                      <Text
                        style={[
                          styles.catNote,
                          {
                            color: b.level === "ok" ? colors.muted : l.color,
                            flex: 1,
                          },
                        ]}
                      >
                        {b.level === "over"
                          ? `Over by ${money(-b.remaining)}`
                          : `${money(b.remaining)} left`}
                      </Text>
                      <Text style={styles.catNote}>{b.pct.toFixed(0)}%</Text>
                    </Row>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        )}
      </View>

      {/* Spending without a budget */}
      {unbudgeted.length ? (
        <Card>
          <SectionTitle
            title="Spending without a budget"
            subtitle={monthName(month)}
          />
          {unbudgeted.map((c, i) => (
            <Row
              key={c.name}
              style={[
                styles.freeRow,
                i === unbudgeted.length - 1 && { borderBottomWidth: 0 },
              ]}
            >
              <CategoryIcon
                category={c.name}
                categoryByName={categoryByName}
                size={15}
                box={34}
              />
              <Text style={{ color: colors.textSoft, flex: 1, fontSize: 14 }}>
                {c.name}
              </Text>
              <Text style={styles.freeAmt}>{money(c.amount)}</Text>
              <Pressable
                onPress={() => {
                  haptic.tap();
                  openNew(c.name);
                }}
                style={styles.setBtn}
                hitSlop={6}
              >
                <Plus size={13} color={colors.green} />
                <Text
                  style={{
                    color: colors.green,
                    fontSize: 12,
                    fontWeight: "600",
                  }}
                >
                  Set
                </Text>
              </Pressable>
            </Row>
          ))}
        </Card>
      ) : null}

      <Sheet
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit budget" : "New budget"}
        subtitle="This limit repeats every month."
      >
        {form ? (
          <>
            <Select
              label="Category"
              value={form.category}
              onChange={(v) => setForm({ ...form, category: v })}
              options={freeFor(
                form.id
                  ? budgets.find((b) => b.id === form.id)?.category
                  : undefined,
              )}
              renderIcon={(name) => (
                <CategoryIcon
                  category={name}
                  categoryByName={categoryByName}
                  size={15}
                  box={30}
                />
              )}
            />
            <Input
              label={`Monthly limit (${currencySymbol(settings.currency).trim()})`}
              value={form.limit}
              onChangeText={(v) =>
                setForm({ ...form, limit: v.replace(/[^0-9.]/g, "") })
              }
              keyboardType="decimal-pad"
              placeholder="8000"
            />
            <View style={{ gap: 8 }}>
              <Text style={fonts.tiny}>
                {lastMonthSpent > 0
                  ? `Last month you spent ${money(lastMonthSpent)} on ${form.category}. Try:`
                  : "Quick picks:"}
              </Text>
              <Row gap={8} style={{ flexWrap: "wrap" }}>
                {ideas.map((v) => {
                  const on = String(v) === String(form.limit);
                  return (
                    <Pressable
                      key={v}
                      onPress={() => {
                        haptic.select();
                        setForm({ ...form, limit: String(v) });
                      }}
                      style={[styles.idea, on && styles.ideaOn]}
                    >
                      <Text
                        style={{
                          color: on ? colors.greenSoft : colors.textSoft,
                          fontSize: 13,
                          fontWeight: "500",
                        }}
                      >
                        {money(v)}
                      </Text>
                    </Pressable>
                  );
                })}
              </Row>
            </View>
            <FormError message={error} />
            <Button
              title={form.id ? "Save changes" : "Create budget"}
              onPress={save}
              loading={saving}
            />
            {form.id ? (
              <Button title="Delete budget" variant="ghost" onPress={del} />
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  monthBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 6,
  },
  monthBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.panelHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  monthTitle: {
    flex: 1,
    textAlign: "center",
    color: colors.text,
    fontWeight: "600",
    fontSize: 15,
  },

  gaugeCenter: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  gaugePct: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "300",
    letterSpacing: -0.8,
    fontVariant: ["tabular-nums"],
  },
  gaugeSub: { color: colors.muted, fontSize: 11 },
  big: {
    fontSize: 24,
    fontWeight: "300",
    letterSpacing: -0.6,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  mid: {
    color: colors.textSoft,
    fontSize: 17,
    fontWeight: "400",
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },

  allowance: {
    marginTop: 16,
    backgroundColor: colors.greenBg,
    borderColor: colors.greenBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  allowanceText: { color: colors.greenSoft, fontSize: 13, textAlign: "center" },

  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  pillDot: { width: 6, height: 6, borderRadius: 3 },

  budgetCard: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 14,
  },
  catName: { color: colors.text, fontWeight: "500", fontSize: 15 },
  catFig: {
    color: colors.text,
    fontSize: 13,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  catNote: { color: colors.muted, fontSize: 11, fontVariant: ["tabular-nums"] },

  freeRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  freeAmt: {
    color: colors.text,
    fontWeight: "600",
    fontSize: 14,
    marginRight: 4,
    fontVariant: ["tabular-nums"],
  },
  setBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.greenBg,
    borderColor: colors.greenBorder,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  idea: {
    backgroundColor: colors.panelHigh,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  ideaOn: { borderColor: colors.green, backgroundColor: colors.greenBg },
});
