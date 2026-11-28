import { Pressable, StyleSheet, Text, View } from "react-native";
import CategoryIcon from "./CategoryIcon";
import { haptic } from "./ui";
import { colors, fonts, radius } from "../theme";

export default function TransactionRow({
  t,
  categoryByName,
  money,
  fmtDate,
  onPress,
  showDate = true,
  last,
}) {
  const income = t.type === "income";
  const meta = [t.category, showDate && fmtDate(t.date), t.paymentMethod]
    .filter(Boolean)
    .join(" · ");

  return (
    <Pressable
      onPress={() => {
        if (!onPress) return;
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <CategoryIcon category={t.category} categoryByName={categoryByName} />

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {t.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {meta}
        </Text>
        {t.note ? (
          <Text style={styles.note} numberOfLines={1}>
            {t.note}
          </Text>
        ) : null}
      </View>

      <View style={{ alignItems: "flex-end" }}>
        <Text
          style={[
            styles.amount,
            { color: income ? colors.green : colors.text },
          ]}
        >
          {income ? "+" : "−"}
          {money(t.amount)}
        </Text>
        {income ? <Text style={styles.tag}>Income</Text> : null}
      </View>

      {!last ? <View style={styles.divider} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 13,
    paddingHorizontal: 6,
    marginHorizontal: -6,
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: colors.panelHigh },
  body: { flex: 1, gap: 3 },
  name: { color: colors.text, fontSize: 15, fontWeight: "500" },
  meta: { color: colors.muted, fontSize: 12 },
  note: { color: colors.faint, fontSize: 11, fontStyle: "italic" },
  amount: { ...fonts.amount },
  tag: {
    color: colors.greenSoft,
    fontSize: 10,
    marginTop: 3,
    letterSpacing: 0.4,
  },
  // divider starts after the icon, like iOS lists
  divider: {
    position: "absolute",
    left: 60,
    right: 6,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
});
