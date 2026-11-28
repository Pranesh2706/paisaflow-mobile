import { useEffect, useLayoutEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import Save from "lucide-react-native/icons/save";
import Plus from "lucide-react-native/icons/plus";
import Trash from "lucide-react-native/icons/trash";
import ScanLine from "lucide-react-native/icons/scan-line";
import Sparkles from "lucide-react-native/icons/sparkles";
import { useFinance } from "../context/FinanceContext";
import {
  Screen,
  Input,
  TypeSwitch,
  Select,
  DateField,
  FormError,
  Button,
  IconButton,
  confirm,
  Row,
} from "../components/ui";
import CategoryIcon from "../components/CategoryIcon";
import { todayISO, currencySymbol } from "../lib/format";
import { colors, fonts } from "../theme";

export const PAYMENT_METHODS = [
  "UPI",
  "Cash",
  "Debit Card",
  "Credit Card",
  "Net Banking",
  "Wallet",
];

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

  const save = async () => {
    const amount = Number(String(form.amount).replace(/,/g, ""));
    if (!form.name.trim()) return setError("Please enter a title.");
    if (!(amount > 0)) return setError("Amount must be more than 0.");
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
      if (prefill) {
        // Saved a scanned bill: close this form and open the Home tab.
        navigation.navigate("Tabs", { screen: "Home" });
      } else {
        navigation.goBack();
      }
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
      {prefill ? (
        <View
          style={{
            backgroundColor: colors.greenBg,
            borderColor: "#285c4b",
            borderWidth: 1,
            borderRadius: 12,
            padding: 12,
            flexDirection: "row",
            gap: 12,
            alignItems: "center",
          }}
        >
          {prefill.photoUri ? (
            <Image
              source={{ uri: prefill.photoUri }}
              style={{ width: 52, height: 68, borderRadius: 6 }}
            />
          ) : (
            <ScanLine size={22} color={colors.greenSoft} />
          )}
          <View style={{ flex: 1, gap: 3 }}>
            <Row gap={6}>
              {prefill.source === "ai" ? (
                <Sparkles size={14} color={colors.purple} />
              ) : null}
              <Text
                style={{ color: "#b8f3dc", fontWeight: "700", fontSize: 13 }}
              >
                {prefill.source === "ai"
                  ? "Read by PaisaFlow AI"
                  : "Filled from your bill"}
              </Text>
            </Row>
            <Text style={{ color: "#91b5a7", fontSize: 12, lineHeight: 17 }}>
              {prefill.amountConfidence === "low"
                ? "We weren't sure about the total. Please check the amount."
                : "Check the details below, change anything that's wrong, then save."}
            </Text>
          </View>
        </View>
      ) : null}

      {prefill?.items?.length ? (
        <View
          style={{
            backgroundColor: colors.panel,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 12,
            padding: 12,
            gap: 8,
          }}
        >
          <Text style={fonts.tiny}>ITEMS ON THE BILL</Text>
          {prefill.items.map((i, n) => (
            <Row key={n}>
              <Text
                style={{ color: colors.textSoft, fontSize: 13, flex: 1 }}
                numberOfLines={1}
              >
                {i.name}
                {i.qty > 1 ? ` × ${i.qty}` : ""}
              </Text>
              {i.amount ? (
                <Text
                  style={{
                    color: colors.text,
                    fontSize: 13,
                    fontWeight: "600",
                  }}
                >
                  ₹{i.amount}
                </Text>
              ) : null}
            </Row>
          ))}
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <Text style={fonts.small}>Type</Text>
        <TypeSwitch value={form.type} onChange={set("type")} />
      </View>

      <Input
        label={`Amount (${currencySymbol(settings.currency).trim()})`}
        value={form.amount}
        onChangeText={(v) => set("amount")(v.replace(/[^0-9.,]/g, ""))}
        keyboardType="decimal-pad"
        placeholder="0"
        autoFocus={!editing && !prefill}
        style={{}}
      />
      <Input
        label="Title"
        value={form.name}
        onChangeText={set("name")}
        placeholder={
          form.type === "income"
            ? "e.g. Monthly salary"
            : "e.g. Groceries at DMart"
        }
        maxLength={80}
      />

      <Select
        label="Category"
        value={form.category}
        onChange={set("category")}
        options={options.map((c) => c.name)}
        renderIcon={(name) => (
          <CategoryIcon
            category={name}
            categoryByName={categoryByName}
            size={15}
            box={30}
          />
        )}
      />

      <Row gap={12} style={{ alignItems: "flex-start" }}>
        <View style={{ flex: 1 }}>
          <DateField
            label="Date"
            value={form.date}
            onChange={set("date")}
            format={fmtDate}
            maximumDate={new Date()}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Select
            label="Paid via"
            value={form.paymentMethod}
            onChange={set("paymentMethod")}
            options={PAYMENT_METHODS}
          />
        </View>
      </Row>

      <Input
        label="Note (optional)"
        value={form.note}
        onChangeText={set("note")}
        placeholder="Add a short note"
        maxLength={200}
      />

      <FormError message={error} />
      <Button
        title={
          saving ? "Saving..." : editing ? "Save changes" : "Save transaction"
        }
        icon={editing ? Save : Plus}
        onPress={save}
        loading={saving}
      />
      {editing ? (
        <Button
          title="Delete"
          variant="danger"
          icon={Trash}
          onPress={onDelete}
        />
      ) : null}
    </Screen>
  );
}
