// PaisaFlow More (premium): emerald profile card with stats, gold AI feature row,
// grouped lists with coloured icon tiles and status pills, quiet log out.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Constants from "expo-constants";
import Wallet from "lucide-react-native/icons/wallet";
import Repeat from "lucide-react-native/icons/repeat";
import Target from "lucide-react-native/icons/target";
import Tags from "lucide-react-native/icons/tags";
import User from "lucide-react-native/icons/user";
import Settings from "lucide-react-native/icons/settings";
import LogOut from "lucide-react-native/icons/log-out";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Sparkles from "lucide-react-native/icons/sparkles";
import Crown from "lucide-react-native/icons/crown";
import { useAuth } from "../context/AuthContext";
import { useFinance } from "../context/FinanceContext";
import {
  Screen,
  Header,
  confirm,
  PressableScale,
  haptic,
} from "../components/ui";
import SyncBanner from "../components/SyncBanner";
import { withAlpha } from "../components/CategoryIcon";
import { budgetAlerts } from "../lib/stats";
import { currentMonth, daysUntil } from "../lib/format";
import { colors, fonts, gradients, radius, shadows } from "../theme";

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "P";

function Pill({ text, tone }) {
  const [fg, bg] =
    tone === "warn"
      ? [colors.amber, colors.amberBg]
      : [colors.textSoft, colors.panelHigh];
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={{ color: fg, fontSize: 11, fontWeight: "600" }}>{text}</Text>
    </View>
  );
}

function List({ data, navigation }) {
  return (
    <View style={styles.group}>
      {data.map(({ icon: Icon, title, sub, route, color, badge }, i) => (
        <Pressable
          key={route}
          onPress={() => {
            haptic.tap();
            navigation.navigate(route);
          }}
          style={({ pressed }) => [
            styles.item,
            pressed && { backgroundColor: colors.panelHigh },
          ]}
        >
          <View
            style={[
              styles.icon,
              {
                backgroundColor: withAlpha(color, 0.12),
                borderColor: withAlpha(color, 0.22),
              },
            ]}
          >
            <Icon size={18} color={color} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.itemTitle}>{title}</Text>
            <Text style={styles.itemSub}>{sub}</Text>
          </View>
          {badge ? <Pill text={badge} tone="warn" /> : null}
          <ChevronRight size={17} color={colors.faint} />
          {i < data.length - 1 ? <View style={styles.divider} /> : null}
        </Pressable>
      ))}
    </View>
  );
}

export default function MoreScreen({ navigation }) {
  const { user, logout } = useAuth();
  const {
    budgets,
    goals,
    recurring,
    categories,
    transactions,
    settings,
    pendingChanges,
  } = useFinance();

  const alerts = budgetAlerts(
    transactions,
    budgets,
    currentMonth(),
    settings.budgetAlertPercent,
  ).length;
  const due = recurring.filter(
    (r) => r.active !== false && r.nextDate && daysUntil(r.nextDate) <= 0,
  ).length;
  const version = Constants.expoConfig?.version || "1.0.0";

  const plan = [
    {
      icon: Wallet,
      title: "Budgets",
      sub: `${budgets.length} monthly limit${budgets.length === 1 ? "" : "s"}`,
      route: "Budgets",
      color: colors.green,
      badge: alerts ? `${alerts} alert${alerts === 1 ? "" : "s"}` : null,
    },
    {
      icon: Repeat,
      title: "Recurring",
      sub: `${recurring.length} bills and subscriptions`,
      route: "Recurring",
      color: colors.purple,
      badge: due ? `${due} due` : null,
    },
    {
      icon: Target,
      title: "Savings goals",
      sub: `${goals.length} goal${goals.length === 1 ? "" : "s"}`,
      route: "Goals",
      color: colors.gold,
    },
    {
      icon: Tags,
      title: "Categories",
      sub: `${categories.length} categories`,
      route: "Categories",
      color: "#60a5fa",
    },
  ];
  const account = [
    {
      icon: User,
      title: "My profile",
      sub: "Name, phone, password",
      route: "Profile",
      color: colors.textSoft,
    },
    {
      icon: Settings,
      title: "Settings",
      sub: "Currency, alerts, your data",
      route: "Settings",
      color: colors.textSoft,
    },
  ];

  const onLogout = async () => {
    const ok = await confirm(
      "Log out?",
      pendingChanges
        ? `${pendingChanges} change${pendingChanges === 1 ? "" : "s"} made offline haven't synced yet and will be lost. Connect to the internet first to keep them.`
        : "You'll need your password to log in again.",
      { confirmText: "Log out" },
    );
    if (ok) logout();
  };

  return (
    <Screen>
      <Header eyebrow="Account" title="More" />
      <SyncBanner />

      {/* Profile card */}
      <PressableScale
        onPress={() => navigation.navigate("Profile")}
        scaleTo={0.985}
        style={[{ borderRadius: radius.xl }, shadows.glow]}
      >
        <LinearGradient
          colors={gradients.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profile}
        >
          <View pointerEvents="none" style={styles.orb} />
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(user?.name)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>
                {user?.name || "My account"}
              </Text>
              <Text style={styles.email} numberOfLines={1}>
                {user?.email}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.cardText} />
          </View>

          <View style={styles.stats}>
            {[
              [transactions.length, "Transactions"],
              [budgets.length, "Budgets"],
              [goals.length, "Goals"],
            ].map(([n, label], i) => (
              <View
                key={label}
                style={[styles.statCol, i > 0 && styles.statDivider]}
              >
                <Text style={styles.statNum}>{n}</Text>
                <Text style={styles.statLabel}>{label}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>
      </PressableScale>

      {/* AI feature row */}
      <PressableScale
        onPress={() => navigation.navigate("AIChat")}
        scaleTo={0.985}
      >
        <LinearGradient
          colors={gradients.ai}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.ai}
        >
          <LinearGradient colors={gradients.gold} style={styles.aiIcon}>
            <Sparkles size={18} color="#2a1f08" strokeWidth={2.4} />
          </LinearGradient>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.aiTitle}>PaisaFlow AI</Text>
            <Text style={styles.aiSub}>Ask anything about your money</Text>
          </View>
          <Crown size={16} color={colors.gold} />
        </LinearGradient>
      </PressableScale>

      <Text style={styles.section}>PLAN</Text>
      <List data={plan} navigation={navigation} />

      <Text style={styles.section}>ACCOUNT</Text>
      <List data={account} navigation={navigation} />

      <PressableScale onPress={onLogout} scaleTo={0.97} style={styles.logout}>
        <LogOut size={17} color={colors.red} />
        <Text style={{ color: colors.red, fontWeight: "600", fontSize: 15 }}>
          Log out
        </Text>
      </PressableScale>

      <View style={{ alignItems: "center", gap: 3, marginTop: 4 }}>
        <Text style={[fonts.tiny, { color: colors.faint }]}>
          PaisaFlow v{version}
        </Text>
        <Text style={[fonts.tiny, { color: colors.faint }]}>
          Made for smarter money decisions
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: {
    borderRadius: radius.xl,
    padding: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.greenBorder,
  },
  orb: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(255,255,255,0.045)",
    right: -70,
    top: -90,
  },
  profileTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    borderColor: colors.gold,
    backgroundColor: "rgba(0,0,0,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: colors.goldSoft,
    fontWeight: "600",
    fontSize: 18,
    letterSpacing: 0.5,
  },
  name: {
    color: colors.text,
    fontWeight: "600",
    fontSize: 18,
    letterSpacing: -0.3,
  },
  email: { color: colors.cardText, fontSize: 12, marginTop: 3 },

  stats: {
    flexDirection: "row",
    marginTop: 18,
    backgroundColor: "rgba(0,0,0,0.22)",
    borderRadius: radius.md,
    paddingVertical: 12,
  },
  statCol: { flex: 1, alignItems: "center" },
  statDivider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: "rgba(159,216,194,0.25)",
  },
  statNum: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  statLabel: { color: colors.cardText, fontSize: 11, marginTop: 2 },

  ai: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: radius.lg + 2,
    borderWidth: 1,
    borderColor: colors.goldBorder,
  },
  aiIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  aiTitle: { color: colors.goldSoft, fontSize: 15, fontWeight: "600" },
  aiSub: { color: "#bfb59d", fontSize: 12 },

  section: { ...fonts.eyebrow, marginTop: 6, marginLeft: 4 },
  group: {
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  divider: {
    position: "absolute",
    left: 64,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  itemTitle: { color: colors.text, fontWeight: "500", fontSize: 15 },
  itemSub: { color: colors.muted, fontSize: 12 },
  pill: { borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },

  logout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: colors.panel,
    borderColor: colors.redBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 15,
    marginTop: 8,
  },
});
