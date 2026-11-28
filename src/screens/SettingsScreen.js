// PaisaFlow Settings (premium): grouped preferences with live previews,
// alert-level stepper + presets, data actions as rows, calm danger zone.
import { useState } from "react";
import {
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Constants from "expo-constants";
import Save from "lucide-react-native/icons/save";
import Share2 from "lucide-react-native/icons/share-2";
import Tags from "lucide-react-native/icons/tags";
import TriangleExclamationPoint from "lucide-react-native/icons/triangle-exclamation-point";
import Minus from "lucide-react-native/icons/minus";
import Plus from "lucide-react-native/icons/plus";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Coins from "lucide-react-native/icons/coins";
import CalendarIcon from "lucide-react-native/icons/calendar";
import Bell from "lucide-react-native/icons/bell";
import Wallet from "lucide-react-native/icons/wallet";
import { useFinance, DEFAULT_SETTINGS } from "../context/FinanceContext";
import {
  Screen,
  Card,
  SectionTitle,
  Input,
  Select,
  FormError,
  Button,
  Sheet,
  Toast,
  Row,
  PressableScale,
  haptic,
} from "../components/ui";
import { withAlpha } from "../components/CategoryIcon";
import {
  CURRENCIES,
  DATE_FORMATS,
  makeMoney,
  makeDate,
  todayISO,
} from "../lib/format";
import { API_URL } from "../config";
import { colors, fonts, radius } from "../theme";

const ALERT_PRESETS = [70, 80, 90, 100];

// Small coloured icon tile + title + hint, used as a section label inside cards.
function RowHead({ Icon, color, title, hint, right }) {
  return (
    <Row gap={12}>
      <View
        style={[
          styles.tile,
          {
            backgroundColor: withAlpha(color, 0.12),
            borderColor: withAlpha(color, 0.22),
          },
        ]}
      >
        <Icon size={16} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {hint ? <Text style={fonts.tiny}>{hint}</Text> : null}
      </View>
      {right}
    </Row>
  );
}

function Preview({ text }) {
  return (
    <View style={styles.preview}>
      <Text style={styles.previewText}>{text}</Text>
    </View>
  );
}

export default function SettingsScreen({ navigation }) {
  const { settings, updateSettings, resetAll, transactions } = useFinance();
  const [form, setForm] = useState({
    ...DEFAULT_SETTINGS,
    ...settings,
    openingBalance: String(settings.openingBalance ?? 0),
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState("");
  const [resetError, setResetError] = useState("");
  const version = Constants.expoConfig?.version || "1.0.0";

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await updateSettings({
        currency: form.currency,
        dateFormat: form.dateFormat,
        budgetAlertPercent: Number(form.budgetAlertPercent),
        openingBalance: Number(form.openingBalance) || 0,
      });
      setToast("Settings saved");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  // Shares all transactions as CSV text (WhatsApp, Gmail, Drive...).
  const exportCSV = async () => {
    const esc = (v) => {
      const s = v == null ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = [...transactions]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((t) =>
        [
          t.date,
          t.name,
          t.type,
          t.category,
          t.amount,
          t.paymentMethod || "",
          t.note || "",
        ]
          .map(esc)
          .join(","),
      );
    const csv = ["Date,Title,Type,Category,Amount,Paid via,Note", ...rows].join(
      "\n",
    );
    try {
      await Share.share({
        title: `PaisaFlow transactions ${todayISO()}`,
        message: csv,
      });
    } catch (e) {
      setToast(e.message);
    }
  };

  const doReset = async () => {
    if (resetText !== "RESET")
      return setResetError("Type RESET in capitals to confirm.");
    try {
      await resetAll();
      setResetOpen(false);
      setResetText("");
      setToast("All finance data deleted");
    } catch (e) {
      setResetError(e.message);
    }
  };

  const alert = Number(form.budgetAlertPercent);
  const setAlert = (v) => {
    haptic.select();
    setForm({ ...form, budgetAlertPercent: Math.min(100, Math.max(50, v)) });
  };
  const dirty =
    form.currency !== settings.currency ||
    form.dateFormat !== settings.dateFormat ||
    Number(form.budgetAlertPercent) !== Number(settings.budgetAlertPercent) ||
    (Number(form.openingBalance) || 0) !==
      (Number(settings.openingBalance) || 0);

  return (
    <Screen
      edges={[]}
      overlay={<Toast message={toast} onDone={() => setToast("")} />}
    >
      <SectionTitle
        title="Preferences"
        subtitle="Same settings as the PaisaFlow website"
      />

      {/* Currency */}
      <Card style={{ gap: 12 }}>
        <RowHead
          Icon={Coins}
          color={colors.gold}
          title="Currency"
          right={<Preview text={makeMoney(form.currency)(125000)} />}
        />
        <Select
          value={form.currency}
          onChange={(v) => setForm({ ...form, currency: v })}
          options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))}
        />
      </Card>

      {/* Date format */}
      <Card style={{ gap: 12 }}>
        <RowHead
          Icon={CalendarIcon}
          color="#60a5fa"
          title="Date format"
          right={<Preview text={makeDate(form.dateFormat)(todayISO())} />}
        />
        <View style={styles.pills}>
          {DATE_FORMATS.map((f) => {
            const on = f === form.dateFormat;
            return (
              <Pressable
                key={f}
                onPress={() => {
                  haptic.select();
                  setForm({ ...form, dateFormat: f });
                }}
                style={[styles.pill, on && styles.pillOn]}
              >
                <Text
                  style={{
                    color: on ? colors.text : colors.muted,
                    fontSize: 12,
                    fontWeight: "600",
                  }}
                  numberOfLines={1}
                >
                  {f}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Budget alert */}
      <Card style={{ gap: 14 }}>
        <RowHead
          Icon={Bell}
          color={colors.amber}
          title="Budget alert"
          hint="Warn me when a budget reaches this much"
        />
        <Row>
          <PressableScale
            onPress={() => setAlert(alert - 5)}
            scaleTo={0.9}
            style={styles.step}
            accessibilityLabel="Lower"
          >
            <Minus size={18} color={colors.text} />
          </PressableScale>
          <Text style={styles.alertValue}>{alert}%</Text>
          <PressableScale
            onPress={() => setAlert(alert + 5)}
            scaleTo={0.9}
            style={styles.step}
            accessibilityLabel="Higher"
          >
            <Plus size={18} color={colors.text} />
          </PressableScale>
        </Row>
        <View style={styles.pills}>
          {ALERT_PRESETS.map((v) => {
            const on = v === alert;
            return (
              <Pressable
                key={v}
                onPress={() => setAlert(v)}
                style={[
                  styles.pill,
                  on && {
                    backgroundColor: colors.amberBg,
                    borderColor: "#6b5222",
                    borderWidth: 1,
                  },
                ]}
              >
                <Text
                  style={{
                    color: on ? colors.amber : colors.muted,
                    fontSize: 12,
                    fontWeight: "600",
                  }}
                >
                  {v}%
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Opening balance */}
      <Card style={{ gap: 12 }}>
        <RowHead
          Icon={Wallet}
          color={colors.green}
          title="Opening balance"
          hint="Money you had before you started tracking"
        />
        <Input
          value={form.openingBalance}
          onChangeText={(v) =>
            setForm({ ...form, openingBalance: v.replace(/[^0-9.-]/g, "") })
          }
          keyboardType={
            Platform.OS === "ios" ? "numbers-and-punctuation" : "numeric"
          }
          placeholder="0"
        />
      </Card>

      <FormError message={error} />
      <Button
        title={dirty ? "Save settings" : "All changes saved"}
        icon={Save}
        onPress={save}
        loading={saving}
        disabled={!dirty}
      />

      {/* Data */}
      <SectionTitle
        title="Your data"
        subtitle={`${transactions.length} transactions saved securely`}
      />
      <View style={styles.group}>
        {[
          {
            Icon: Share2,
            color: colors.green,
            title: "Export transactions",
            hint: "Share as CSV to WhatsApp, Gmail, Drive",
            onPress: exportCSV,
            disabled: !transactions.length,
          },
          {
            Icon: Tags,
            color: colors.purple,
            title: "Manage categories",
            hint: "Add, rename or recolour",
            onPress: () => navigation.navigate("Categories"),
          },
        ].map(({ Icon, color, title, hint, onPress, disabled }, i) => (
          <Pressable
            key={title}
            disabled={disabled}
            onPress={() => {
              haptic.tap();
              onPress();
            }}
            style={({ pressed }) => [
              styles.groupRow,
              pressed && { backgroundColor: colors.panelHigh },
              disabled && { opacity: 0.45 },
            ]}
          >
            <RowHead
              Icon={Icon}
              color={color}
              title={title}
              hint={hint}
              right={<ChevronRight size={17} color={colors.faint} />}
            />
            {i === 0 ? <View style={styles.divider} /> : null}
          </Pressable>
        ))}
      </View>

      {/* Danger */}
      <View style={styles.danger}>
        <RowHead
          Icon={TriangleExclamationPoint}
          color={colors.red}
          title="Reset all data"
          hint="Deletes transactions, budgets, goals and recurring items. Your login stays."
        />
        <Button
          title="Reset everything"
          variant="danger"
          small
          style={{ marginTop: 14 }}
          onPress={() => {
            setResetError("");
            setResetText("");
            setResetOpen(true);
          }}
        />
      </View>

      <View style={{ alignItems: "center", gap: 3 }}>
        <Text style={[fonts.tiny, { color: colors.faint }]}>
          PaisaFlow v{version}
        </Text>
        {__DEV__ ? (
          <Text style={[fonts.tiny, { color: colors.faint }]}>
            Server: {API_URL}
          </Text>
        ) : null}
      </View>

      <Sheet
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset all data?"
        subtitle="This permanently deletes your finance data. It can't be undone."
      >
        <Text style={fonts.small}>
          Type{" "}
          <Text style={{ color: colors.red, fontWeight: "700" }}>RESET</Text> to
          confirm.
        </Text>
        <Input
          value={resetText}
          onChangeText={setResetText}
          placeholder="RESET"
          autoCapitalize="characters"
        />
        <FormError message={resetError} />
        <Button
          title="Delete everything"
          variant="danger"
          onPress={doReset}
          disabled={resetText !== "RESET"}
        />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: { color: colors.text, fontSize: 15, fontWeight: "500" },
  preview: {
    backgroundColor: colors.panelHigh,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  previewText: {
    color: colors.textSoft,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },

  pills: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  pill: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: radius.sm,
  },
  pillOn: {
    backgroundColor: colors.panelHigh,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },

  step: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.panelHigh,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  alertValue: {
    flex: 1,
    textAlign: "center",
    color: colors.text,
    fontSize: 34,
    fontWeight: "300",
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
  },

  group: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  groupRow: { padding: 14 },
  divider: {
    position: "absolute",
    left: 60,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },

  danger: {
    backgroundColor: colors.panel,
    borderColor: colors.redBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 6,
  },
});
