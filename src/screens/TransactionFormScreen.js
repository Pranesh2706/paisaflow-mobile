// Add / edit a transaction (premium): big amount entry, quick-add chips,
// tappable category and payment chips, scanned-bill summary.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Save from "lucide-react-native/icons/save";
import Plus from "lucide-react-native/icons/plus";
import Trash from "lucide-react-native/icons/trash";
import ScanLine from "lucide-react-native/icons/scan-line";
import Sparkles from "lucide-react-native/icons/sparkles";
import TriangleExclamationPoint from "lucide-react-native/icons/triangle-exclamation-point";
import Smartphone from "lucide-react-native/icons/smartphone";
import Banknote from "lucide-react-native/icons/banknote";
import CreditCard from "lucide-react-native/icons/credit-card";
import Landmark from "lucide-react-native/icons/landmark";
import Wallet from "lucide-react-native/icons/wallet";
import { useFinance } from "../context/FinanceContext";
import {
  Screen,
  Input,
  TypeSwitch,
  DateField,
  FormError,
  Button,
  IconButton,
  confirm,
  Row,
  Label,
  haptic,
} from "../components/ui";
import CategoryIcon, { withAlpha } from "../components/CategoryIcon";
import { todayISO, currencySymbol } from "../lib/format";
import { colors, fonts, radius } from "../theme";

export const PAYMENT_METHODS = [
  "UPI",
  "Cash",
  "Debit Card",
  "Credit Card",
  "Net Banking",
  "Wallet",
];

const METHOD_ICONS = {
  UPI: Smartphone,
  Cash: Banknote,
  "Debit Card": CreditCard,
  "Credit Card": CreditCard,
  "Net Banking": Landmark,
  Wallet,
};

const QUICK = [100, 500, 1000, 2000];

/*
  Add / edit a transaction.
  route.params:
    transaction  – edit this one
    type         – "expense" | "income" for a new one
    prefill      – values read from a scanned bill { name, amount, date, category, paymentMethod, photoUri }
*/
export default function TransactionFormScreen({ route, navigation }) {
  const { transaction, type: startType, prefill } = route.params || {};
  const { categories, categoryByName, add, update, remove, settings, fmtDate } =
    useFinance();
  const editing = Boolean(transaction?.id);
  const amountRef = useRef(null);

  const [form, setForm] = useState(() => ({
    name: transaction?.name ?? prefill?.name ?? "",
    amount: transaction
      ? String(transaction.amount)
      : prefill?.amount
        ? String(prefill.amount)
        : "",
    type: transaction?.type ?? prefill?.type ?? startType ?? "expense",
    category: transaction?.category ?? prefill?.category ?? "",
    date: transaction?.date ?? prefill?.date ?? todayISO(),
    paymentMethod:
      transaction?.paymentMethod || prefill?.paymentMethod || "UPI",
    note: transaction?.note ?? prefill?.note ?? "",
  }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [amountFocused, setAmountFocused] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: editing
        ? "Edit transaction"
        : prefill
          ? "Check scanned bill"
          : form.type === "income"
            ? "Add income"
            : "Add expense",
      headerRight: editing
        ? () => (
            <IconButton
              icon={Trash}
              color={colors.red}
              label="Delete transaction"
              onPress={onDelete}
            />
          )
        : undefined,
    });
  });

  const options = categories.filter((c) => c.type === form.type);
  // Keep a valid category when switching between expense and income.
  useEffect(() => {
    if (!options.some((c) => c.name === form.category)) {
      const preferred =
        form.type === "income" ? ["Salary", "Other Income"] : ["Others"];
      const pick =
        preferred.find((n) => options.some((c) => c.name === n)) ||
        options[0]?.name ||
        "Others";
      setForm((f) => ({ ...f, category: pick }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.type, categories]);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const income = form.type === "income";
  const accent = income ? colors.green : colors.text;
  const symbol = currencySymbol(settings.currency).trim();
  const unsure = prefill?.amountConfidence === "low";

  const addQuick = (n) => {
    haptic.select();
    const cur = Number(String(form.amount).replace(/,/g, "")) || 0;
    set("amount")(String(cur + n));
  };

  const save = async () => {
    const amount = Number(String(form.amount).replace(/,/g, ""));
    if (!(amount > 0)) return setError("Enter an amount more than 0.");
    if (!form.name.trim())
      return setError("Add a title so you can find it later.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date || ""))
      return setError("Pick a valid date.");
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        amount,
        type: form.type,
        category: form.category || "Others",
        date: form.date,
        paymentMethod: form.paymentMethod,
        note: form.note.trim(),
      };
      if (editing) await update("transactions", transaction.id, payload);
      else await add("transactions", payload);
      haptic.success();
      if (prefill) navigation.navigate("Tabs", { screen: "Home" });
      else navigation.goBack();
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  };

  async function onDelete() {
    const ok = await confirm(
      "Delete transaction?",
      `“${transaction.name}” will be removed permanently.`,
    );
    if (!ok) return;
    try {
      await remove("transactions", transaction.id);
      navigation.goBack();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <Screen edges={[]}>
      {/* Scanned bill summary */}
      {prefill ? (
        <View style={styles.scanCard}>
          {prefill.photoUri ? (
            <Image source={{ uri: prefill.photoUri }} style={styles.thumb} />
          ) : (
            <View
              style={[
                styles.thumb,
                {
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: colors.panelHigh,
                },
              ]}
            >
              <ScanLine size={22} color={colors.greenSoft} />
            </View>
          )}
          <View style={{ flex: 1, gap: 4 }}>
            <Row gap={6}>
              <Sparkles size={13} color={colors.gold} />
              <Text style={styles.scanTitle}>
                {prefill.source === "ai"
                  ? "Read by PaisaFlow AI"
                  : "Filled from your bill"}
              </Text>
            </Row>
            <Text style={styles.scanSub}>
              {unsure
                ? "We weren't sure about the total. Please check the amount."
                : "Check the details, fix anything that's off, then save."}
            </Text>
          </View>
        </View>
      ) : null}

      <TypeSwitch value={form.type} onChange={set("type")} />

      {/* Big amount */}
      <Pressable
        onPress={() => amountRef.current?.focus()}
        style={[
          styles.amountBox,
          amountFocused && styles.amountFocused,
          unsure && styles.amountUnsure,
        ]}
      >
        <Text style={styles.amountLabel}>
          {income ? "Amount received" : "Amount spent"}
        </Text>
        <View style={styles.amountRow}>
          <Text
            style={[
              styles.amountSymbol,
              { color: form.amount ? accent : colors.faint },
            ]}
          >
            {symbol}
          </Text>
          <TextInput
            ref={amountRef}
            value={form.amount}
            onChangeText={(v) => set("amount")(v.replace(/[^0-9.,]/g, ""))}
            onFocus={() => setAmountFocused(true)}
            onBlur={() => setAmountFocused(false)}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={colors.faint}
            selectionColor={colors.green}
            autoFocus={!editing && !prefill}
            style={[styles.amountInput, { color: accent }]}
            maxLength={12}
          />
        </View>
        {unsure ? (
          <Row gap={6} style={{ justifyContent: "center" }}>
            <TriangleExclamationPoint size={13} color={colors.amber} />
            <Text style={{ color: colors.amber, fontSize: 12 }}>
              Double-check this total
            </Text>
          </Row>
        ) : null}
        <View style={styles.quickRow}>
          {QUICK.map((n) => (
            <Pressable
              key={n}
              onPress={() => addQuick(n)}
              style={({ pressed }) => [
                styles.quick,
                pressed && { backgroundColor: colors.borderStrong },
              ]}
            >
              <Text style={styles.quickText}>+{n.toLocaleString("en-IN")}</Text>
            </Pressable>
          ))}
        </View>
      </Pressable>

      <Input
        label="Title"
        value={form.name}
        onChangeText={set("name")}
        placeholder={income ? "Monthly salary" : "Groceries at DMart"}
        maxLength={80}
      />

      {/* Category chips */}
      <View style={{ gap: 10 }}>
        <Label>Category</Label>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
          style={{ marginHorizontal: -20 }}
        >
          {options.map((c) => {
            const on = c.name === form.category;
            const color = c.color || colors.green;
            return (
              <Pressable
                key={c.name}
                onPress={() => {
                  haptic.select();
                  set("category")(c.name);
                }}
                style={[
                  styles.catChip,
                  on && {
                    borderColor: color,
                    backgroundColor: withAlpha(color, 0.12),
                  },
                ]}
              >
                <CategoryIcon
                  category={c.name}
                  categoryByName={categoryByName}
                  size={14}
                  box={28}
                />
                <Text style={[styles.catText, on && { color: colors.text }]}>
                  {c.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Payment method chips */}
      <View style={{ gap: 10 }}>
        <Label>Paid via</Label>
        <View style={styles.methodGrid}>
          {PAYMENT_METHODS.map((m) => {
            const on = m === form.paymentMethod;
            const Icon = METHOD_ICONS[m] || Wallet;
            return (
              <Pressable
                key={m}
                onPress={() => {
                  haptic.select();
                  set("paymentMethod")(m);
                }}
                style={[styles.method, on && styles.methodOn]}
              >
                <Icon size={15} color={on ? colors.green : colors.muted} />
                <Text style={[styles.methodText, on && { color: colors.text }]}>
                  {m}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <DateField
        label="Date"
        value={form.date}
        onChange={set("date")}
        format={fmtDate}
        maximumDate={new Date()}
      />

      {/* Bill items */}
      {prefill?.items?.length ? (
        <View style={styles.items}>
          <Text style={fonts.eyebrow}>ITEMS ON THE BILL</Text>
          {prefill.items.map((i, n) => (
            <Row key={n}>
              <Text
                style={{ color: colors.textSoft, fontSize: 13, flex: 1 }}
                numberOfLines={1}
              >
                {i.name}
                {i.qty > 1 ? (
                  <Text style={{ color: colors.faint }}>{`  × ${i.qty}`}</Text>
                ) : null}
              </Text>
              {i.amount ? (
                <Text style={styles.itemAmt}>₹{i.amount}</Text>
              ) : null}
            </Row>
          ))}
        </View>
      ) : null}

      <Input
        label="Note (optional)"
        value={form.note}
        onChangeText={set("note")}
        placeholder="Add a short note"
        maxLength={200}
        multiline
      />

      <FormError message={error} />
      <Button
        title={
          saving
            ? "Saving..."
            : editing
              ? "Save changes"
              : income
                ? "Save income"
                : "Save expense"
        }
        icon={editing ? Save : Plus}
        onPress={save}
        loading={saving}
      />
      {editing ? (
        <Button
          title="Delete transaction"
          variant="ghost"
          icon={Trash}
          onPress={onDelete}
          style={{ marginTop: -6 }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scanCard: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    backgroundColor: colors.goldBg,
    borderColor: colors.goldBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 12,
  },
  thumb: { width: 52, height: 68, borderRadius: 10 },
  scanTitle: { color: colors.goldSoft, fontWeight: "600", fontSize: 13 },
  scanSub: { color: "#c9c2b0", fontSize: 12, lineHeight: 17 },

  amountBox: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.xl,
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 8,
  },
  amountFocused: {
    borderColor: colors.greenBorder,
    backgroundColor: colors.panelHigh,
  },
  amountUnsure: { borderColor: "#6b5222" },
  amountLabel: { color: colors.muted, fontSize: 12 },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  amountSymbol: { fontSize: 30, fontWeight: "300", marginRight: 4 },
  amountInput: {
    fontSize: 46,
    fontWeight: "300",
    letterSpacing: -1.5,
    minWidth: 60,
    paddingVertical: 0,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  quickRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  quick: {
    backgroundColor: colors.panelHigh,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickText: {
    color: colors.textSoft,
    fontSize: 12,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },

  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingLeft: 5,
    paddingRight: 14,
    paddingVertical: 5,
  },
  catText: { color: colors.textSoft, fontSize: 13, fontWeight: "500" },

  methodGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  method: {
    width: "31.6%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: 11,
  },
  methodOn: { borderColor: colors.green, backgroundColor: colors.greenBg },
  methodText: { color: colors.muted, fontSize: 12, fontWeight: "500" },

  items: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 14,
    gap: 10,
  },
  itemAmt: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
});
