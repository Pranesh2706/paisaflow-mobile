// PaisaFlow History (premium): search, month switcher, type pills, summary strip,
// day-grouped cards with daily totals, active-filter chips, floating add button.
import { useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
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
import {
  EmptyState,
  Segmented,
  Select,
  Sheet,
  Button,
  Row,
  PressableScale,
  haptic,
} from "../components/ui";
import { totals } from "../lib/stats";
import { currentMonth, shiftMonth, monthName, todayISO } from "../lib/format";
import { PAYMENT_METHODS } from "./TransactionFormScreen";
import { colors, fonts, radius, shadows } from "../theme";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "high", label: "Highest amount" },
  { value: "low", label: "Lowest amount" },
];

const yesterdayISO = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Removable chip for an active filter.
function FilterChip({ label, onClear }) {
  return (
    <Pressable
      onPress={() => {
        haptic.select();
        onClear();
      }}
      style={styles.chip}
      hitSlop={4}
    >
      <Text style={styles.chipText}>{label}</Text>
      <X size={12} color={colors.greenSoft} />
    </Pressable>
  );
}

export default function TransactionsScreen({ navigation }) {
  const {
    transactions,
    categories,
    categoryByName,
    money,
    fmtDate,
    refreshing,
    refresh,
  } = useFinance();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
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
        (!q ||
          t.name?.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q) ||
          t.note?.toLowerCase().includes(q) ||
          String(t.amount).includes(q)),
    );
    const by = {
      newest: (a, b) =>
        b.date.localeCompare(a.date) ||
        String(b.createdAt).localeCompare(String(a.createdAt)),
      oldest: (a, b) => a.date.localeCompare(b.date),
      high: (a, b) => b.amount - a.amount,
      low: (a, b) => a.amount - b.amount,
    }[sort];
    return list.sort(by);
  }, [transactions, query, month, type, category, method, sort]);

  // Group by date when sorted by date; one flat list when sorted by amount.
  const sections = useMemo(() => {
    if (sort === "high" || sort === "low")
      return filtered.length ? [{ title: null, data: filtered, net: 0 }] : [];
    const out = [];
    filtered.forEach((t) => {
      const last = out[out.length - 1];
      const signed = (t.type === "income" ? 1 : -1) * (Number(t.amount) || 0);
      if (last && last.title === t.date) {
        last.data.push(t);
        last.net += signed;
      } else out.push({ title: t.date, data: [t], net: signed });
    });
    return out;
  }, [filtered, sort]);

  const sum = totals(filtered);
  const extraFilters =
    (category !== "all") + (method !== "all") + (sort !== "newest");
  const hasFilters = query || type !== "all" || extraFilters;
  const clear = () => {
    setQuery("");
    setType("all");
    setCategory("all");
    setMethod("all");
    setSort("newest");
  };

  const today = todayISO();
  const yesterday = yesterdayISO();
  const dayLabel = (iso) =>
    iso === today ? "Today" : iso === yesterday ? "Yesterday" : fmtDate(iso);
  const isCurrent = !month || month >= currentMonth();
  const methodLabel = PAYMENT_METHODS.find(
    (m) => (typeof m === "object" ? m.value : m) === method,
  );

  const header = (
    <View style={{ gap: 14, paddingBottom: 4 }}>
      <View>
        <Text style={fonts.eyebrow}>HISTORY</Text>
        <Row style={{ marginTop: 6, alignItems: "flex-end" }}>
          <Text style={[fonts.h1, { flex: 1 }]}>Transactions</Text>
          <Text style={[fonts.tiny, { marginBottom: 5 }]}>
            {filtered.length} item{filtered.length === 1 ? "" : "s"}
          </Text>
        </Row>
      </View>
      <SyncBanner />

      {/* Search */}
      <View style={[styles.search, focused && styles.searchFocused]}>
        <Search size={17} color={focused ? colors.green : colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Search name, category, note, amount"
          placeholderTextColor={colors.faint}
          selectionColor={colors.green}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {query ? (
          <Pressable
            onPress={() => setQuery("")}
            hitSlop={10}
            style={styles.clearBtn}
          >
            <X size={13} color={colors.text} />
          </Pressable>
        ) : null}
      </View>

      {/* Month switcher */}
      <View style={styles.monthBar}>
        <PressableScale
          onPress={() => setMonth(shiftMonth(month || currentMonth(), -1))}
          scaleTo={0.9}
          style={styles.monthBtn}
          accessibilityLabel="Previous month"
        >
          <ChevronLeft size={18} color={colors.text} />
        </PressableScale>
        <Pressable
          onPress={() => {
            haptic.select();
            setMonth(month ? null : currentMonth());
          }}
          style={{ flex: 1, alignItems: "center" }}
        >
          <Text style={styles.monthTitle}>
            {month ? monthName(month) : "All time"}
          </Text>
          <Text style={styles.monthHint}>
            {month ? "Tap for all time" : "Tap for this month"}
          </Text>
        </Pressable>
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

      {/* Type + filters */}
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
        <PressableScale
          onPress={() => setFiltersOpen(true)}
          scaleTo={0.92}
          style={[styles.filterBtn, extraFilters && styles.filterBtnOn]}
          accessibilityLabel="More filters"
        >
          <SlidersHorizontal
            size={17}
            color={extraFilters ? colors.greenSoft : colors.textSoft}
          />
          {extraFilters ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{extraFilters}</Text>
            </View>
          ) : null}
        </PressableScale>
      </Row>

      {extraFilters ? (
        <View style={styles.chips}>
          {category !== "all" ? (
            <FilterChip label={category} onClear={() => setCategory("all")} />
          ) : null}
          {method !== "all" ? (
            <FilterChip
              label={
                (typeof methodLabel === "object"
                  ? methodLabel.label
                  : methodLabel) || method
              }
              onClear={() => setMethod("all")}
            />
          ) : null}
          {sort !== "newest" ? (
            <FilterChip
              label={SORTS.find((s) => s.value === sort)?.label}
              onClear={() => setSort("newest")}
            />
          ) : null}
        </View>
      ) : null}

      {/* Summary */}
      <View style={styles.summary}>
        {[
          ["In", money(sum.income), colors.greenSoft],
          ["Out", money(sum.expense), colors.text],
          [
            "Net",
            money(sum.savings),
            sum.savings < 0 ? colors.red : colors.goldSoft,
          ],
        ].map(([label, value, color], i) => (
          <View key={label} style={[styles.sumCol, i > 0 && styles.sumDivider]}>
            <Text style={styles.sumLabel}>{label}</Text>
            <Text
              style={[styles.sumValue, { color }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.bg }}
      edges={["top"]}
    >
      <SectionList
        sections={sections}
        keyExtractor={(t) => String(t.id)}
        ListHeaderComponent={header}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 14,
          paddingBottom: 130,
        }}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              haptic.select();
              refresh();
            }}
            tintColor={colors.green}
            colors={[colors.green]}
            progressBackgroundColor={colors.panelHigh}
          />
        }
        renderSectionHeader={({ section }) =>
          section.title ? (
            <View style={styles.dateHead}>
              <Text style={styles.dateText}>{dayLabel(section.title)}</Text>
              <Text
                style={[
                  styles.dateNet,
                  { color: section.net >= 0 ? colors.greenSoft : colors.muted },
                ]}
              >
                {section.net >= 0 ? "+" : "−"}
                {money(Math.abs(section.net))}
              </Text>
            </View>
          ) : (
            <View style={{ height: 14 }} />
          )
        }
        renderItem={({ item, index, section }) => {
          const first = index === 0;
          const last = index === section.data.length - 1;
          return (
            <View
              style={[
                styles.group,
                first && styles.groupFirst,
                last && styles.groupLast,
              ]}
            >
              <TransactionRow
                t={item}
                categoryByName={categoryByName}
                money={money}
                fmtDate={fmtDate}
                showDate={!section.title}
                last={last}
                onPress={() =>
                  navigation.navigate("TransactionForm", { transaction: item })
                }
              />
            </View>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon={ArrowLeftRight}
            title={
              hasFilters
                ? "Nothing matches these filters"
                : month
                  ? `No transactions in ${monthName(month)}`
                  : "No transactions yet"
            }
            text={
              hasFilters
                ? "Try clearing the search or filters."
                : "Scan a bill or tap + to add one."
            }
            action={
              hasFilters ? (
                <Button
                  title="Clear filters"
                  variant="secondary"
                  small
                  onPress={clear}
                />
              ) : null
            }
          />
        }
      />

      <PressableScale
        style={[styles.fab, shadows.glow]}
        scaleTo={0.9}
        onPress={() => navigation.navigate("TransactionForm", {})}
        accessibilityLabel="Add transaction"
      >
        <Plus size={26} color={colors.onGreen} strokeWidth={2.5} />
      </PressableScale>

      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        subtitle="Narrow down your transactions"
      >
        <Select
          label="Category"
          value={category}
          onChange={setCategory}
          options={[
            { value: "all", label: "All categories" },
            ...categories.map((c) => ({ value: c.name, label: c.name })),
          ]}
        />
        <Select
          label="Paid via"
          value={method}
          onChange={setMethod}
          options={[{ value: "all", label: "All methods" }, ...PAYMENT_METHODS]}
        />
        <Select
          label="Sort by"
          value={sort}
          onChange={setSort}
          options={SORTS}
        />
        <Row style={{ marginTop: 4 }}>
          <Button
            title="Reset"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={clear}
          />
          <Button
            title="Show results"
            style={{ flex: 1 }}
            onPress={() => setFiltersOpen(false)}
          />
        </Row>
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  searchFocused: {
    borderColor: colors.green,
    backgroundColor: colors.panelHigh,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    paddingVertical: 12,
  },
  clearBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },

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
  monthTitle: { color: colors.text, fontWeight: "600", fontSize: 15 },
  monthHint: { color: colors.green, fontSize: 11, marginTop: 2 },

  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBtnOn: { borderColor: colors.green, backgroundColor: colors.greenBg },
  badge: {
    position: "absolute",
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: colors.onGreen, fontSize: 10, fontWeight: "700" },

  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.greenBg,
    borderColor: colors.greenBorder,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  chipText: { color: colors.greenSoft, fontSize: 12, fontWeight: "500" },

  summary: {
    flexDirection: "row",
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: 14,
  },
  sumCol: { flex: 1, paddingHorizontal: 14 },
  sumDivider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.borderStrong,
  },
  sumLabel: { color: colors.muted, fontSize: 11, letterSpacing: 0.5 },
  sumValue: {
    fontSize: 16,
    fontWeight: "500",
    marginTop: 4,
    fontVariant: ["tabular-nums"],
  },

  dateHead: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  dateText: {
    color: colors.textSoft,
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  dateNet: { fontSize: 12, fontVariant: ["tabular-nums"] },

  // rows of one day sit together in a single rounded card
  group: {
    backgroundColor: colors.panel,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  groupFirst: {
    borderTopWidth: 1,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: 2,
  },
  groupLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    paddingBottom: 2,
  },

  fab: {
    position: "absolute",
    right: 20,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
});
