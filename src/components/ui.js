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
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Check from "lucide-react-native/icons/check";
import CircleCheck from "lucide-react-native/icons/circle-check";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import CalendarIcon from "lucide-react-native/icons/calendar";
import X from "lucide-react-native/icons/x";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { colors, radius, fonts, gradients, shadows } from "../theme";

const native = Platform.OS !== "web";

// ---------- haptics ----------
// Small vibrations make taps feel physical. Safe no-ops on web.
export const haptic = {
  tap: () =>
    native &&
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  select: () => native && Haptics.selectionAsync().catch(() => {}),
  success: () =>
    native &&
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    ),
  warn: () =>
    native &&
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => {},
    ),
};

// ---------- press animation ----------
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Pressable that gently shrinks while held (like iOS / CRED buttons).
export function PressableScale({
  children,
  style,
  onPress,
  disabled,
  scaleTo = 0.97,
  hapticOnPress = true,
  ...rest
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v) =>
    Animated.spring(scale, {
      toValue: v,
      useNativeDriver: native,
      speed: 40,
      bounciness: 6,
    }).start();
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={() => to(scaleTo)}
      onPressOut={() => to(1)}
      onPress={(e) => {
        if (hapticOnPress) haptic.tap();
        onPress?.(e);
      }}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

// ---------- layout ----------
export function Screen({
  children,
  refreshing,
  onRefresh,
  scroll = true,
  padded = true,
  edges = ["top"],
  overlay,
}) {
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[
        padded && styles.screenPad,
        { paddingBottom: 120 },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={!!refreshing}
            onRefresh={() => {
              haptic.select();
              onRefresh();
            }}
            tintColor={colors.green}
            colors={[colors.green]}
            progressBackgroundColor={colors.panelHigh}
          />
        ) : undefined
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
        {eyebrow ? (
          <Text style={fonts.eyebrow}>{String(eyebrow).toUpperCase()}</Text>
        ) : null}
        <Text style={[fonts.h1, eyebrow && { marginTop: 6 }]}>{title}</Text>
        {subtitle ? (
          <Text style={[fonts.small, { marginTop: 6 }]}>{subtitle}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

// variant: "default" | "hero" (emerald gradient) | "gold" (AI / premium) | "flat"
export function Card({ children, style, onPress, variant = "default" }) {
  const inner =
    variant === "hero" ? (
      <LinearGradient
        colors={gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, styles.heroCard, style]}
      >
        <View pointerEvents="none" style={styles.heroOrbBig} />
        <View pointerEvents="none" style={styles.heroOrbRing} />
        {children}
      </LinearGradient>
    ) : variant === "gold" ? (
      <LinearGradient
        colors={gradients.ai}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, styles.goldCard, style]}
      >
        {children}
      </LinearGradient>
    ) : (
      <View style={[styles.card, variant === "flat" && styles.flatCard, style]}>
        {children}
      </View>
    );

  if (!onPress) return inner;
  // keep flex layout (e.g. two cards side by side) on the pressable wrapper
  const flex = StyleSheet.flatten(style)?.flex;
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.985}
      style={flex != null ? { flex } : undefined}
    >
      {inner}
    </PressableScale>
  );
}

// Shortcut for the big emerald balance card.
export const GradientCard = (props) => <Card variant="hero" {...props} />;

export function SectionTitle({ title, subtitle, action, onAction }) {
  return (
    <View style={styles.sectionTitle}>
      <View style={{ flex: 1 }}>
        <Text style={fonts.h3}>{title}</Text>
        {subtitle ? (
          <Text style={[fonts.tiny, { marginTop: 3 }]}>{subtitle}</Text>
        ) : null}
      </View>
      {action ? (
        <Pressable
          onPress={() => {
            haptic.select();
            onAction?.();
          }}
          hitSlop={10}
        >
          <Text style={styles.link}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Row({ children, style, gap = 10 }) {
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>
      {children}
    </View>
  );
}

// ---------- buttons ----------
export function Button({
  title,
  onPress,
  icon: Icon,
  variant = "primary",
  loading,
  disabled,
  style,
  small,
}) {
  const v =
    {
      primary: { bg: colors.green, fg: colors.onGreen, border: colors.green },
      secondary: {
        bg: colors.panelHigh,
        fg: colors.text,
        border: colors.borderStrong,
      },
      danger: { bg: colors.redBg, fg: colors.red, border: colors.redBorder },
      ghost: { bg: "transparent", fg: colors.greenSoft, border: "transparent" },
      gold: {
        bg: colors.goldBg,
        fg: colors.goldSoft,
        border: colors.goldBorder,
      },
    }[variant] || {};
  const off = disabled || loading;
  return (
    <PressableScale
      onPress={onPress}
      disabled={off}
      style={[
        styles.button,
        small && styles.buttonSmall,
        {
          backgroundColor: v.bg,
          borderColor: v.border,
          opacity: disabled ? 0.45 : 1,
        },
        variant === "primary" && !off && shadows.glow,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} size="small" />
      ) : (
        <>
          {Icon ? (
            <Icon size={small ? 15 : 18} color={v.fg} strokeWidth={2.2} />
          ) : null}
          <Text
            style={[
              styles.buttonText,
              small && { fontSize: 12 },
              { color: v.fg },
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </PressableScale>
  );
}

export function IconButton({
  icon: Icon,
  onPress,
  color = colors.textSoft,
  size = 20,
  label,
  style,
}) {
  return (
    <PressableScale
      onPress={onPress}
      hitSlop={8}
      accessibilityLabel={label}
      scaleTo={0.9}
      style={[styles.iconBtn, style]}
    >
      <Icon size={size} color={color} />
    </PressableScale>
  );
}

// ---------- form fields ----------
export function Label({ children }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Input({ label, error, style, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ gap: 8 }, style]}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        placeholderTextColor={colors.faint}
        selectionColor={colors.green}
        cursorColor={colors.green}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[
          styles.input,
          focused && styles.inputFocused,
          error && { borderColor: colors.redBorder },
          props.editable === false && { color: colors.muted },
        ]}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function TypeSwitch({ value, onChange, disabled }) {
  return (
    <View style={styles.pillGroup}>
      {[
        ["expense", "Expense", colors.red, colors.redBg],
        ["income", "Income", colors.greenSoft, colors.greenBg],
      ].map(([key, label, fg, bg]) => {
        const on = value === key;
        return (
          <Pressable
            key={key}
            disabled={disabled}
            onPress={() => {
              if (!on) haptic.select();
              onChange(key);
            }}
            style={[
              styles.pill,
              on && { backgroundColor: bg },
              disabled && { opacity: 0.5 },
            ]}
          >
            <Text
              style={{
                color: on ? fg : colors.muted,
                fontWeight: "600",
                fontSize: 13,
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Segmented({ options, value, onChange }) {
  return (
    <View style={[styles.pillGroup, { alignSelf: "flex-start" }]}>
      {options.map((o) => {
        const key = typeof o === "object" ? o.value : o;
        const label = typeof o === "object" ? o.label : o;
        const on = key === value;
        return (
          <Pressable
            key={key}
            onPress={() => {
              if (!on) haptic.select();
              onChange(key);
            }}
            style={[
              styles.pill,
              { flex: 0, paddingHorizontal: 14 },
              on && styles.pillOn,
            ]}
          >
            <Text
              style={{
                color: on ? colors.text : colors.muted,
                fontWeight: "600",
                fontSize: 12,
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// A dropdown that opens a list in a bottom sheet.
export function Select({
  label,
  value,
  options,
  onChange,
  placeholder = "Select",
  renderIcon,
}) {
  const [open, setOpen] = useState(false);
  const items = options.map((o) =>
    typeof o === "object" ? o : { value: o, label: o },
  );
  const current = items.find((i) => i.value === value);
  return (
    <View style={{ gap: 8 }}>
      {label ? <Label>{label}</Label> : null}
      <Pressable
        onPress={() => {
          haptic.tap();
          setOpen(true);
        }}
        style={[styles.input, styles.selectBox]}
      >
        {current && renderIcon ? renderIcon(current.value) : null}
        <Text
          style={{
            flex: 1,
            color: current ? colors.text : colors.faint,
            fontSize: 15,
          }}
          numberOfLines={1}
        >
          {current ? current.label : placeholder}
        </Text>
        <ChevronDown size={17} color={colors.muted} />
      </Pressable>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={label || placeholder}
      >
        {items.map((i) => {
          const on = i.value === value;
          return (
            <Pressable
              key={String(i.value)}
              onPress={() => {
                haptic.select();
                onChange(i.value);
                setOpen(false);
              }}
              style={({ pressed }) => [
                styles.option,
                on && styles.optionOn,
                pressed && { backgroundColor: colors.panelHigh },
              ]}
            >
              {renderIcon ? renderIcon(i.value) : null}
              <Text style={{ flex: 1, color: colors.text, fontSize: 15 }}>
                {i.label}
              </Text>
              {on ? <Check size={18} color={colors.green} /> : null}
            </Pressable>
          );
        })}
      </Sheet>
    </View>
  );
}

const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromISO = (s) => (s ? new Date(`${s}T12:00:00`) : new Date());

// Date picker: native calendar on Android/iOS, plain date input on the web preview.
export function DateField({
  label,
  value,
  onChange,
  format = (v) => v,
  allowClear,
  maximumDate,
}) {
  const [iosOpen, setIosOpen] = useState(false);
  const open = () => {
    haptic.tap();
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: fromISO(value),
        mode: "date",
        maximumDate,
        onChange: (event, date) =>
          event.type === "set" && date && onChange(toISO(date)),
      });
    } else setIosOpen(true);
  };
  if (Platform.OS === "web") {
    return (
      <View style={{ gap: 8 }}>
        {label ? <Label>{label}</Label> : null}
        <TextInput
          value={value || ""}
          onChangeText={onChange}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.faint}
          style={styles.input}
        />
      </View>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      {label ? <Label>{label}</Label> : null}
      <Pressable onPress={open} style={[styles.input, styles.selectBox]}>
        <CalendarIcon size={16} color={colors.green} />
        <Text
          style={{
            flex: 1,
            color: value ? colors.text : colors.faint,
            fontSize: 15,
          }}
        >
          {value ? format(value) : "Pick a date"}
        </Text>
        {allowClear && value ? (
          <Pressable onPress={() => onChange(null)} hitSlop={10}>
            <X size={16} color={colors.muted} />
          </Pressable>
        ) : null}
      </Pressable>
      {Platform.OS === "ios" && iosOpen ? (
        <Sheet
          open
          onClose={() => setIosOpen(false)}
          title={label || "Pick a date"}
        >
          <DateTimePicker
            value={fromISO(value)}
            mode="date"
            display="inline"
            themeVariant="dark"
            accentColor={colors.green}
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
  useEffect(() => {
    if (message) haptic.warn();
  }, [message]);
  if (!message) return null;
  return (
    <View style={styles.formError}>
      <Text style={{ color: colors.red, fontSize: 13, lineHeight: 18 }}>
        {message}
      </Text>
    </View>
  );
}

// ---------- feedback ----------
export function Progress({ pct, color, level, height = 6 }) {
  const width = Math.max(0, Math.min(100, pct || 0));
  const bg =
    color ||
    (level === "over"
      ? colors.red
      : level === "warn"
        ? colors.amber
        : colors.green);
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: width,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [width, anim]);
  return (
    <View style={[styles.track, { height, borderRadius: height }]}>
      <Animated.View
        style={{
          width: anim.interpolate({
            inputRange: [0, 100],
            outputRange: ["0%", "100%"],
          }),
          height: "100%",
          backgroundColor: bg,
          borderRadius: height,
        }}
      />
    </View>
  );
}

export function Chip({ text, tone = "ok" }) {
  const t = {
    ok: [colors.textSoft, colors.panelHigh],
    warn: [colors.amber, colors.amberBg],
    over: [colors.red, colors.redBg],
    good: [colors.greenSoft, colors.greenBg],
    gold: [colors.goldSoft, colors.goldBg],
  }[tone] || [colors.textSoft, colors.panelHigh];
  return (
    <View
      style={{
        backgroundColor: t[1],
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: radius.pill,
      }}
    >
      <Text style={{ color: t[0], fontSize: 11, fontWeight: "600" }}>
        {text}
      </Text>
    </View>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <View style={styles.empty}>
      {Icon ? (
        <View style={styles.emptyIcon}>
          <Icon size={26} color={colors.greenSoft} />
        </View>
      ) : null}
      <Text style={[fonts.h3, { textAlign: "center" }]}>{title}</Text>
      {text ? (
        <Text
          style={[
            fonts.small,
            { textAlign: "center", lineHeight: 19, maxWidth: 280 },
          ]}
        >
          {text}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: 10 }}>{action}</View> : null}
    </View>
  );
}

// Grey placeholder block that softly pulses while data loads.
export function Skeleton({
  width = "100%",
  height = 14,
  radius: r = 8,
  style,
}) {
  const pulse = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          useNativeDriver: native,
        }),
        Animated.timing(pulse, {
          toValue: 0.4,
          duration: 700,
          useNativeDriver: native,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: r,
          backgroundColor: colors.panelHigh,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}

// Full-screen loading: skeleton of the home screen instead of a bare spinner.
export function Loading({ text = "Loading..." }) {
  return (
    <SafeAreaView style={[styles.screen, styles.screenPad]}>
      <Skeleton width={110} height={12} style={{ marginTop: 8 }} />
      <Skeleton width={160} height={22} />
      <Skeleton height={170} radius={radius.xl} style={{ marginTop: 8 }} />
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: 4,
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={52} height={52} radius={16} />
        ))}
      </View>
      <Skeleton height={70} radius={radius.lg} />
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{ flexDirection: "row", gap: 12, alignItems: "center" }}
        >
          <Skeleton width={40} height={40} radius={13} />
          <View style={{ flex: 1, gap: 6 }}>
            <Skeleton width="60%" height={12} />
            <Skeleton width="35%" height={10} />
          </View>
          <Skeleton width={60} height={12} />
        </View>
      ))}
      <Text style={[fonts.tiny, { textAlign: "center", marginTop: 10 }]}>
        {text}
      </Text>
    </SafeAreaView>
  );
}

export function Toast({ message, onDone }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!message) return;
    haptic.success();
    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: native,
      speed: 18,
      bounciness: 8,
    }).start();
    const t = setTimeout(() => {
      Animated.timing(anim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: native,
      }).start(() => onDone());
    }, 2400);
    return () => clearTimeout(t);
  }, [message, anim, onDone]);
  if (!message) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        shadows.card,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [16, 0],
              }),
            },
          ],
        },
      ]}
    >
      <CircleCheck size={18} color={colors.green} />
      <Text
        style={{ color: colors.text, fontWeight: "500", fontSize: 13, flex: 1 }}
      >
        {message}
      </Text>
    </Animated.View>
  );
}

// Yes/no question. Works on phones and in the web preview.
export function confirm(
  title,
  message,
  { confirmText = "Delete", destructive = true } = {},
) {
  if (Platform.OS === "web")
    return Promise.resolve(
      globalThis.confirm?.(`${title}\n\n${message}`) ?? true,
    );
  if (destructive) haptic.warn();
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      {
        text: confirmText,
        style: destructive ? "destructive" : "default",
        onPress: () => resolve(true),
      },
    ]),
  );
}

// Bottom sheet for forms and pickers.
export function Sheet({ open, onClose, title, subtitle, children, footer }) {
  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <View style={styles.sheetHead}>
            <View style={{ flex: 1 }}>
              <Text style={fonts.h2}>{title}</Text>
              {subtitle ? (
                <Text style={[fonts.small, { marginTop: 4 }]}>{subtitle}</Text>
              ) : null}
            </View>
            <IconButton
              icon={X}
              onPress={onClose}
              label="Close"
              style={{ backgroundColor: colors.panelHigh }}
              size={18}
            />
          </View>
          <ScrollView
            contentContainerStyle={{ gap: 14, paddingBottom: 10 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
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
  screenPad: { paddingHorizontal: 20, paddingTop: 14, gap: 16 },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 2,
  },

  card: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.lg,
    padding: 16,
    overflow: "hidden",
  },
  flatCard: { backgroundColor: "transparent", borderWidth: 0, padding: 0 },
  heroCard: {
    borderColor: colors.greenBorder,
    borderRadius: radius.xl,
    padding: 20,
  },
  heroOrbBig: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,255,255,0.04)",
    right: -70,
    top: -90,
  },
  heroOrbRing: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 1,
    borderColor: "rgba(159,216,194,0.18)",
    right: 30,
    bottom: -70,
  },
  goldCard: { borderColor: colors.goldBorder },

  sectionTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  link: { color: colors.green, fontWeight: "600", fontSize: 13 },

  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: radius.md,
    borderWidth: 1,
    minHeight: 52,
  },
  buttonSmall: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: radius.sm,
  },
  buttonText: { fontWeight: "700", fontSize: 15, letterSpacing: 0.2 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },

  label: { ...fonts.label },
  input: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 15 : 12,
    color: colors.text,
    fontSize: 15,
    minHeight: 52,
  },
  inputFocused: {
    borderColor: colors.green,
    backgroundColor: colors.panelHigh,
  },
  selectBox: { flexDirection: "row", alignItems: "center", gap: 10 },
  fieldError: { color: colors.red, fontSize: 12 },

  pillGroup: {
    flexDirection: "row",
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  pill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: radius.sm,
  },
  pillOn: {
    backgroundColor: colors.panelHigh,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },

  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  optionOn: { backgroundColor: colors.greenBg },
  formError: {
    backgroundColor: colors.redBg,
    borderColor: colors.redBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 12,
  },
  track: { backgroundColor: colors.panelHigh, overflow: "hidden" },

  empty: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 40,
    paddingHorizontal: 16,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: colors.greenBg,
    borderWidth: 1,
    borderColor: colors.greenBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },

  toast: {
    position: "absolute",
    bottom: 104,
    left: 20,
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.panelHigh,
    borderColor: colors.greenBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.panel,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderColor: colors.border,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 20,
    paddingBottom: Platform.OS === "ios" ? 36 : 24,
    maxHeight: "88%",
  },
  grabber: {
    alignSelf: "center",
    width: 40,
    height: 5,
    borderRadius: 5,
    backgroundColor: colors.borderStrong,
    marginBottom: 14,
  },
  sheetHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
});
