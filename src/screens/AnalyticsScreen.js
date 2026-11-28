// PaisaFlow Insights (premium): period toggle, big spend number with trend,
// savings curve, category donut, AI tip, income vs expenses, payment methods, top spends.
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import ChartNoAxesCombined from "lucide-react-native/icons/chart-no-axes-combined";
import Sparkles from "lucide-react-native/icons/sparkles";
import ArrowDownRight from "lucide-react-native/icons/arrow-down-right";
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right";
import { useFinance } from "../context/FinanceContext";
import {
  Screen,
  Header,
  Card,
  SectionTitle,
  Segmented,
  EmptyState,
  Progress,
  Row,
  Button,
} from "../components/ui";
import { Bars, Donut, AreaLine, Legend } from "../components/Charts";
import CategoryIcon from "../components/CategoryIcon";
import { totals } from "../lib/stats";
import {
  lastMonths,
  monthName,
  currencySymbol,
  currentMonth,
  shiftMonth,
} from "../lib/format";
import { colors, fonts, radius } from "../theme";

const FALLBACK = [
  "#2fd39a",
  "#d9b56c",
  "#8b86f0",
  "#f0b45c",
  "#60a5fa",
  "#f472b6",
  "#f39b9b",
  "#38bdf8",
];

function Stat({ label, value, hint, color = colors.text }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text
        style={[styles.statValue, { color }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {hint ? <Text style={styles.statHint}>{hint}</Text> : null}
    </View>
  );
}

// One plain-language tip worked out from the numbers (no API call needed).
function localTip({ categories, sum, range, money }) {
  if (!categories.length || !sum.expense) return null;
  const top = categories[0];
  const share = Math.round((top.amount / sum.expense) * 100);
  const perMonth = top.amount / range;
  const save = Math.round(perMonth * 0.1);
  if (sum.rate !== null && sum.rate < 10) {
    return `You're saving ${Math.max(0, sum.rate).toFixed(0)}% of your income. ${top.name} takes ${share}% of spending — trimming it by 10% frees up about ${money(save)} a month.`;
  }
  return `${top.name} is ${share}% of your spending (about ${money(perMonth)} a month). A 10% cut there saves roughly ${money(save * 12)} a year.`;
}

export default function AnalyticsScreen({ navigation }) {
  const { transactions, categoryByName, settings, money, refreshing, refresh } =
    useFinance();
  const [range, setRange] = useState(6);
  const symbol = currencySymbol(settings.currency).trim();

  const months = useMemo(() => lastMonths(range), [range]);
  const prevMonths = useMemo(
    () => lastMonths(range, shiftMonth(currentMonth(), -range)),
    [range],
  );

  const inRange = useMemo(
    () => transactions.filter((t) => months.includes(t.date?.slice(0, 7))),
    [transactions, months],
  );
  const inPrev = useMemo(
    () => transactions.filter((t) => prevMonths.includes(t.date?.slice(0, 7))),
    [transactions, prevMonths],
  );

  const series = months.map((m) => {
    const s = totals(transactions, m);
    return {
      key: m,
      label: monthName(m, true),
      income: s.income,
      expense: s.expense,
      savings: s.savings,
    };
  });
  const sum = totals(inRange);
  const prev = totals(inPrev);
  const change =
    prev.expense > 0
      ? ((sum.expense - prev.expense) / prev.expense) * 100
      : null;
  const withSpend = series.filter((s) => s.expense > 0);
  const peak = withSpend.length
    ? withSpend.reduce((a, b) => (b.expense > a.expense ? b : a))
    : null;

  const categories = useMemo(() => {
    const map = {};
    inRange
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        const k = t.category || "Others";
        map[k] = map[k] || { name: k, amount: 0, count: 0 };
        map[k].amount += Number(t.amount) || 0;
        map[k].count += 1;
      });
    return Object.values(map)
      .sort((a, b) => b.amount - a.amount)
      .map((c, i) => ({
        ...c,
        color: categoryByName[c.name]?.color || FALLBACK[i % FALLBACK.length],
      }));
  }, [inRange, categoryByName]);

  const methods = useMemo(() => {
    const map = {};
    inRange
      .filter((t) => t.type === "expense")
      .forEach(
        (t) =>
          (map[t.paymentMethod || "Not set"] =
            (map[t.paymentMethod || "Not set"] || 0) + Number(t.amount)),
      );
    return Object.entries(map)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [inRange]);

  const biggest = [...inRange]
    .filter((t) => t.type === "expense")
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  const tip = localTip({ categories, sum, range, money });
  const down = change !== null && change <= 0;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header
        eyebrow="Insights"
        title="Analytics"
        subtitle={`${monthName(months[0])} – ${monthName(months[months.length - 1])}`}
      />
      <Segmented
        value={range}
        onChange={setRange}
        options={[
          { value: 3, label: "3M" },
          { value: 6, label: "6M" },
          { value: 12, label: "12M" },
        ]}
      />

      {inRange.length === 0 ? (
        <Card>
          <EmptyState
            icon={ChartNoAxesCombined}
            title="No data for this period"
            text="Add or scan some transactions to see your charts here."
          />
        </Card>
      ) : (
        <>
          {/* Big number + savings curve */}
          <Card>
            <Text style={styles.heroLabel}>
              Spent in the last {range} months
            </Text>
            <Text
              style={styles.heroValue}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {money(sum.expense)}
            </Text>
            {change !== null ? (
              <Row gap={6} style={{ marginTop: 4 }}>
                <View
                  style={[
                    styles.changePill,
                    { backgroundColor: down ? colors.greenBg : colors.redBg },
                  ]}
                >
                  {down ? (
                    <ArrowDownRight size={13} color={colors.greenSoft} />
                  ) : (
                    <ArrowUpRight size={13} color={colors.red} />
                  )}
                  <Text
                    style={{
                      color: down ? colors.greenSoft : colors.red,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {Math.abs(change).toFixed(0)}%
                  </Text>
                </View>
                <Text style={fonts.tiny}>vs previous {range} months</Text>
              </Row>
            ) : null}

            <View style={{ marginTop: 14, marginHorizontal: -4 }}>
              <AreaLine
                data={series.map((s) => ({ label: s.label, value: s.savings }))}
                color={colors.green}
                symbol={symbol}
                height={160}
              />
            </View>
            <Text style={[fonts.tiny, { textAlign: "center", marginTop: 4 }]}>
              Monthly savings · tap a month
            </Text>
          </Card>

          {/* Quick stats */}
          <Row gap={10}>
            <Stat
              label="Income"
              value={money(sum.income)}
              hint={`Avg ${money(sum.income / range)}/mo`}
              color={colors.greenSoft}
            />
            <Stat
              label="Net saved"
              value={money(sum.savings)}
              hint={
                sum.rate === null
                  ? "No income"
                  : `${sum.rate.toFixed(1)}% of income`
              }
              color={sum.savings < 0 ? colors.red : colors.text}
            />
          </Row>
          <Row gap={10}>
            <Stat
              label="Avg spend"
              value={money(sum.expense / range)}
              hint="per month"
            />
            <Stat
              label="Top month"
              value={peak ? peak.label : "—"}
              hint={peak ? money(peak.expense) : ""}
              color={colors.goldSoft}
            />
          </Row>

          {/* AI tip */}
          {tip ? (
            <Card variant="gold">
              <Row gap={12} style={{ alignItems: "flex-start" }}>
                <View style={styles.tipIcon}>
                  <Sparkles size={18} color={colors.gold} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.tipLabel}>AI INSIGHT</Text>
                  <Text style={styles.tipText}>{tip}</Text>
                </View>
              </Row>
              {navigation ? (
                <Button
                  title="Ask PaisaFlow AI"
                  icon={Sparkles}
                  variant="gold"
                  small
                  style={{ marginTop: 14, alignSelf: "flex-start" }}
                  onPress={() => navigation.navigate("AIChat")}
                />
              ) : null}
            </Card>
          ) : null}

          {/* Categories */}
          <Card>
            <SectionTitle
              title="Where it went"
              subtitle="Expenses by category"
            />
            {categories.length === 0 ? (
              <Text style={fonts.small}>No expenses in this period.</Text>
            ) : (
              <>
                <Row gap={18} style={{ alignItems: "center" }}>
                  <Donut
                    data={categories}
                    size={132}
                    thickness={14}
                    centerTop={`${categories.length}`}
                    centerBottom="categories"
                  />
                  <View style={{ flex: 1, gap: 10 }}>
                    {categories.slice(0, 4).map((c) => (
                      <Row key={c.name} gap={8}>
                        <View
                          style={[styles.dot, { backgroundColor: c.color }]}
                        />
                        <Text style={styles.legendName} numberOfLines={1}>
                          {c.name}
                        </Text>
                        <Text style={styles.legendPct}>
                          {((c.amount / sum.expense) * 100).toFixed(0)}%
                        </Text>
                      </Row>
                    ))}
                  </View>
                </Row>

                <View style={styles.divider} />

                <View style={{ gap: 14 }}>
                  {categories.map((c) => (
                    <Row key={c.name} gap={12}>
                      <CategoryIcon
                        category={c.name}
                        categoryByName={categoryByName}
                        box={36}
                        size={16}
                      />
                      <View style={{ flex: 1, gap: 6 }}>
                        <Row gap={6}>
                          <Text style={styles.rowName} numberOfLines={1}>
                            {c.name}
                          </Text>
                          <Text style={styles.rowCount}>
                            {c.count} txn{c.count === 1 ? "" : "s"}
                          </Text>
                          <Text style={styles.rowAmt}>{money(c.amount)}</Text>
                        </Row>
                        <Progress
                          pct={(c.amount / sum.expense) * 100}
                          color={c.color}
                          height={4}
                        />
                      </View>
                    </Row>
                  ))}
                </View>
              </>
            )}
          </Card>

          {/* Income vs expenses */}
          <Card>
            <SectionTitle
              title="Income vs expenses"
              subtitle="Tap a month for exact numbers"
            />
            <Bars
              data={series}
              money={money}
              symbol={symbol}
              series={[
                { key: "income", name: "In", color: colors.green },
                { key: "expense", name: "Out", color: colors.red },
              ]}
            />
            <Legend
              items={[
                { label: "Income", color: colors.green },
                { label: "Expenses", color: colors.red },
              ]}
            />
          </Card>

          {/* Payment methods */}
          {methods.length ? (
            <Card>
              <SectionTitle
                title="Payment methods"
                subtitle="How you pay for expenses"
              />
              <View style={{ gap: 14 }}>
                {methods.map((m, i) => {
                  const pct = sum.expense ? (m.amount / sum.expense) * 100 : 0;
                  return (
                    <View key={m.name} style={{ gap: 6 }}>
                      <Row>
                        <Text style={styles.rowName}>{m.name}</Text>
                        <Text style={styles.rowCount}>{pct.toFixed(0)}%</Text>
                        <Text style={styles.rowAmt}>{money(m.amount)}</Text>
                      </Row>
                      <Progress
                        pct={pct}
                        color={FALLBACK[i % FALLBACK.length]}
                        height={4}
                      />
                    </View>
                  );
                })}
              </View>
            </Card>
          ) : null}

          {/* Biggest expenses */}
          {biggest.length ? (
            <Card>
              <SectionTitle
                title="Biggest expenses"
                subtitle={`Top ${biggest.length} in the last ${range} months`}
              />
              {biggest.map((t, i) => (
                <Row
                  key={t.id}
                  gap={12}
                  style={[
                    styles.bigRow,
                    i === biggest.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <Text style={styles.rank}>{i + 1}</Text>
                  <CategoryIcon
                    category={t.category}
                    categoryByName={categoryByName}
                    box={36}
                    size={16}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowName} numberOfLines={1}>
                      {t.name}
                    </Text>
                    <Text style={fonts.tiny}>
                      {t.category} · {monthName(t.date.slice(0, 7), true)}
                    </Text>
                  </View>
                  <Text style={styles.rowAmt}>{money(t.amount)}</Text>
                </Row>
              ))}
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroLabel: { color: colors.muted, fontSize: 13 },
  heroValue: {
    color: colors.text,
    fontSize: 36,
    fontWeight: "300",
    letterSpacing: -1.2,
    marginTop: 4,
    fontVariant: ["tabular-nums"],
  },
  changePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },

  stat: {
    flex: 1,
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 14,
  },
  statLabel: { color: colors.muted, fontSize: 12 },
  statValue: {
    fontSize: 19,
    fontWeight: "500",
    marginTop: 6,
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
  statHint: { color: colors.faint, fontSize: 11, marginTop: 4 },

  tipIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(217,181,108,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  tipLabel: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1.6,
  },
  tipText: { color: "#d6cfbd", fontSize: 13.5, lineHeight: 19 },

  dot: { width: 8, height: 8, borderRadius: 4 },
  legendName: { color: colors.textSoft, fontSize: 13, flex: 1 },
  legendPct: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: 18,
  },

  rowName: { color: colors.text, fontSize: 14, fontWeight: "500", flex: 1 },
  rowCount: { color: colors.faint, fontSize: 11 },
  rowAmt: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
    minWidth: 70,
    textAlign: "right",
  },

  bigRow: {
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rank: {
    color: colors.faint,
    fontSize: 12,
    width: 14,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
});
