// PaisaFlow Home (premium): greeting, emerald balance card, quick actions,
// AI insight, monthly budget, this month's split, recent transactions.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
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
import Crown from "lucide-react-native/icons/crown";
import SyncBanner from "../components/SyncBanner";
import { useAuth } from "../context/AuthContext";
import { useFinance } from "../context/FinanceContext";
import {
  Screen,
  Sheet,
  Progress,
  PressableScale,
  haptic,
} from "../components/ui";
import TransactionRow from "../components/TransactionRow";
import { Donut } from "../components/Charts";
import { totals, byCategory, budgetAlerts, spentFor } from "../lib/stats";
import { currentMonth, monthName, daysUntil } from "../lib/format";
import { ai } from "../lib/api";
import { colors, gradients, radius, shadows } from "../theme";

const native = Platform.OS !== "web";
const FALLBACK = [
  "#2fd39a",
  "#d9b56c",
  "#8b86f0",
  "#f0b45c",
  "#60a5fa",
  "#f472b6",
];

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "PF";

const daysLeftInMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate();
};

// Splits "₹48,250" into the symbol and the number so the symbol can be smaller.
function splitMoney(str) {
  const m = /^(-?)([^\d-]*)(.*)$/.exec(String(str));
  return m
    ? { sign: m[1], symbol: m[2].trim(), digits: m[3] }
    : { sign: "", symbol: "", digits: str };
}

// Counts a number up from its previous value (0 on first load).
function useCountUp(target, duration = 700) {
  const [value, setValue] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = from.current;
    const t0 = Date.now();
    let raf;
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(start + (target - start) * eased);
      if (p < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

// Soft emerald glow behind the top of the screen.
function TopGlow() {
  return (
    <View pointerEvents="none" style={styles.glow}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="homeGlow" cx="85%" cy="0%" r="75%">
            <Stop offset="0" stopColor={colors.green} stopOpacity="0.20" />
            <Stop offset="0.55" stopColor="#0f3d32" stopOpacity="0.08" />
            <Stop offset="1" stopColor={colors.bg} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#homeGlow)" />
      </Svg>
    </View>
  );
}

function FadeIn({ delay = 0, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 450,
      delay,
      useNativeDriver: native,
    }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={{
        gap: 16,
        opacity: v,
        transform: [
          {
            translateY: v.interpolate({
              inputRange: [0, 1],
              outputRange: [18, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

// Card header row: title + optional link.
function CardHead({ title, link, onLink }) {
  return (
    <View style={styles.cardHead}>
      <Text style={styles.cardTitle}>{title}</Text>
      {link ? (
        <Pressable
          hitSlop={10}
          onPress={() => {
            haptic.select();
            onLink();
          }}
          style={styles.linkWrap}
        >
          <Text style={styles.link}>{link}</Text>
          <ChevronRight size={14} color={colors.green} />
        </Pressable>
      ) : null}
    </View>
  );
}

// One AI tip at a time; tap for the next one.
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
    <PressableScale
      scaleTo={0.985}
      onPress={() =>
        tips.length > 1 ? setIndex((index + 1) % tips.length) : onAsk()
      }
      onLongPress={onAsk}
    >
      <LinearGradient
        colors={gradients.ai}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.tip}
      >
        <View style={styles.tipIcon}>
          {state === "loading" ? (
            <ActivityIndicator size="small" color={colors.gold} />
          ) : (
            <Sparkles size={19} color={colors.gold} />
          )}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.tipLabel}>
            AI INSIGHT
            {tips.length > 1 ? `  ·  ${index + 1}/${tips.length}` : ""}
          </Text>
          <Text style={styles.tipText} numberOfLines={3}>
            {state === "loading"
              ? "Looking at your spending..."
              : state === "error"
                ? "Couldn't load tips. Tap to ask PaisaFlow AI instead."
                : `${tip?.emoji ? `${tip.emoji} ` : ""}${tip?.text || ""}`}
          </Text>
        </View>
        <Pressable
          onPress={onAsk}
          hitSlop={10}
          accessibilityLabel="Ask PaisaFlow AI"
        >
          <ChevronRight size={18} color={colors.gold} />
        </Pressable>
      </LinearGradient>
    </PressableScale>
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
  const animatedBalance = useCountUp(balance);

  const cats = byCategory(transactions, month)
    .slice(0, 4)
    .map((c, i) => ({
      ...c,
      color: categoryByName[c.name]?.color || FALLBACK[i % FALLBACK.length],
    }));
  const catTotal = cats.reduce((s, c) => s + c.amount, 0) || 1;

  // Monthly budget = sum of all category limits vs what was spent in those categories.
  const budget = useMemo(() => {
    if (!budgets?.length) return null;
    const limit = budgets.reduce((s, b) => s + (Number(b.limit) || 0), 0);
    if (limit <= 0) return null;
    const spent = budgets.reduce(
      (s, b) => s + spentFor(transactions, b.category, month),
      0,
    );
    const pct = (spent / limit) * 100;
    const alertAt = Number(settings.budgetAlertPercent) || 80;
    return {
      limit,
      spent,
      left: limit - spent,
      pct,
      level: pct >= 100 ? "over" : pct >= alertAt ? "warn" : "ok",
    };
  }, [budgets, transactions, month, settings.budgetAlertPercent]);

  const recent = useMemo(
    () =>
      [...transactions]
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) ||
            String(b.createdAt).localeCompare(String(a.createdAt)),
        )
        .slice(0, 5),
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
  const bal = splitMoney(
    hidden ? "₹••••••" : money(Math.round(animatedBalance)),
  );
  const go = (screen, params) => navigation.navigate(screen, params);

  const actions = [
    {
      label: "Expense",
      Icon: Minus,
      color: colors.red,
      onPress: () => go("TransactionForm", { type: "expense" }),
    },
    {
      label: "Income",
      Icon: Plus,
      color: colors.green,
      onPress: () => go("TransactionForm", { type: "income" }),
    },
    {
      label: "Scan bill",
      Icon: ScanLine,
      color: colors.green,
      onPress: () => go("Scan"),
    },
    {
      label: "Ask AI",
      Icon: Sparkles,
      color: colors.gold,
      gold: true,
      onPress: () => go("AIChat"),
    },
  ];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <TopGlow />

      {/* Greeting */}
      <View style={styles.header}>
        <PressableScale
          onPress={() => go("Profile")}
          scaleTo={0.92}
          style={styles.avatar}
          accessibilityLabel="My profile"
        >
          <Text style={styles.avatarText}>{initials(user?.name)}</Text>
        </PressableScale>
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>{greeting()}</Text>
          <Text style={styles.name} numberOfLines={1}>
            {firstName}
          </Text>
        </View>
        <PressableScale
          onPress={() => setBellOpen(true)}
          scaleTo={0.92}
          style={styles.round}
          accessibilityLabel={`Notifications, ${alerts.length}`}
        >
          <Bell size={20} color={colors.textSoft} />
          {alerts.length ? (
            <View
              style={[
                styles.dot,
                alerts.some((a) => a.tone === "over") && {
                  backgroundColor: colors.red,
                },
              ]}
            />
          ) : null}
        </PressableScale>
      </View>

      <SyncBanner style={{ marginBottom: 4 }} />

      <FadeIn>
        {/* Balance card */}
        <View style={[styles.heroShadow, shadows.glow]}>
          <LinearGradient
            colors={gradients.hero}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View pointerEvents="none" style={styles.orbBig} />
            <View pointerEvents="none" style={styles.orbRing} />

            <View style={styles.heroTop}>
              <Text style={styles.brand}>PAISAFLOW</Text>
              <Crown size={16} color={colors.gold} />
            </View>

            <View style={[styles.heroTop, { marginTop: 18 }]}>
              <Text style={styles.heroLabel}>Total balance</Text>
              <Pressable
                onPress={() => {
                  haptic.select();
                  setHidden((h) => !h);
                }}
                hitSlop={12}
                accessibilityLabel={hidden ? "Show balance" : "Hide balance"}
              >
                {hidden ? (
                  <EyeOff size={18} color={colors.cardText} />
                ) : (
                  <Eye size={18} color={colors.cardText} />
                )}
              </Pressable>
            </View>

            <Text
              style={styles.heroValue}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {/* Sign and ₹ get their own spacing: the big number's tight
                  letterSpacing made "-₹" overlap on negative balances. */}
              {bal.sign ? <Text style={styles.heroSign}>−</Text> : null}
              <Text style={styles.heroSymbol}>{bal.symbol}</Text>
              {bal.digits}
            </Text>

            {growth !== null && !hidden ? (
              <View
                style={[
                  styles.pill,
                  growth < 0 && { backgroundColor: "rgba(243,155,155,0.16)" },
                ]}
              >
                <Text
                  style={{
                    color: growth < 0 ? colors.red : colors.greenSoft,
                    fontWeight: "600",
                    fontSize: 12,
                  }}
                >
                  {growth >= 0 ? "▲" : "▼"} {Math.abs(growth).toFixed(1)}% this
                  month
                </Text>
              </View>
            ) : null}

            <View style={styles.heroSplit}>
              <View style={styles.heroTile}>
                <View
                  style={[
                    styles.heroIcon,
                    { backgroundColor: "rgba(47,211,154,0.18)" },
                  ]}
                >
                  <ArrowDownLeft size={14} color={colors.greenSoft} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroSmall}>Income</Text>
                  <Text
                    style={[styles.heroNum, { color: colors.greenSoft }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {show(now.income)}
                  </Text>
                </View>
              </View>
              <View style={styles.heroTile}>
                <View
                  style={[
                    styles.heroIcon,
                    { backgroundColor: "rgba(243,155,155,0.16)" },
                  ]}
                >
                  <ArrowUpRight size={14} color={colors.red} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroSmall}>Spent</Text>
                  <Text
                    style={[styles.heroNum, { color: "#f6c1c1" }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {show(now.expense)}
                  </Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Quick actions */}
        <View style={styles.actions}>
          {actions.map(({ label, Icon, color, gold, onPress }) => (
            <PressableScale
              key={label}
              onPress={onPress}
              scaleTo={0.92}
              style={styles.action}
            >
              <View style={[styles.actionIcon, gold && styles.actionGold]}>
                <Icon size={22} color={color} strokeWidth={2.2} />
              </View>
              <Text style={styles.actionText}>{label}</Text>
            </PressableScale>
          ))}
        </View>
      </FadeIn>

      <FadeIn delay={140}>
        {/* AI insight */}
        <AITip refreshKey={transactions.length} onAsk={() => go("AIChat")} />

        {/* Monthly budget */}
        {budget ? (
          <PressableScale
            scaleTo={0.985}
            onPress={() => go("Budgets")}
            style={styles.card}
          >
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>{monthName(month)} budget</Text>
              <Text style={styles.budgetFig}>
                {show(budget.spent)}{" "}
                <Text style={{ color: colors.muted }}>
                  / {show(budget.limit)}
                </Text>
              </Text>
            </View>
            <Progress pct={budget.pct} level={budget.level} height={8} />
            <Text style={styles.budgetNote}>
              {budget.left >= 0
                ? `${show(budget.left)} left · ${daysLeftInMonth()} day${daysLeftInMonth() === 1 ? "" : "s"} to go`
                : `${show(-budget.left)} over budget`}
            </Text>
          </PressableScale>
        ) : null}

        {/* This month split */}
        <View style={styles.card}>
          <CardHead
            title={monthName(month)}
            link="Insights"
            onLink={() => go("Analytics")}
          />
          {cats.length === 0 ? (
            <Text style={styles.empty}>
              No spending yet this month. Scan your first bill to get started.
            </Text>
          ) : (
            <View style={styles.monthRow}>
              <Donut
                data={cats}
                size={116}
                thickness={13}
                centerTop={hidden ? "••••" : `${Math.round(now.rate ?? 0)}%`}
                centerBottom="saved"
              />
              <View style={{ flex: 1, gap: 12 }}>
                {cats.map((c) => (
                  <View key={c.name} style={{ gap: 5 }}>
                    <View style={styles.catRow}>
                      <View
                        style={[styles.catDot, { backgroundColor: c.color }]}
                      />
                      <Text style={styles.catName} numberOfLines={1}>
                        {c.name}
                      </Text>
                      <Text style={styles.catAmt}>{show(c.amount)}</Text>
                    </View>
                    <Progress
                      pct={(c.amount / catTotal) * 100}
                      color={c.color}
                      height={3}
                    />
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Recent */}
        <View style={styles.card}>
          <CardHead
            title="Recent"
            link="See all"
            onLink={() => go("Transactions")}
          />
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
                onPress={() => go("TransactionForm", { transaction: t })}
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
          <Text style={styles.empty}>You're all caught up.</Text>
        ) : (
          alerts.map(({ id, icon: Icon, tone, text, go: target }) => {
            const over = tone === "over";
            return (
              <PressableScale
                key={id}
                scaleTo={0.98}
                onPress={() => {
                  setBellOpen(false);
                  go(target);
                }}
                style={[
                  styles.alert,
                  {
                    backgroundColor: over ? colors.redBg : colors.amberBg,
                    borderColor: over ? colors.redBorder : "#4a3a18",
                  },
                ]}
              >
                <Icon size={17} color={over ? colors.red : colors.amber} />
                <Text
                  style={{
                    color: over ? colors.red : colors.amber,
                    flex: 1,
                    fontSize: 14,
                    fontWeight: "500",
                  }}
                >
                  {text}
                </Text>
                <ChevronRight size={16} color={colors.muted} />
              </PressableScale>
            );
          })
        )}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  glow: { position: "absolute", top: -20, left: -20, right: -20, height: 440 },

  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.gold,
    backgroundColor: colors.goldBg,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: colors.goldSoft,
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  hello: { color: colors.muted, fontSize: 13 },
  name: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "600",
    letterSpacing: -0.4,
    marginTop: 1,
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    position: "absolute",
    top: 10,
    right: 11,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.green,
    borderWidth: 2,
    borderColor: colors.panel,
  },

  heroShadow: { borderRadius: radius.xl + 4 },
  hero: {
    borderRadius: radius.xl + 4,
    padding: 22,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.greenBorder,
  },
  orbBig: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(255,255,255,0.045)",
    right: -80,
    top: -100,
  },
  orbRing: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 1,
    borderColor: "rgba(159,216,194,0.16)",
    right: 24,
    bottom: -80,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    color: colors.cardText,
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 2.4,
  },
  heroLabel: { color: colors.cardText, fontSize: 13 },
  heroValue: {
    color: "#ffffff",
    fontSize: 40,
    fontWeight: "300",
    letterSpacing: -1.4,
    marginTop: 4,
    fontVariant: ["tabular-nums"],
  },
  heroSymbol: { fontSize: 26, color: colors.cardText, fontWeight: "300", letterSpacing: 1 },
  heroSign: { fontSize: 30, color: colors.cardText, fontWeight: "300", letterSpacing: 4 },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(47,211,154,0.16)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginTop: 8,
  },
  heroSplit: { flexDirection: "row", gap: 10, marginTop: 20 },
  heroTile: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(0,0,0,0.22)",
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  heroIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  heroSmall: { color: colors.cardText, fontSize: 11 },
  heroNum: {
    fontSize: 15,
    fontWeight: "600",
    marginTop: 1,
    fontVariant: ["tabular-nums"],
  },

  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },
  action: { alignItems: "center", gap: 7, width: 74 },
  actionIcon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: colors.panelHigh,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  actionGold: {
    backgroundColor: colors.goldBg,
    borderColor: colors.goldBorder,
  },
  actionText: { color: colors.textSoft, fontSize: 12, fontWeight: "500" },

  tip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radius.lg + 2,
    borderWidth: 1,
    borderColor: colors.goldBorder,
  },
  tipIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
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

  card: {
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: 18,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: "600" },
  linkWrap: { flexDirection: "row", alignItems: "center", gap: 2 },
  link: { color: colors.green, fontSize: 13, fontWeight: "500" },
  empty: { color: colors.muted, fontSize: 14, lineHeight: 20 },

  budgetFig: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  budgetNote: { color: colors.muted, fontSize: 12, marginTop: 10 },

  monthRow: { flexDirection: "row", alignItems: "center", gap: 18 },
  catRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  catDot: { width: 8, height: 8, borderRadius: 4 },
  catName: { color: colors.textSoft, fontSize: 13, flex: 1 },
  catAmt: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },

  alert: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
