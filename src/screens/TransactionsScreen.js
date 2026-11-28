import { useMemo, useState } from "react";
import { Pressable, RefreshControl, SectionList, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Search from "lucide-react-native/icons/search";
import Plus from "lucide-react-native/icons/plus";
import X from "lucide-react-native/icons/x";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import ArrowLeftRight from "lucide-react-native/icons/arrow-left-right";
import SlidersHorizontal from "lucide-react-native/icons/sliders-horizontal";
import { useFinance } from "../context/FinanceContext";
import TransactionRow from "../components/TransactionRow";
import SyncBanner from "../components/SyncBanner";
import { EmptyState, Segmented, Select, Sheet, Button, Row } from "../components/ui";
import { totals } from "../lib/stats";
import { currentMonth, shiftMonth, monthName } from "../lib/format";
import { PAYMENT_METHODS } from "./TransactionFormScreen";
import { colors, fonts } from "../theme";

export default function TransactionsScreen({ navigation }) {
  const { transactions, categories, categoryByName, money, fmtDate, refreshing, refresh } = useFinance();
  const [query, setQuery] = useState("");
  const [month, setMonth] = useState(currentMonth()); // null = all time
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [method, setMethod] = useState("all");
  const [sort, setSort] = useState("newest");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = transactions.filter(
      (t) =>
        (!month || t.date?.startsWith(month)) &&
        (type === "all" || t.type === type) &&
        (category === "all" || t.category === category) &&
        (method === "all" || t.paymentMethod === method) &&
        (!q || t.name?.toLowerCase().includes(q) || t.category?.toLowerCase().includes(q) || t.note?.toLowerCase().includes(q) || String(t.amount).includes(q))
    );
    const by = {
      newest: (a, b) => b.date.localeCompare(a.date) || String(b.createdAt).localeCompare(String(a.createdAt)),
      oldest: (a, b) => a.date.localeCompare(b.date),
      high: (a, b) => b.amount - a.amount,
      low: (a, b) => a.amount - b.amount,
    }[sort];
    return list.sort(by);
  }, [transactions, query, month, type, category, method, sort]);

  // Group by date when sorted by date; one flat list when sorted by amount.
  const sections = useMemo(() => {
    if (sort === "high" || sort === "low") return filtered.length ? [{ title: null, data: filtered }] : [];
    const out = [];
    filtered.forEach((t) => {
      const last = out[out.length - 1];
      if (last && last.title === t.date) last.data.push(t);
      else out.push({ title: t.date, data: [t] });
    });
    return out;
  }, [filtered, sort]);

  const sum = totals(filtered);
  const extraFilters = (category !== "all") + (method !== "all") + (sort !== "newest");
  const hasFilters = query || type !== "all" || extraFilters;
  const clear = () => {
    setQuery("");
    setType("all");
    setCategory("all");
    setMethod("all");
    setSort("newest");
  };

  const header = (
    <View style={{ gap: 12, paddingBottom: 6 }}>
      <Text style={fonts.h1}>Transactions</Text>
      <SyncBanner />

      <View style={styles.search}>
        <Search size={17} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search title, category, note, amount"
          placeholderTextColor={colors.faint}
          style={{ flex: 1, color: colors.text, fontSize: 14, paddingVertical: 10 }}
          returnKeyType="search"
        />
        {query ? (
          <Pressable onPress={() => setQuery("")} hitSlop={10}>
            <X size={16} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <Row>
        <Pressable onPress={() => setMonth(shiftMonth(month || currentMonth(), -1))} style={styles.monthBtn} hitSlop={6} accessibilityLabel="Previous month">
          <ChevronLeft size={18} color={colors.text} />
        </Pressable>
        <Pressable onPress={() => setMonth(month ? null : currentMonth())} style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: colors.text, fontWeight: "700", fontSize: 14 }}>{month ? monthName(month) : "All time"}</Text>
          <Text style={{ color: colors.greenSoft, fontSize: 11, marginTop: 2 }}>{month ? "Tap for all time" : "Tap for this month"}</Text>
        </Pressable>
        <Pressable
          onPress={() => month && month < currentMonth() && setMonth(shiftMonth(month, 1))}
          style={[styles.monthBtn, (!month || month >= currentMonth()) && { opacity: 0.35 }]}
          hitSlop={6}
          accessibilityLabel="Next month"
        >
          <ChevronRight size={18} color={colors.text} />
        </Pressable>
      </Row>

      <Row>
        <View style={{ flex: 1 }}>
          <Segmented
            value={type}
            onChange={setType}
            options={[
              { value: "all", label: "All" },
              { value: "expense", label: "Expenses" },
              { value: "income", label: "Income" },
            ]}
          />
        </View>
        <Pressable onPress={() => setFiltersOpen(true)} style={[styles.filterBtn, extraFilters && { borderColor: colors.green }]} accessibilityLabel="More filters">
          <SlidersHorizontal size={17} color={extraFilters ? colors.greenSoft : colors.textSoft} />
          {extraFilters ? <Text style={{ color: colors.greenSoft, fontSize: 12, fontWeight: "700" }}>{extraFilters}</Text> : null}
        </Pressable>
      </Row>

      <View style={styles.summary}>
        <View style={{ flex: 1 }}>
          <Text style={fonts.tiny}>In</Text>
          <Text style={{ color: "#39d7a2", fontWeight: "800", fontSize: 15 }}>{money(sum.income)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={fonts.tiny}>Out</Text>
          <Text style={{ color: colors.text, fontWeight: "800", fontSize: 15 }}>{money(sum.expense)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={fonts.tiny}>Net</Text>
          <Text style={{ color: sum.savings < 0 ? colors.red : colors.text, fontWeight: "800", fontSize: 15 }}>{money(sum.savings)}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <SectionList
        sections={sections}
        keyExtractor={(t) => String(t.id)}
        ListHeaderComponent={header}
        contentContainerStyle={{ padding: 18, paddingBottom: 120 }}
        stickySectionHeadersEnabled={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.green} colors={[colors.green]} />}
        renderSectionHeader={({ section }) =>
          section.title ? <Text style={styles.dateHead}>{fmtDate(section.title)}</Text> : <View style={{ height: 8 }} />
        }
        renderItem={({ item, index, section }) => (
          <TransactionRow
            t={item}
            categoryByName={categoryByName}
            money={money}
            fmtDate={fmtDate}
            showDate={!section.title}
            last={index === section.data.length - 1}
            onPress={() => navigation.navigate("TransactionForm", { transaction: item })}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon={ArrowLeftRight}
            title={hasFilters ? "Nothing matches these filters" : month ? `No transactions in ${monthName(month)}` : "No transactions yet"}
            text={hasFilters ? "Try clearing the search or filters." : "Scan a bill or tap + to add one."}
            action={hasFilters ? <Button title="Clear filters" variant="secondary" small onPress={clear} /> : null}
          />
        }
      />

      <Pressable style={styles.fab} onPress={() => navigation.navigate("TransactionForm", {})} accessibilityLabel="Add transaction">
        <Plus size={26} color={colors.onGreen} />
      </Pressable>

      <Sheet open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters">
        <Select
          label="Category"
          value={category}
          onChange={setCategory}
          options={[{ value: "all", label: "All categories" }, ...categories.map((c) => ({ value: c.name, label: c.name }))]}
        />
        <Select label="Paid via" value={method} onChange={setMethod} options={[{ value: "all", label: "All methods" }, ...PAYMENT_METHODS]} />
        <Select
          label="Sort by"
          value={sort}
          onChange={setSort}
          options={[
            { value: "newest", label: "Newest first" },
            { value: "oldest", label: "Oldest first" },
            { value: "high", label: "Highest amount" },
            { value: "low", label: "Lowest amount" },
          ]}
        />
        <Row>
          <Button title="Reset" variant="secondary" style={{ flex: 1 }} onPress={clear} />
          <Button title="Show results" style={{ flex: 1 }} onPress={() => setFiltersOpen(false)} />
        </Row>
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, paddingHorizontal: 12 },
  monthBtn: { width: 38, height: 38, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center" },
  filterBtn: { flexDirection: "row", alignItems: "center", gap: 6, height: 40, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.borderStrong },
  summary: { flexDirection: "row", backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, gap: 8 },
  dateHead: { color: "#687688", fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginTop: 16, marginBottom: 2 },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
});
