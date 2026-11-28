import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Check from "lucide-react-native/icons/check";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import CalendarIcon from "lucide-react-native/icons/calendar";
import X from "lucide-react-native/icons/x";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { colors, radius, fonts } from "../theme";

// ---------- layout ----------
export function Screen({ children, refreshing, onRefresh, scroll = true, padded = true, edges = ["top"], overlay }) {
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[padded && styles.screenPad, { paddingBottom: 110 }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.green} colors={[colors.green]} /> : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, padded && styles.screenPad]}>{children}</View>
  );
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      {body}
      {overlay}
    </SafeAreaView>
  );
}

export function Header({ eyebrow, title, subtitle, right }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={fonts.eyebrow}>{eyebrow}</Text> : null}
        <Text style={[fonts.h1, eyebrow && { marginTop: 6 }]}>{title}</Text>
        {subtitle ? <Text style={[fonts.small, { marginTop: 6 }]}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Card({ children, style, onPress }) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }, style]}>
      {children}
    </Pressable>
  );
}

export function SectionTitle({ title, subtitle, action, onAction }) {
  return (
    <View style={styles.sectionTitle}>
      <View style={{ flex: 1 }}>
        <Text style={fonts.h3}>{title}</Text>
        {subtitle ? <Text style={[fonts.tiny, { marginTop: 3 }]}>{subtitle}</Text> : null}
      </View>
      {action ? (
        <Pressable onPress={onAction} hitSlop={10}>
          <Text style={styles.link}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Row({ children, style, gap = 10 }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>;
}

// ---------- buttons ----------
export function Button({ title, onPress, icon: Icon, variant = "primary", loading, disabled, style, small }) {
  const v = {
    primary: { bg: colors.green, fg: colors.onGreen, border: colors.green },
    secondary: { bg: colors.panelHigh, fg: colors.text, border: colors.borderStrong },
    danger: { bg: colors.redBg, fg: colors.red, border: colors.redBorder },
    ghost: { bg: "transparent", fg: colors.greenSoft, border: "transparent" },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: v.bg, borderColor: v.border, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} size="small" />
      ) : (
        <>
          {Icon ? <Icon size={small ? 15 : 18} color={v.fg} /> : null}
          <Text style={[styles.buttonText, small && { fontSize: 12 }, { color: v.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon: Icon, onPress, color = colors.muted, size = 20, label, style }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityLabel={label} style={({ pressed }) => [styles.iconBtn, pressed && { backgroundColor: colors.panelHigh }, style]}>
      <Icon size={size} color={color} />
    </Pressable>
  );
}

// ---------- form fields ----------
export function Label({ children }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Input({ label, error, style, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ gap: 7 }, style]}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        placeholderTextColor={colors.faint}
        selectionColor={colors.green}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[styles.input, focused && { borderColor: colors.green }, error && { borderColor: colors.redBorder }, props.editable === false && { color: colors.muted }]}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function TypeSwitch({ value, onChange, disabled }) {
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {[
        ["expense", "Expense", colors.red, colors.redBg, colors.redBorder],
        ["income", "Income", colors.greenSoft, colors.greenBg, "#258765"],
      ].map(([key, label, fg, bg, border]) => {
        const on = value === key;
        return (
          <Pressable
            key={key}
            disabled={disabled}
            onPress={() => onChange(key)}
            style={[styles.switchBtn, on && { backgroundColor: bg, borderColor: border }, disabled && { opacity: 0.5 }]}
          >
            <Text style={{ color: on ? fg : colors.textSoft, fontWeight: "700", fontSize: 13 }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Segmented({ options, value, onChange }) {
  return (
    <View style={styles.segment}>
      {options.map((o) => {
        const key = typeof o === "object" ? o.value : o;
        const label = typeof o === "object" ? o.label : o;
        const on = key === value;
        return (
          <Pressable key={key} onPress={() => onChange(key)} style={[styles.segmentBtn, on && styles.segmentOn]}>
            <Text style={{ color: on ? colors.greenSoft : colors.muted, fontWeight: "700", fontSize: 12 }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// A dropdown that opens a list in a bottom sheet.
export function Select({ label, value, options, onChange, placeholder = "Select", renderIcon }) {
  const [open, setOpen] = useState(false);
  const items = options.map((o) => (typeof o === "object" ? o : { value: o, label: o }));
  const current = items.find((i) => i.value === value);
  return (
    <View style={{ gap: 7 }}>
      {label ? <Label>{label}</Label> : null}
      <Pressable onPress={() => setOpen(true)} style={[styles.input, styles.selectBox]}>
        {current && renderIcon ? renderIcon(current.value) : null}
        <Text style={{ flex: 1, color: current ? colors.text : colors.faint, fontSize: 14 }} numberOfLines={1}>
          {current ? current.label : placeholder}
        </Text>
        <ChevronDown size={17} color={colors.muted} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={label || placeholder}>
        {items.map((i) => (
          <Pressable
            key={String(i.value)}
            onPress={() => {
              onChange(i.value);
              setOpen(false);
            }}
            style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.panelHigh }]}
          >
            {renderIcon ? renderIcon(i.value) : null}
            <Text style={{ flex: 1, color: colors.text, fontSize: 15 }}>{i.label}</Text>
            {i.value === value ? <Check size={18} color={colors.green} /> : null}
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}

const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromISO = (s) => (s ? new Date(`${s}T12:00:00`) : new Date());

// Date picker: native calendar on Android/iOS, plain date input on the web preview.
export function DateField({ label, value, onChange, format = (v) => v, allowClear, maximumDate }) {
  const [iosOpen, setIosOpen] = useState(false);
  const open = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: fromISO(value),
        mode: "date",
        maximumDate,
        onChange: (event, date) => event.type === "set" && date && onChange(toISO(date)),
      });
    } else setIosOpen(true);
  };
  if (Platform.OS === "web") {
    return (
      <View style={{ gap: 7 }}>
        {label ? <Label>{label}</Label> : null}
        <TextInput value={value || ""} onChangeText={onChange} placeholder="YYYY-MM-DD" placeholderTextColor={colors.faint} style={styles.input} />
      </View>
    );
  }
  return (
    <View style={{ gap: 7 }}>
      {label ? <Label>{label}</Label> : null}
      <Pressable onPress={open} style={[styles.input, styles.selectBox]}>
        <CalendarIcon size={16} color={colors.green} />
        <Text style={{ flex: 1, color: value ? colors.text : colors.faint, fontSize: 14 }}>{value ? format(value) : "Pick a date"}</Text>
        {allowClear && value ? (
          <Pressable onPress={() => onChange(null)} hitSlop={10}>
            <X size={16} color={colors.muted} />
          </Pressable>
        ) : null}
      </Pressable>
      {Platform.OS === "ios" && iosOpen ? (
        <Sheet open onClose={() => setIosOpen(false)} title={label || "Pick a date"}>
          <DateTimePicker
            value={fromISO(value)}
            mode="date"
            display="inline"
            themeVariant="dark"
            maximumDate={maximumDate}
            onChange={(e, d) => d && onChange(toISO(d))}
          />
          <Button title="Done" onPress={() => setIosOpen(false)} />
        </Sheet>
      ) : null}
    </View>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return (
    <View style={styles.formError}>
      <Text style={{ color: colors.red, fontSize: 13 }}>{message}</Text>
    </View>
  );
}

// ---------- feedback ----------
export function Progress({ pct, color, level, height = 6 }) {
  const width = Math.max(0, Math.min(100, pct || 0));
  const bg = color || (level === "over" ? colors.red : level === "warn" ? colors.amber : colors.green);
  return (
    <View style={[styles.track, { height }]}>
      <View style={{ width: `${width}%`, height: "100%", backgroundColor: bg, borderRadius: 10 }} />
    </View>
  );
}

export function Chip({ text, tone = "ok" }) {
  const t = { ok: [colors.muted, "#1d2731"], warn: [colors.amber, colors.amberBg], over: [colors.red, colors.redBg], good: [colors.greenSoft, colors.greenBg] }[tone];
  return (
    <View style={{ backgroundColor: t[1], paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 }}>
      <Text style={{ color: t[0], fontSize: 10, fontWeight: "700" }}>{text}</Text>
    </View>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <View style={styles.empty}>
      {Icon ? (
        <View style={styles.emptyIcon}>
          <Icon size={24} color={colors.greenSoft} />
        </View>
      ) : null}
      <Text style={[fonts.h3, { textAlign: "center" }]}>{title}</Text>
      {text ? <Text style={[fonts.small, { textAlign: "center", lineHeight: 19 }]}>{text}</Text> : null}
      {action ? <View style={{ marginTop: 8 }}>{action}</View> : null}
    </View>
  );
}

export function Loading({ text = "Loading..." }) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: colors.bg }}>
      <ActivityIndicator color={colors.green} size="large" />
      <Text style={fonts.small}>{text}</Text>
    </View>
  );
}

export function Toast({ message, onDone }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!message) return;
    Animated.timing(anim, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== "web" }).start();
    const t = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: Platform.OS !== "web" }).start(() => onDone());
    }, 2400);
    return () => clearTimeout(t);
  }, [message, anim, onDone]);
  if (!message) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.toast, { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>
      <Text style={{ color: "#b8f3dc", fontWeight: "600", fontSize: 13, textAlign: "center" }}>{message}</Text>
    </Animated.View>
  );
}

// Yes/no question. Works on phones and in the web preview.
export function confirm(title, message, { confirmText = "Delete", destructive = true } = {}) {
  if (Platform.OS === "web") return Promise.resolve(globalThis.confirm?.(`${title}\n\n${message}`) ?? true);
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      { text: confirmText, style: destructive ? "destructive" : "default", onPress: () => resolve(true) },
    ])
  );
}

// Bottom sheet for forms and pickers.
export function Sheet({ open, onClose, title, subtitle, children, footer }) {
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <View style={styles.sheetHead}>
            <View style={{ flex: 1 }}>
              <Text style={fonts.h2}>{title}</Text>
              {subtitle ? <Text style={[fonts.small, { marginTop: 4 }]}>{subtitle}</Text> : null}
            </View>
            <IconButton icon={X} onPress={onClose} label="Close" />
          </View>
          <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 10 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? <View style={{ paddingTop: 12 }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenPad: { padding: 18, gap: 14 },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 4 },
  card: { backgroundColor: colors.panel, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: 16 },
  sectionTitle: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  link: { color: colors.greenSoft, fontWeight: "700", fontSize: 12 },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: radius.sm,
    borderWidth: 1,
    minHeight: 48,
  },
  buttonSmall: { paddingVertical: 8, paddingHorizontal: 12, minHeight: 36 },
  buttonText: { fontWeight: "800", fontSize: 14 },
  iconBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  label: { color: colors.textSoft, fontSize: 12, fontWeight: "600" },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 14 : 11,
    color: colors.text,
    fontSize: 15,
    minHeight: 48,
  },
  selectBox: { flexDirection: "row", alignItems: "center", gap: 10 },
  fieldError: { color: colors.red, fontSize: 12 },
  switchBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: "#202a36",
  },
  segment: { flexDirection: "row", borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.sm, overflow: "hidden" },
  segmentBtn: { paddingVertical: 9, paddingHorizontal: 14, backgroundColor: colors.surface },
  segmentOn: { backgroundColor: colors.greenBg },
  option: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 6, borderRadius: 10 },
  formError: { backgroundColor: colors.redBg, borderColor: colors.redBorder, borderWidth: 1, borderRadius: radius.sm, padding: 12 },
  track: { backgroundColor: "#273442", borderRadius: 10, overflow: "hidden" },
  empty: { alignItems: "center", gap: 8, paddingVertical: 34, paddingHorizontal: 16 },
  emptyIcon: { width: 52, height: 52, borderRadius: 15, backgroundColor: colors.greenBg, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  toast: {
    position: "absolute",
    bottom: 100,
    left: 24,
    right: 24,
    backgroundColor: colors.greenBg,
    borderColor: "#285c4b",
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 13,
  },
  backdrop: { flex: 1, backgroundColor: "#000a" },
  sheet: {
    backgroundColor: "#151e28",
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    padding: 20,
    paddingBottom: Platform.OS === "ios" ? 34 : 22,
    maxHeight: "88%",
  },
  grabber: { alignSelf: "center", width: 42, height: 4, borderRadius: 4, backgroundColor: colors.borderStrong, marginBottom: 12 },
  sheetHead: { flexDirection: "row", alignItems: "flex-start", marginBottom: 14 },
});
