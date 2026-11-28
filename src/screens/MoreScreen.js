import { Pressable, StyleSheet, Text, View } from "react-native";
import Wallet from "lucide-react-native/icons/wallet";
import Repeat from "lucide-react-native/icons/repeat";
import Target from "lucide-react-native/icons/target";
import Tags from "lucide-react-native/icons/tags";
import User from "lucide-react-native/icons/user";
import Settings from "lucide-react-native/icons/settings";
import LogOut from "lucide-react-native/icons/log-out";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Sparkles from "lucide-react-native/icons/sparkles";
import { useAuth } from "../context/AuthContext";
import { useFinance } from "../context/FinanceContext";
import { Screen, Header, confirm } from "../components/ui";
import SyncBanner from "../components/SyncBanner";
import { budgetAlerts } from "../lib/stats";
import { currentMonth, daysUntil } from "../lib/format";
import { colors, fonts } from "../theme";

export default function MoreScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { budgets, goals, recurring, categories, transactions, settings, pendingChanges } = useFinance();

  const alerts = budgetAlerts(transactions, budgets, currentMonth(), settings.budgetAlertPercent).length;
  const due = recurring.filter((r) => r.active !== false && daysUntil(r.nextDate) <= 0).length;

  const items = [
    { icon: Sparkles, title: "PaisaFlow AI", sub: "Ask anything about your money", route: "AIChat" },
    { icon: Wallet, title: "Budgets", sub: alerts ? `${alerts} need attention` : `${budgets.length} monthly limits`, route: "Budgets", warn: alerts > 0 },
    { icon: Repeat, title: "Recurring", sub: due ? `${due} due now` : `${recurring.length} bills & subscriptions`, route: "Recurring", warn: due > 0 },
    { icon: Target, title: "Savings Goals", sub: `${goals.length} goals`, route: "Goals" },
    { icon: Tags, title: "Categories", sub: `${categories.length} categories`, route: "Categories" },
  ];
  const account = [
    { icon: User, title: "My Profile", sub: "Name, phone, password", route: "Profile" },
    { icon: Settings, title: "Settings", sub: "Currency, alerts, your data", route: "Settings" },
  ];

  const List = ({ data }) => (
    <View style={styles.group}>
      {data.map(({ icon: Icon, title, sub, route, warn }, i) => (
        <Pressable
          key={route}
          onPress={() => navigation.navigate(route)}
          style={({ pressed }) => [styles.item, i < data.length - 1 && styles.divider, pressed && { backgroundColor: colors.panelHigh }]}
        >
          <View style={styles.icon}>
            <Icon size={19} color={colors.greenSoft} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: colors.text, fontWeight: "700", fontSize: 15 }}>{title}</Text>
            <Text style={{ color: warn ? colors.amber : colors.muted, fontSize: 12 }}>{sub}</Text>
          </View>
          <ChevronRight size={18} color={colors.faint} />
        </Pressable>
      ))}
    </View>
  );

  return (
    <Screen>
      <Header title="More" />
      <SyncBanner />
      <Pressable style={styles.profile} onPress={() => navigation.navigate("Profile")}>
        <View style={styles.avatar}>
          <Text style={{ color: "#75e1b9", fontWeight: "800", fontSize: 20 }}>{(user?.name || "P").charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: "800", fontSize: 17 }}>{user?.name || "My Account"}</Text>
          <Text style={{ color: "#b5c8c0", fontSize: 12, marginTop: 3 }}>{user?.email}</Text>
        </View>
        <ChevronRight size={18} color="#91b5a7" />
      </Pressable>

      <Text style={[fonts.eyebrow, { marginTop: 6 }]}>PLAN</Text>
      <List data={items} />
      <Text style={[fonts.eyebrow, { marginTop: 6 }]}>ACCOUNT</Text>
      <List data={account} />

      <Pressable
        style={({ pressed }) => [styles.logout, pressed && { opacity: 0.8 }]}
        onPress={async () => (await confirm(
            "Log out?",
            pendingChanges
              ? `${pendingChanges} change${pendingChanges === 1 ? "" : "s"} made offline haven't synced yet and will be lost. Connect to the internet first to keep them.`
              : "You'll need your password to log in again.",
            { confirmText: "Log out" },
          )) && logout()}
      >
        <LogOut size={18} color={colors.red} />
        <Text style={{ color: colors.red, fontWeight: "700", fontSize: 15 }}>Log out</Text>
      </Pressable>
      <Text style={[fonts.tiny, { textAlign: "center", marginTop: 6, color: colors.faint }]}>PaisaFlow · Made for smarter money decisions</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: colors.greenDeep, borderColor: "#285c4b", borderWidth: 1, borderRadius: 16, padding: 16 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#275d50", alignItems: "center", justifyContent: "center" },
  group: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.border, borderRadius: 14, overflow: "hidden" },
  item: { flexDirection: "row", alignItems: "center", gap: 14, padding: 15 },
  divider: { borderBottomWidth: 1, borderBottomColor: "#1e2833" },
  icon: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.greenBg, alignItems: "center", justifyContent: "center" },
  logout: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: colors.redBg, borderColor: colors.redBorder, borderWidth: 1, borderRadius: 12, padding: 15, marginTop: 8 },
});
