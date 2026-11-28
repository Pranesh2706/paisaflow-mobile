import { useLayoutEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Plus from "lucide-react-native/icons/plus";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { useFinance } from "../context/FinanceContext";
import { Screen, Card, SectionTitle, Sheet, Input, TypeSwitch, FormError, Button, IconButton, Segmented, confirm, Row } from "../components/ui";
import CategoryIcon, { ICONS, IconByName } from "../components/CategoryIcon";
import { currentMonth } from "../lib/format";
import { colors, fonts } from "../theme";

const COLORS = ["#10b981", "#34d399", "#f59e0b", "#fbbf24", "#60a5fa", "#38bdf8", "#818cf8", "#a78bfa", "#c084fc", "#f472b6", "#f87171", "#94a3b8"];

export default function CategoriesScreen({ navigation }) {
  const { categories, transactions, budgets, categoryByName, money, add, update, remove } = useFinance();
  const [tab, setTab] = useState("expense");
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setError("");
    setForm({ name: "", type: tab, icon: "Wallet", color: COLORS[0] });
  };
  useLayoutEffect(() => {
    navigation.setOptions({ headerRight: () => <IconButton icon={Plus} color={colors.greenSoft} label="New category" onPress={openNew} /> });
  });

  const month = currentMonth();
  const usage = (name) => transactions.filter((t) => t.category === name).length;
  const thisMonth = (name) => transactions.filter((t) => t.category === name && t.date?.startsWith(month)).reduce((s, t) => s + Number(t.amount), 0);
  const list = categories.filter((c) => c.type === tab).sort((a, b) => a.name.localeCompare(b.name));

  const save = async () => {
    const name = form.name.trim();
    if (!name) return setError("Enter a category name.");
    const clash = categories.find((c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== form.id);
    if (clash) return setError(`“${clash.name}” already exists.`);
    setSaving(true);
    setError("");
    try {
      const payload = { name, type: form.type, icon: form.icon, color: form.color };
      if (form.id) await update("categories", form.id, payload);
      else await add("categories", payload);
      setForm(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    const used = usage(form.name);
    const msg = [
      used ? `${used} transaction${used === 1 ? "" : "s"} will keep the name “${form.name}”.` : "No transactions use it.",
      budgets.some((b) => b.category === form.name) ? "Its budget will also be removed." : "",
    ].join(" ");
    if (!(await confirm(`Delete “${form.name}”?`, msg))) return;
    try {
      await remove("categories", form.id);
      setForm(null);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <Screen edges={[]}>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: "expense", label: `Expense (${categories.filter((c) => c.type === "expense").length})` },
          { value: "income", label: `Income (${categories.filter((c) => c.type === "income").length})` },
        ]}
      />
      <Card>
        <SectionTitle title={tab === "expense" ? "Expense categories" : "Income categories"} subtitle="Tap to rename, recolour or delete" action="+ Add" onAction={openNew} />
        {list.map((c, i) => (
          <Pressable
            key={c.id}
            onPress={() => {
              setError("");
              setForm({ ...c });
            }}
            style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11, borderBottomWidth: i === list.length - 1 ? 0 : 1, borderBottomColor: "#222d38" }}
          >
            <CategoryIcon category={c.name} categoryByName={categoryByName} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ color: colors.text, fontWeight: "600" }}>{c.name}</Text>
              <Text style={fonts.tiny}>
                {usage(c.name)} transactions · {money(thisMonth(c.name))} this month
              </Text>
            </View>
            <ChevronRight size={17} color={colors.faint} />
          </Pressable>
        ))}
      </Card>
      <Text style={[fonts.tiny, { textAlign: "center" }]}>Renaming a category also updates all past transactions.</Text>

      <Sheet open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? "Edit category" : "New category"}>
        {form ? (
          <>
            <Row>
              <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: `${form.color}22`, alignItems: "center", justifyContent: "center" }}>
                <IconByName name={form.icon} size={24} color={form.color} />
              </View>
              <Text style={[fonts.h3, { flex: 1 }]} numberOfLines={1}>
                {form.name || "Preview"}
              </Text>
            </Row>
            <TypeSwitch value={form.type} onChange={(type) => setForm({ ...form, type })} disabled={Boolean(form.id && usage(form.name))} />
            <Input label="Name" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholder="e.g. Pets" maxLength={40} />
            <Text style={fonts.small}>Icon</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {Object.keys(ICONS).map((name) => (
                <Pressable
                  key={name}
                  accessibilityLabel={name}
                  onPress={() => setForm({ ...form, icon: name })}
                  style={{ width: 42, height: 42, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center", borderColor: form.icon === name ? form.color : colors.borderStrong, backgroundColor: form.icon === name ? `${form.color}22` : colors.surface }}
                >
                  <IconByName name={name} size={17} color={form.icon === name ? form.color : colors.muted} />
                </Pressable>
              ))}
            </View>
            <Text style={fonts.small}>Colour</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
              {COLORS.map((c) => (
                <Pressable key={c} accessibilityLabel={c} onPress={() => setForm({ ...form, color: c })} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, borderWidth: 3, borderColor: form.color === c ? colors.text : "transparent" }} />
              ))}
            </View>
            <FormError message={error} />
            <Button title={form.id ? "Save changes" : "Create category"} onPress={save} loading={saving} />
            {form.id ? <Button title="Delete category" variant="danger" onPress={del} /> : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
