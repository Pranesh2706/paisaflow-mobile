import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import ChartNoAxesCombined from "lucide-react-native/icons/chart-no-axes-combined";
import { useFinance } from "../context/FinanceContext";
import { Screen, Header, Card, SectionTitle, Segmented, EmptyState, Progress, Row } from "../components/ui";
import { Bars, Donut, AreaLine, Legend } from "../components/Charts";
import { totals } from "../lib/stats";
import { lastMonths, monthName, currencySymbol } from "../lib/format";
import { colors, fonts } from "../theme";

const fallback = ["#10b981", "#818cf8", "#f59e0b", "#f472b6", "#60a5fa", "#a78bfa", "#f87171", "#38bdf8"];

function Stat({ label, value, hint, color = colors.text }) {
  return (
    <Card style={{ flex: 1, padding: 14 }}>
      <Text style={fonts.tiny}>{label}</Text>
      <Text style={{ color, fontWeight: "800", fontSize: 18, marginTop: 8 }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {hint ? <Text style={[fonts.tiny, { marginTop: 4 }]}>{hint}</Text> : null}
    </Card>
  );
}

export default function AnalyticsScreen() {
  const { transactions, categoryByName, settings, money, refreshing, refresh } = useFinance();
  const [range, setRange] = useState(6);
  const symbol = currencySymbol(settings.currency).trim();

  const months = useMemo(() => lastMonths(range), [range]);
  const inRange = useMemo(() => transactions.filter((t) => months.includes(t.date?.slice(0, 7))), [transactions, months]);
  const series = months.map((m) => {
    const s = totals(transactions, m);
    return { key: m, label: monthName(m, true), income: s.income, expense: s.expense, savings: s.savings };
  });
  const sum = totals(inRange);
  const withSpend = series.filter((s) => s.expense > 0);
  const peak = withSpend.length ? withSpend.reduce((a, b) => (b.expense > a.expense ? b : a)) : null;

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
      .map((c, i) => ({ ...c, color: categoryByName[c.name]?.color || fallback[i % fallback.length] }));
  }, [inRange, categoryByName]);

  const methods = useMemo(() => {
    const map = {};
    inRange.filter((t) => t.type === "expense").forEach((t) => (map[t.paymentMethod || "Not set"] = (map[t.paymentMethod || "Not set"] || 0) + Number(t.amount)));
    return Object.entries(map)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [inRange]);

  const biggest = [...inRange].filter((t) => t.type === "expense").sort((a, b) => b.amount - a.amount).slice(0, 5);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header
        eyebrow="INSIGHTS"
        title="Analytics"
        subtitle={`${monthName(months[0])} – ${monthName(months[months.length - 1])}`}
      />
      <Segmented
        value={range}
        onChange={setRange}
        options={[
          { value: 3, label: "3 months" },
          { value: 6, label: "6 months" },
          { value: 12, label: "12 months" },
        ]}
      />

      {inRange.length === 0 ? (
        <Card>
          <EmptyState icon={ChartNoAxesCombined} title="No data for this period" text="Add or scan some transactions to see your charts here." />
        </Card>
      ) : (
        <>
          <Row gap={10}>
            <Stat label="Income" value={money(sum.income)} hint={`Avg ${money(sum.income / range)}/mo`} color="#39d7a2" />
            <Stat label="Expenses" value={money(sum.expense)} hint={`Avg ${money(sum.expense / range)}/mo`} />
          </Row>
          <Row gap={10}>
            <Stat label="Net savings" value={money(sum.savings)} hint={sum.rate === null ? "No income" : `${sum.rate.toFixed(1)}% saved`} color={sum.savings < 0 ? colors.red : colors.purple} />
            <Stat label="Top spend month" value={peak ? peak.label : "—"} hint={peak ? money(peak.expense) : ""} />
          </Row>

          <Card>
            <SectionTitle title="Income vs expenses" subtitle="Tap a month for exact numbers" />
            <Bars
              data={series}
              money={money}
              symbol={symbol}
              series={[
                { key: "income", name: "In", color: colors.green },
                { key: "expense", name: "Out", color: "#e77b88" },
              ]}
            />
            <Legend
              items={[
                { label: "Income", color: colors.green },
                { label: "Expenses", color: "#e77b88" },
              ]}
            />
          </Card>

          <Card>
            <SectionTitle title="Where it went" subtitle="Expenses by category" />
            {categories.length === 0 ? (
              <Text style={fonts.small}>No expenses in this period.</Text>
            ) : (
              <>
                <Donut data={categories} centerTop={money(sum.expense)} centerBottom={`${range} months`} />
                <View style={{ gap: 12, marginTop: 16 }}>
                  {categories.map((c) => (
                    <View key={c.name} style={{ gap: 6 }}>
                      <Row gap={8}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.color }} />
                        <Text style={{ color: "#aab5c2", fontSize: 12, flex: 1 }}>
                          {c.name} <Text style={{ color: colors.faint }}>· {c.count}</Text>
                        </Text>
                        <Text style={{ color: colors.text, fontSize: 12, fontWeight: "700" }}>
                          {money(c.amount)} · {((c.amount / sum.expense) * 100).toFixed(0)}%
                        </Text>
                      </Row>
                      <Progress pct={(c.amount / sum.expense) * 100} color={c.color} />
                    </View>
                  ))}
                </View>
              </>
            )}
          </Card>

          <Card>
            <SectionTitle title="Savings trend" subtitle="Income minus expenses each month" />
            <AreaLine data={series.map((s) => ({ label: s.label, value: s.savings }))} color={colors.purple} symbol={symbol} />
          </Card>

          <Card>
            <SectionTitle title="Payment methods" subtitle="How you pay for expenses" />
            <View style={{ gap: 12 }}>
              {methods.map((m, i) => (
                <View key={m.name} style={{ gap: 6 }}>
                  <Row>
                    <Text style={{ color: "#aab5c2", fontSize: 12, flex: 1 }}>{m.name}</Text>
                    <Text style={{ color: colors.text, fontSize: 12, fontWeight: "700" }}>{money(m.amount)}</Text>
                  </Row>
                  <Progress pct={sum.expense ? (m.amount / sum.expense) * 100 : 0} color={fallback[i % fallback.length]} />
                </View>
              ))}
            </View>
          </Card>

          <Card>
            <SectionTitle title="Biggest expenses" subtitle={`Top 5 in the last ${range} months`} />
            {biggest.map((t, i) => (
              <Row key={t.id} style={{ paddingVertical: 10, borderBottomWidth: i === biggest.length - 1 ? 0 : 1, borderBottomColor: "#222d38" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }} numberOfLines={1}>
                    {t.name}
                  </Text>
                  <Text style={fonts.tiny}>
                    {t.category} · {monthName(t.date.slice(0, 7), true)}
                  </Text>
                </View>
                <Text style={{ color: colors.text, fontWeight: "700" }}>{money(t.amount)}</Text>
              </Row>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
