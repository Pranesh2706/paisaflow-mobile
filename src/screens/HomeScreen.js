// PaisaFlow Home: clean, premium, only what matters.
// 1. Greeting  2. Balance  3. Quick actions  4. One AI tip  5. This month + recent
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SyncBanner from "../components/SyncBanner";
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
  Circle,
} from "react-native-svg";
import ArrowDownLeft from "lucide-react-native/icons/arrow-down-left";
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right";
import Bell from "lucide-react-native/icons/bell";
import Plus from "lucide-react-native/icons/plus";
import Minus from "lucide-react-native/icons/minus";
import ScanLine from "lucide-react-native/icons/scan-line";
import Sparkles from "lucide-react-native/icons/sparkles";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import CalendarClock from "lucide-react-native/icons/calendar-clock";
import TriangleExclamationPoint from "lucide-react-native/icons/triangle-exclamation-point";
import Eye from "lucide-react-native/icons/eye";
import EyeOff from "lucide-react-native/icons/eye-off";
import { useAuth } from "../context/AuthContext";
import { useFinance } from "../context/FinanceContext";
import { Screen, Sheet } from "../components/ui";
import TransactionRow from "../components/TransactionRow";
import { Donut } from "../components/Charts";
import { totals, byCategory, budgetAlerts } from "../lib/stats";
import { currentMonth, monthName, daysUntil } from "../lib/format";
import { ai } from "../lib/api";

// Premium Dark palette (kept here so this screen looks the same with any theme.js).
const P = {
  text: "#eef2f7",
  soft: "#c3ccd8",
  muted: "#8a96a6",
  glass: "rgba(255,255,255,0.045)",
  line: "rgba(255,255,255,0.08)",
  green: "#10b981",
  mint: "#6ee7b7",
  red: "#fb9a9a",
  amber: "#fbbf24",
  purple: "#c4c0ff",
};

const fallback = [
  "#10b981",
  "#818cf8",
  "#f59e0b",
  "#f472b6",
  "#60a5fa",
  "#a78bfa",
];

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

// Soft green glow at the top of the screen.
function TopGlow() {
  return (
    <View pointerEvents="none" style={styles.glow}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="homeGlow" cx="80%" cy="0%" r="80%">
            <Stop offset="0" stopColor="#10b981" stopOpacity="0.28" />
            <Stop offset="0.5" stopColor="#0f3d32" stopOpacity="0.12" />
            <Stop offset="1" stopColor="#07090d" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#homeGlow)" />
      </Svg>
    </View>
  );
}

// Glassy green gradient inside the balance card.
function BalanceBackground() {
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      viewBox="0 0 300 200"
      preserveAspectRatio="none"
    >
      <Defs>
        <LinearGradient id="homeBal" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#34d399" stopOpacity="0.42" />
          <Stop offset="0.55" stopColor="#10b981" stopOpacity="0.14" />
          <Stop offset="1" stopColor="#10b981" stopOpacity="0.04" />
        </LinearGradient>
      </Defs>
      <Rect width="300" height="200" fill="url(#homeBal)" />
      <Circle cx="280" cy="10" r="80" fill="#6ee7b7" opacity="0.06" />
      <Circle cx="280" cy="10" r="48" fill="#6ee7b7" opacity="0.06" />
    </Svg>
  );
}

function FadeIn({ delay = 0, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 420,
      delay,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={{
        gap: 18,
        opacity: v,
        transform: [
          {
            translateY: v.interpolate({
              inputRange: [0, 1],
              outputRange: [16, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

// One AI tip at a time; tap to see the next one.
function AITip({ refreshKey, onAsk }) {
  const [tips, setTips] = useState([]);
  const [index, setIndex] = useState(0);
  const [state, setState] = useState("loading"); // loading | ready | off | error

  const load = useCallback(async () => {
    setState("loading");
    try {
      const status = await ai.status();
      if (!status.enabled) return setState("off");
      const { insights } = await ai.insights();
      setTips(insights || []);
      setIndex(0);
      setState(insights?.length ? "ready" : "off");
    } catch (e) {
      setState(e.status === 404 ? "off" : "error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  if (state === "off") return null;
  const tip = tips[index];

  return (
    <Pressable
      onPress={() =>
        tips.length > 1 ? setIndex((index + 1) % tips.length) : onAsk()
      }
      onLongPress={onAsk}
      style={({ pressed }) => [styles.tip, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.tipIcon}>
        {state === "loading" ? (
          <ActivityIndicator size="small" color={P.purple} />
        ) : (
          <Text style={{ fontSize: 18 }}>{tip?.emoji || "✨"}</Text>
        )}
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.tipLabel}>
          PAISAFLOW AI
          {tips.length > 1 ? `  ·  ${index + 1}/${tips.length}` : ""}
        </Text>
        <Text style={styles.tipText} numberOfLines={2}>
          {state === "loading"
            ? "Looking at your spending..."
            : state === "error"
              ? "Couldn't load tips. Tap to ask AI instead."
              : tip?.text}
        </Text>
      </View>
      <Pressable
        onPress={onAsk}
        hitSlop={10}
        accessibilityLabel="Ask PaisaFlow AI"
      >
        <ChevronRight size={18} color={P.purple} />
      </Pressable>
    </Pressable>
  );
}

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const {
    transactions,
    budgets,
    recurring,
    settings,
    categoryByName,
    money,
    fmtDate,
    refreshing,
    refresh,
  } = useFinance();
  const [bellOpen, setBellOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const month = currentMonth();

  const now = totals(transactions, month);
  const all = totals(transactions);
  const balance =
    (Number(settings.openingBalance) || 0) + all.income - all.expense;
  const startOfMonth = balance - now.savings;
  const growth = startOfMonth > 0 ? (now.savings / startOfMonth) * 100 : null;

  const cats = byCategory(transactions, month)
    .slice(0, 3)
    .map((c, i) => ({
      ...c,
      color: categoryByName[c.name]?.color || fallback[i % fallback.length],
    }));

  const recent = useMemo(
    () =>
      [...transactions]
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) ||
            String(b.createdAt).localeCompare(String(a.createdAt)),
        )
        .slice(0, 4),
    [transactions],
  );

  const alerts = [
    ...budgetAlerts(
      transactions,
      budgets,
      month,
      settings.budgetAlertPercent,
    ).map((b) => ({
      id: `b${b.id}`,
      icon: TriangleExclamationPoint,
      tone: b.level,
      text:
        b.level === "over"
          ? `${b.category} budget exceeded (${Math.round(b.pct)}%)`
          : `${b.category} budget at ${Math.round(b.pct)}%`,
      go: "Budgets",
    })),
    ...recurring
      .filter(
        (r) => r.active !== false && r.nextDate && daysUntil(r.nextDate) <= 3,
      )
      .map((r) => {
        const d = daysUntil(r.nextDate);
        return {
          id: `r${r.id}`,
          icon: CalendarClock,
          tone: d < 0 ? "over" : "warn",
          text: `${r.name} ${d < 0 ? `overdue by ${-d} day${d === -1 ? "" : "s"}` : d === 0 ? "due today" : `due in ${d} day${d === 1 ? "" : "s"}`}`,
          go: "Recurring",
        };
      }),
  ];

  const firstName = (user?.name || "").split(" ")[0] || "there";
  const show = (v) => (hidden ? "₹ ••••" : money(v));

  const actions = [
    {
      label: "Scan",
      Icon: ScanLine,
      fg: "#6ee7b7",
      bg: "rgba(16,185,129,0.16)",
      go: () => navigation.navigate("Scan"),
    },
    {
      label: "Expense",
      Icon: Minus,
      fg: "#f9a8d4",
      bg: "rgba(244,114,182,0.14)",
      go: () => navigation.navigate("TransactionForm", { type: "expense" }),
    },
    {
      label: "Income",
      Icon: Plus,
      fg: "#93c5fd",
      bg: "rgba(96,165,250,0.14)",
      go: () => navigation.navigate("TransactionForm", { type: "income" }),
    },
    {
      label: "Ask AI",
      Icon: Sparkles,
      fg: "#c4c0ff",
      bg: "rgba(165,160,255,0.15)",
      go: () => navigation.navigate("AIChat"),
    },
  ];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <TopGlow />

      {/* 1. Greeting */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>{greeting()}</Text>
          <Text style={styles.name} numberOfLines={1}>
            {firstName} 👋
          </Text>
        </View>
        <Pressable
          onPress={() => setBellOpen(true)}
          style={styles.round}
          hitSlop={6}
          accessibilityLabel={`Notifications, ${alerts.length}`}
        >
          <Bell size={20} color={P.soft} />
          {alerts.length ? (
            <View
              style={[
                styles.dot,
                alerts.some((a) => a.tone === "over") && {
                  backgroundColor: "#f43f5e",
                },
              ]}
            />
          ) : null}
        </Pressable>
      </View>

      <SyncBanner style={{ marginBottom: 14 }} />

      <FadeIn>
        {/* 2. Balance */}
        <View style={styles.hero}>
          <BalanceBackground />
          <View style={styles.heroTop}>
            <Text style={styles.heroLabel}>Total balance</Text>
            <Pressable
              onPress={() => setHidden((h) => !h)}
              hitSlop={10}
              accessibilityLabel={hidden ? "Show balance" : "Hide balance"}
            >
              {hidden ? (
                <EyeOff size={18} color="#a7f3d0" />
              ) : (
                <Eye size={18} color="#a7f3d0" />
              )}
            </Pressable>
          </View>
          <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
            {show(balance)}
          </Text>
          {growth !== null && !hidden ? (
            <View
              style={[
                styles.pill,
                growth < 0 && { backgroundColor: "rgba(244,63,94,0.18)" },
              ]}
            >
              <Text
                style={{
                  color: growth < 0 ? P.red : P.mint,
                  fontWeight: "800",
                  fontSize: 12,
                }}
              >
                {growth >= 0 ? "▲" : "▼"} {Math.abs(growth).toFixed(1)}% this
                month
              </Text>
            </View>
          ) : null}

          <View style={styles.heroSplit}>
            <View style={styles.heroCol}>
              <View
                style={[
                  styles.heroIcon,
                  { backgroundColor: "rgba(52,211,153,0.18)" },
                ]}
              >
                <ArrowDownLeft size={15} color={P.mint} />
              </View>
              <View>
                <Text style={styles.heroSmall}>Income</Text>
                <Text
                  style={styles.heroNum}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {show(now.income)}
                </Text>
              </View>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroCol}>
              <View
                style={[
                  styles.heroIcon,
                  { backgroundColor: "rgba(244,63,94,0.16)" },
                ]}
              >
                <ArrowUpRight size={15} color={P.red} />
              </View>
              <View>
                <Text style={styles.heroSmall}>Spent</Text>
                <Text
                  style={styles.heroNum}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {show(now.expense)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* 3. Quick actions */}
        <View style={styles.actions}>
          {actions.map(({ label, Icon, fg, bg, go }) => (
            <Pressable
              key={label}
              onPress={go}
              style={({ pressed }) => [
                styles.action,
                pressed && { transform: [{ scale: 0.94 }] },
              ]}
            >
              <View style={[styles.actionIcon, { backgroundColor: bg }]}>
                <Icon size={22} color={fg} />
              </View>
              <Text style={styles.actionText}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </FadeIn>

      <FadeIn delay={140}>
        {/* 4. One AI tip */}
        <AITip
          refreshKey={transactions.length}
          onAsk={() => navigation.navigate("AIChat")}
        />

        {/* 5a. This month */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>{monthName(month)}</Text>
            <Pressable
              onPress={() => navigation.navigate("Analytics")}
              hitSlop={10}
            >
              <Text style={styles.link}>Details</Text>
            </Pressable>
          </View>
          {cats.length === 0 ? (
            <Text style={styles.empty}>
              No spending yet this month. Scan your first bill 📸
            </Text>
          ) : (
            <View style={styles.monthRow}>
              <Donut
                data={cats}
                size={118}
                thickness={15}
                centerTop={hidden ? "••••" : `${Math.round(now.rate ?? 0)}%`}
                centerBottom="saved"
              />
              <View style={{ flex: 1, gap: 14 }}>
                {cats.map((c) => (
                  <View key={c.name} style={styles.catRow}>
                    <View
                      style={[styles.catDot, { backgroundColor: c.color }]}
                    />
                    <Text style={styles.catName} numberOfLines={1}>
                      {c.name}
                    </Text>
                    <Text style={styles.catAmt}>{show(c.amount)}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* 5b. Recent */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Recent</Text>
            <Pressable
              onPress={() => navigation.navigate("Transactions")}
              hitSlop={10}
            >
              <Text style={styles.link}>See all</Text>
            </Pressable>
          </View>
          {recent.length === 0 ? (
            <Text style={styles.empty}>
              Your transactions will show up here.
            </Text>
          ) : (
            recent.map((t, i) => (
              <TransactionRow
                key={t.id}
                t={t}
                categoryByName={categoryByName}
                money={hidden ? () => "••••" : money}
                fmtDate={fmtDate}
                onPress={() =>
                  navigation.navigate("TransactionForm", { transaction: t })
                }
                last={i === recent.length - 1}
              />
            ))
          )}
        </View>
      </FadeIn>

      <Sheet
        open={bellOpen}
        onClose={() => setBellOpen(false)}
        title="Notifications"
      >
        {alerts.length === 0 ? (
          <Text style={styles.empty}>You're all caught up 🎉</Text>
        ) : (
          alerts.map(({ id, icon: Icon, tone, text, go }) => (
            <Pressable
              key={id}
              onPress={() => {
                setBellOpen(false);
                navigation.navigate(go);
              }}
              style={[
                styles.alert,
                {
                  backgroundColor:
                    tone === "over"
                      ? "rgba(244,63,94,0.13)"
                      : "rgba(251,191,36,0.12)",
                },
              ]}
            >
              <Icon size={17} color={tone === "over" ? P.red : P.amber} />
              <Text
                style={{
                  color: tone === "over" ? P.red : P.amber,
                  flex: 1,
                  fontSize: 14,
                  fontWeight: "600",
                }}
              >
                {text}
              </Text>
              <ChevronRight size={16} color={P.muted} />
            </Pressable>
          ))
        )}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  glow: { position: "absolute", top: -18, left: -18, right: -18, height: 460 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
  hello: { color: P.muted, fontSize: 14, fontWeight: "500" },
  name: {
    color: P.text,
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.8,
    marginTop: 2,
  },
  round: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: P.glass,
    borderWidth: 1,
    borderColor: P.line,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    position: "absolute",
    top: 11,
    right: 12,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: P.green,
    borderWidth: 2,
    borderColor: "#0b1016",
  },

  hero: {
    borderRadius: 28,
    padding: 22,
    overflow: "hidden",
    backgroundColor: "#0b1a16",
    borderWidth: 1,
    borderColor: "rgba(110,231,183,0.32)",
    shadowColor: "#10b981",
    shadowOpacity: 0.35,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 14 },
    elevation: 12,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroLabel: { color: "#a7f3d0", fontSize: 14, fontWeight: "600" },
  heroValue: {
    color: "#ffffff",
    fontSize: 42,
    fontWeight: "800",
    letterSpacing: -1.5,
    marginTop: 10,
  },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(52,211,153,0.2)",
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 10,
  },
  heroSplit: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 22,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
  },
  heroCol: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  heroDivider: {
    width: 1,
    height: 34,
    backgroundColor: "rgba(255,255,255,0.08)",
    marginHorizontal: 12,
  },
  heroIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  heroSmall: { color: "#9fd8c3", fontSize: 12 },
  heroNum: { color: P.text, fontSize: 17, fontWeight: "800", marginTop: 2 },

  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  action: { alignItems: "center", gap: 8, width: 72 },
  actionIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: { color: P.soft, fontSize: 12, fontWeight: "700" },

  tip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 22,
    backgroundColor: "rgba(165,160,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(165,160,255,0.22)",
  },
  tipIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(165,160,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  tipLabel: {
    color: P.purple,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  tipText: { color: P.soft, fontSize: 14, lineHeight: 19 },

  card: {
    backgroundColor: P.glass,
    borderWidth: 1,
    borderColor: P.line,
    borderRadius: 24,
    padding: 18,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  cardTitle: { color: P.text, fontSize: 17, fontWeight: "800" },
  link: { color: P.mint, fontSize: 13, fontWeight: "700" },
  empty: { color: P.muted, fontSize: 14, lineHeight: 20 },

  monthRow: { flexDirection: "row", alignItems: "center", gap: 20 },
  catRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  catDot: { width: 10, height: 10, borderRadius: 5 },
  catName: { color: P.soft, fontSize: 14, flex: 1 },
  catAmt: { color: P.text, fontSize: 14, fontWeight: "800" },

  alert: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
  },
});
