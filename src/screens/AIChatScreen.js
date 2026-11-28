// Chat with PaisaFlow AI about your own money (premium: gold AI identity,
// suggestion cards, animated bubbles, typing dots, pill composer).
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import Sparkles from "lucide-react-native/icons/sparkles";
import Trash from "lucide-react-native/icons/trash";
import Wallet from "lucide-react-native/icons/wallet";
import ChartNoAxesCombined from "lucide-react-native/icons/chart-no-axes-combined";
import Target from "lucide-react-native/icons/target";
import Languages from "lucide-react-native/icons/languages";
import PiggyBank from "lucide-react-native/icons/piggy-bank";
import CalendarClock from "lucide-react-native/icons/calendar-clock";
import CloudOff from "lucide-react-native/icons/cloud-off";
import { ai } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { IconButton, PressableScale, haptic, confirm } from "../components/ui";
import { colors, fonts, gradients, radius } from "../theme";

const native = Platform.OS !== "web";

const SUGGESTIONS = [
  { Icon: Wallet, text: "How much did I spend this month?" },
  { Icon: ChartNoAxesCombined, text: "Where am I spending the most?" },
  { Icon: Target, text: "Am I over any budget?" },
  { Icon: Languages, text: "Indha maasam food-ku evlo selavu?" },
  { Icon: PiggyBank, text: "How can I save ₹2,000 more a month?" },
  { Icon: CalendarClock, text: "Which bills are due soon?" },
];

// Shows **bold** text and keeps line breaks from the AI's answer.
function RichText({ text, style }) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text style={style}>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <Text key={i} style={{ fontWeight: "700", color: colors.goldSoft }}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          p.replace(/^\s*[*-]\s+/gm, "•  ")
        ),
      )}
    </Text>
  );
}

// Gold circle with a sparkle — PaisaFlow AI's face.
function AIAvatar({ size = 28 }) {
  return (
    <LinearGradient
      colors={gradients.gold}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Sparkles size={size * 0.5} color="#2a1f08" strokeWidth={2.4} />
    </LinearGradient>
  );
}

// Big softly pulsing orb for the empty state.
function Orb() {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: native,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1400,
          useNativeDriver: native,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View
      style={{
        width: 120,
        height: 120,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        style={[
          styles.orbHalo,
          {
            opacity: pulse.interpolate({
              inputRange: [0, 1],
              outputRange: [0.25, 0.6],
            }),
            transform: [
              {
                scale: pulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.9, 1.08],
                }),
              },
            ],
          },
        ]}
      />
      <View style={styles.orbRing} />
      <AIAvatar size={64} />
    </View>
  );
}

// New bubbles slide up and fade in.
function Appear({ children, from = 10 }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, {
      toValue: 1,
      useNativeDriver: native,
      speed: 16,
      bounciness: 5,
    }).start();
  }, [v]);
  return (
    <Animated.View
      style={{
        opacity: v,
        transform: [
          {
            translateY: v.interpolate({
              inputRange: [0, 1],
              outputRange: [from, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

// Three dots bouncing one after another.
function TypingDots() {
  const dots = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];
  useEffect(() => {
    const anims = dots.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(d, {
            toValue: 1,
            duration: 300,
            useNativeDriver: native,
          }),
          Animated.timing(d, {
            toValue: 0,
            duration: 300,
            useNativeDriver: native,
          }),
          Animated.delay((2 - i) * 150 + 200),
        ]),
      ),
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View style={{ flexDirection: "row", gap: 5, paddingVertical: 4 }}>
      {dots.map((d, i) => (
        <Animated.View
          key={i}
          style={[
            styles.typingDot,
            {
              opacity: d.interpolate({
                inputRange: [0, 1],
                outputRange: [0.35, 1],
              }),
              transform: [
                {
                  translateY: d.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -4],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

export default function AIChatScreen({ navigation }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState(null);
  const [focused, setFocused] = useState(false);
  const list = useRef(null);

  useEffect(() => {
    ai.status()
      .then((s) => setEnabled(s.enabled))
      .catch(() => setEnabled(false));
  }, []);

  useEffect(() => {
    navigation.setOptions({
      headerRight: messages.length
        ? () => (
            <IconButton
              icon={Trash}
              label="Clear chat"
              color={colors.muted}
              onPress={async () => {
                if (
                  await confirm(
                    "Clear this chat?",
                    "Your messages here will be removed.",
                    { confirmText: "Clear" },
                  )
                )
                  setMessages([]);
              }}
            />
          )
        : undefined,
    });
  }, [messages.length, navigation]);

  const send = async (q) => {
    const question = (q ?? text).trim();
    if (!question || busy) return;
    haptic.tap();
    const next = [...messages, { role: "user", text: question }];
    setMessages(next);
    setText("");
    setBusy(true);
    try {
      const { reply } = await ai.chat(next.filter((m) => !m.error));
      haptic.select();
      setMessages((m) => [...m, { role: "assistant", text: reply }]);
    } catch (e) {
      haptic.warn();
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: e.message || "Something went wrong. Try again.",
          error: true,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    setTimeout(() => list.current?.scrollToEnd?.({ animated: true }), 80);
  }, [messages.length, busy]);

  const first = (user?.name || "").split(" ")[0] || "there";
  const canSend = !!text.trim() && !busy && enabled !== false;

  const Empty = (
    <View style={{ alignItems: "center", paddingTop: 16, gap: 8 }}>
      <Orb />
      <Text style={styles.eyebrow}>PAISAFLOW AI</Text>
      <Text style={[fonts.h2, { textAlign: "center" }]}>
        Hi {first}, ask me about your money
      </Text>
      <Text
        style={[
          fonts.small,
          { textAlign: "center", lineHeight: 19, paddingHorizontal: 16 },
        ]}
      >
        I can see your transactions, budgets, goals and bills. Ask in English or
        Tamil.
      </Text>

      {enabled === false ? (
        <View style={styles.notice}>
          <CloudOff size={18} color={colors.amber} />
          <Text
            style={{
              color: colors.amber,
              fontSize: 13,
              lineHeight: 19,
              flex: 1,
            }}
          >
            PaisaFlow AI is offline right now. Please try again in a little
            while.
          </Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {SUGGESTIONS.map(({ Icon, text: s }) => (
            <PressableScale
              key={s}
              onPress={() => send(s)}
              scaleTo={0.96}
              style={styles.suggest}
            >
              <View style={styles.suggestIcon}>
                <Icon size={16} color={colors.gold} />
              </View>
              <Text style={styles.suggestText}>{s}</Text>
            </PressableScale>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.bg }}
      edges={["bottom"]}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={{ padding: 16, gap: 14, flexGrow: 1 }}
          ListEmptyComponent={Empty}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) =>
            item.role === "user" ? (
              <Appear>
                <View style={[styles.bubble, styles.mine]}>
                  <Text
                    style={{
                      color: colors.onGreen,
                      fontSize: 15,
                      lineHeight: 21,
                      fontWeight: "500",
                    }}
                  >
                    {item.text}
                  </Text>
                </View>
              </Appear>
            ) : (
              <Appear>
                <View style={styles.aiRow}>
                  <AIAvatar />
                  <View
                    style={[
                      styles.bubble,
                      styles.theirs,
                      item.error && styles.errorBubble,
                    ]}
                  >
                    <RichText
                      text={item.text}
                      style={{
                        color: item.error ? colors.red : colors.text,
                        fontSize: 15,
                        lineHeight: 22,
                      }}
                    />
                  </View>
                </View>
              </Appear>
            )
          }
          ListFooterComponent={
            busy ? (
              <Appear>
                <View style={styles.aiRow}>
                  <AIAvatar />
                  <View
                    style={[
                      styles.bubble,
                      styles.theirs,
                      { paddingVertical: 12 },
                    ]}
                  >
                    <TypingDots />
                  </View>
                </View>
              </Appear>
            ) : null
          }
        />

        <View style={styles.inputBar}>
          <View style={[styles.composer, focused && styles.composerFocused]}>
            <TextInput
              value={text}
              onChangeText={setText}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder={
                enabled === false
                  ? "AI is offline"
                  : "Ask about your spending..."
              }
              placeholderTextColor={colors.faint}
              selectionColor={colors.gold}
              style={styles.input}
              multiline
              maxLength={500}
              editable={enabled !== false}
              onSubmitEditing={() => send()}
              blurOnSubmit
              returnKeyType="send"
            />
            <PressableScale
              onPress={() => send()}
              disabled={!canSend}
              hapticOnPress={false}
              scaleTo={0.88}
              style={[styles.send, !canSend && styles.sendOff]}
              accessibilityLabel="Send"
            >
              <ArrowUp
                size={20}
                color={canSend ? "#2a1f08" : colors.faint}
                strokeWidth={2.6}
              />
            </PressableScale>
          </View>
          <Text style={styles.disclaimer}>
            AI can make mistakes. Check important numbers.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 2,
    marginTop: 4,
  },
  orbHalo: {
    position: "absolute",
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: "rgba(217,181,108,0.18)",
  },
  orbRing: {
    position: "absolute",
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 1,
    borderColor: colors.goldBorder,
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14,
    width: "100%",
  },
  suggest: {
    width: "48.4%",
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 13,
    gap: 10,
    minHeight: 104,
  },
  suggestIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.goldBg,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestText: { color: colors.textSoft, fontSize: 13, lineHeight: 18 },

  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.amberBg,
    borderColor: "#4a3a18",
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 14,
    marginTop: 14,
  },

  aiRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    maxWidth: "92%",
  },
  bubble: {
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 11,
    maxWidth: "85%",
  },
  mine: {
    alignSelf: "flex-end",
    backgroundColor: colors.green,
    borderBottomRightRadius: 6,
  },
  theirs: {
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopLeftRadius: 6,
    flexShrink: 1,
  },
  errorBubble: { borderColor: colors.redBorder, backgroundColor: colors.redBg },
  typingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.gold,
  },

  inputBar: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    backgroundColor: colors.panel,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.border,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
  },
  composerFocused: {
    borderColor: colors.goldBorder,
    backgroundColor: colors.panelHigh,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    paddingTop: 9,
    paddingBottom: 9,
    maxHeight: 120,
  },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  sendOff: { backgroundColor: colors.panelHigh },
  disclaimer: {
    color: colors.faint,
    fontSize: 10,
    textAlign: "center",
    marginTop: 6,
  },
});
