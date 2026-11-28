// PaisaFlow Categories (premium): expense/income toggle, 2-column tile grid with
// usage + this month's total, "add" tile, live-preview editor sheet.
import { useLayoutEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Plus from "lucide-react-native/icons/plus";
import Info from "lucide-react-native/icons/info";
import { useFinance } from "../context/FinanceContext";
import {
  Screen,
  Sheet,
  Input,
  TypeSwitch,
  FormError,
  Button,
  IconButton,
  Segmented,
  confirm,
  Row,
  Label,
  PressableScale,
  haptic,
} from "../components/ui";
import CategoryIcon, {
  ICONS,
  IconByName,
  withAlpha,
} from "../components/CategoryIcon";
import { currentMonth } from "../lib/format";
import { colors, fonts, radius } from "../theme";

const COLORS = [
  "#2fd39a",
  "#5ee6b4",
  "#d9b56c",
  "#f0b45c",
  "#60a5fa",
  "#38bdf8",
  "#8b86f0",
  "#a78bfa",
  "#c084fc",
  "#f472b6",
  "#f39b9b",
  "#94a3b8",
];

export default function CategoriesScreen({ navigation }) {
  const {
    categories,
    transactions,
    budgets,
    categoryByName,
    money,
    add,
    update,
    remove,
  } = useFinance();
  const [tab, setTab] = useState("expense");
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setError("");
    setForm({ name: "", type: tab, icon: "Wallet", color: COLORS[0] });
  };
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <IconButton
          icon={Plus}
          color={colors.green}
          label="New category"
          onPress={openNew}
        />
      ),
    });
  });

  const month = currentMonth();
  const usage = (name) =>
    transactions.filter((t) => t.category === name).length;
  const thisMonth = (name) =>
    transactions
      .filter((t) => t.category === name && t.date?.startsWith(month))
      .reduce((s, t) => s + Number(t.amount), 0);
  const list = categories
    .filter((c) => c.type === tab)
    .sort(
      (a, b) =>
        thisMonth(b.name) - thisMonth(a.name) || a.name.localeCompare(b.name),
    );
  const count = (type) => categories.filter((c) => c.type === type).length;

  const save = async () => {
    const name = form.name.trim();
    if (!name) return setError("Enter a category name.");
    const clash = categories.find(
      (c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== form.id,
    );
    if (clash) return setError(`“${clash.name}” already exists.`);
    setSaving(true);
    setError("");
    try {
      const payload = {
        name,
        type: form.type,
        icon: form.icon,
        color: form.color,
      };
      if (form.id) await update("categories", form.id, payload);
      else await add("categories", payload);
      haptic.success();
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
      used
        ? `${used} transaction${used === 1 ? "" : "s"} will keep the name “${form.name}”.`
        : "No transactions use it.",
      budgets.some((b) => b.category === form.name)
        ? "Its budget will also be removed."
        : "",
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
          { value: "expense", label: `Expense · ${count("expense")}` },
          { value: "income", label: `Income · ${count("income")}` },
        ]}
      />

      <View style={styles.grid}>
        {list.map((c) => {
          const amt = thisMonth(c.name);
          const color = c.color || colors.green;
          return (
            <PressableScale
              key={c.id}
              scaleTo={0.96}
              onPress={() => {
                setError("");
                setForm({ ...c });
              }}
              style={styles.tile}
            >
              <View
                pointerEvents="none"
                style={[
                  styles.tileGlow,
                  { backgroundColor: withAlpha(color, 0.08) },
                ]}
              />
              <CategoryIcon
                category={c.name}
                categoryByName={categoryByName}
                box={40}
              />
              <Text style={styles.tileName} numberOfLines={1}>
                {c.name}
              </Text>
              <Text
                style={[
                  styles.tileAmt,
                  { color: amt ? colors.text : colors.faint },
                ]}
                numberOfLines={1}
              >
                {amt ? money(amt) : "—"}
              </Text>
              <Text style={fonts.tiny} numberOfLines={1}>
                {usage(c.name)} txn{usage(c.name) === 1 ? "" : "s"} · this month
              </Text>
            </PressableScale>
          );
        })}

        <PressableScale
          scaleTo={0.96}
          onPress={openNew}
          style={[styles.tile, styles.addTile]}
        >
          <View style={styles.addIcon}>
            <Plus size={20} color={colors.green} />
          </View>
          <Text style={[styles.tileName, { color: colors.green }]}>
            New category
          </Text>
          <Text style={fonts.tiny}>
            {tab === "expense" ? "Pets, Gym, Rent..." : "Freelance, Rent in..."}
          </Text>
        </PressableScale>
      </View>

      <Row gap={8} style={styles.note}>
        <Info size={14} color={colors.muted} />
        <Text style={[fonts.tiny, { flex: 1, lineHeight: 16 }]}>
          Renaming a category also updates all past transactions.
        </Text>
      </Row>

      <Sheet
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit category" : "New category"}
      >
        {form ? (
          <>
            {/* live preview */}
            <View
              style={[
                styles.preview,
                {
                  borderColor: withAlpha(form.color, 0.35),
                  backgroundColor: withAlpha(form.color, 0.08),
                },
              ]}
            >
              <View
                style={[
                  styles.previewIcon,
                  {
                    backgroundColor: withAlpha(form.color, 0.16),
                    borderColor: withAlpha(form.color, 0.3),
                  },
                ]}
              >
                <IconByName name={form.icon} size={26} color={form.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.previewName} numberOfLines={1}>
                  {form.name || "Category name"}
                </Text>
                <Text style={fonts.tiny}>
                  {form.type === "income" ? "Income" : "Expense"} category
                </Text>
              </View>
            </View>

            <TypeSwitch
              value={form.type}
              onChange={(type) => setForm({ ...form, type })}
              disabled={Boolean(form.id && usage(form.name))}
            />
            <Input
              label="Name"
              value={form.name}
              onChangeText={(v) => setForm({ ...form, name: v })}
              placeholder="Pets"
              maxLength={40}
            />

            <Label>Icon</Label>
            <View style={styles.iconGrid}>
              {Object.keys(ICONS).map((name) => {
                const on = form.icon === name;
                return (
                  <Pressable
                    key={name}
                    accessibilityLabel={name}
                    onPress={() => {
                      haptic.select();
                      setForm({ ...form, icon: name });
                    }}
                    style={[
                      styles.iconPick,
                      on && {
                        borderColor: form.color,
                        backgroundColor: withAlpha(form.color, 0.14),
                      },
                    ]}
                  >
                    <IconByName
                      name={name}
                      size={17}
                      color={on ? form.color : colors.muted}
                    />
                  </Pressable>
                );
              })}
            </View>

            <Label>Colour</Label>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
              {COLORS.map((c) => {
                const on = form.color === c;
                return (
                  <Pressable
                    key={c}
                    accessibilityLabel={c}
                    onPress={() => {
                      haptic.select();
                      setForm({ ...form, color: c });
                    }}
                    style={[styles.swatchRing, on && { borderColor: c }]}
                  >
                    <View style={[styles.swatch, { backgroundColor: c }]} />
                  </Pressable>
                );
              })}
            </View>

            <FormError message={error} />
            <Button
              title={form.id ? "Save changes" : "Create category"}
              onPress={save}
              loading={saving}
            />
            {form.id ? (
              <Button title="Delete category" variant="ghost" onPress={del} />
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: {
    width: "48.4%",
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 14,
    gap: 4,
    overflow: "hidden",
  },
  tileGlow: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    right: -50,
    top: -50,
  },
  tileName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "500",
    marginTop: 10,
  },
  tileAmt: {
    fontSize: 17,
    fontWeight: "300",
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
  },

  addTile: {
    borderStyle: "dashed",
    borderColor: colors.greenBorder,
    backgroundColor: "transparent",
    justifyContent: "center",
  },
  addIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.greenBg,
    alignItems: "center",
    justifyContent: "center",
  },

  note: { justifyContent: "center", paddingHorizontal: 8 },

  preview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 14,
  },
  previewIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  previewName: { color: colors.text, fontSize: 17, fontWeight: "600" },

  iconGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  iconPick: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  swatchRing: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  swatch: { width: 28, height: 28, borderRadius: 14 },
});
