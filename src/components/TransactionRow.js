import { Pressable, Text, View } from "react-native";
import CategoryIcon from "./CategoryIcon";
import { colors } from "../theme";

export default function TransactionRow({ t, categoryByName, money, fmtDate, onPress, showDate = true, last }) {
  const income = t.type === "income";
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 12,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: "#222d38",
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <CategoryIcon category={t.category} categoryByName={categoryByName} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: colors.text, fontSize: 14, fontWeight: "600" }} numberOfLines={1}>
          {t.name}
        </Text>
        <Text style={{ color: colors.muted, fontSize: 11 }} numberOfLines={1}>
          {[t.category, showDate && fmtDate(t.date), t.paymentMethod, t.note].filter(Boolean).join(" · ")}
        </Text>
      </View>
      <Text style={{ color: income ? "#39d7a2" : colors.text, fontWeight: "700", fontSize: 14 }}>
        {income ? "+" : "-"}
        {money(t.amount)}
      </Text>
    </Pressable>
  );
}
