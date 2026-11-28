// Small strip that tells the user they're offline and how many changes are
// waiting to sync. Shows nothing when everything is online and saved.
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import CloudOff from "lucide-react-native/icons/cloud-off";
import RefreshCw from "lucide-react-native/icons/refresh-cw";
import TriangleExclamationPoint from "lucide-react-native/icons/triangle-exclamation-point";
import X from "lucide-react-native/icons/x";
import { useFinance } from "../context/FinanceContext";
import { colors } from "../theme";

const plural = (n) => `${n} change${n === 1 ? "" : "s"}`;

export default function SyncBanner({ style }) {
  const { offline, pendingChanges, syncNow, syncProblem, clearSyncProblem } = useFinance();
  const [busy, setBusy] = useState(false);

  const retry = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await syncNow();
    } finally {
      setBusy(false);
    }
  };

  if (syncProblem) {
    return (
      <View style={[styles.bar, styles.problem, style]}>
        <TriangleExclamationPoint size={16} color={colors.red} />
        <Text style={[styles.title, { flex: 1, color: colors.red }]}>{syncProblem}</Text>
        <Pressable onPress={clearSyncProblem} hitSlop={10} accessibilityLabel="Dismiss">
          <X size={16} color={colors.red} />
        </Pressable>
      </View>
    );
  }

  if (!offline && !pendingChanges) return null;

  const title = offline ? "You're offline" : `Syncing ${plural(pendingChanges)}…`;
  const sub = offline
    ? pendingChanges
      ? `${plural(pendingChanges)} saved on this phone. They'll sync when you're back online.`
      : "Showing your saved data. You can still add and edit transactions."
    : "Sending your offline changes to the server.";

  return (
    <Pressable
      onPress={retry}
      style={({ pressed }) => [styles.bar, offline ? styles.offline : styles.syncing, pressed && { opacity: 0.8 }, style]}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub} Tap to retry.`}
    >
      {offline ? <CloudOff size={18} color={colors.amber} /> : <RefreshCw size={16} color={colors.greenSoft} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.title, { color: offline ? colors.amber : colors.greenSoft }]}>{title}</Text>
        <Text style={styles.sub}>{sub}</Text>
      </View>
      {busy ? (
        <ActivityIndicator size="small" color={colors.muted} />
      ) : (
        <Text style={styles.retry}>Retry</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 },
  offline: { backgroundColor: colors.amberBg, borderColor: "#5c4a1f" },
  syncing: { backgroundColor: colors.greenBg, borderColor: "#285c4b" },
  problem: { backgroundColor: colors.redBg, borderColor: colors.redBorder },
  title: { fontSize: 13, fontWeight: "700" },
  sub: { fontSize: 11, color: colors.textSoft },
  retry: { fontSize: 12, fontWeight: "700", color: colors.textSoft },
});
