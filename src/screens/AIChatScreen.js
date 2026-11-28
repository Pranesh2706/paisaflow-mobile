// Chat with PaisaFlow AI about your own money.
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import SendHorizontal from "lucide-react-native/icons/send-horizontal";
import Sparkles from "lucide-react-native/icons/sparkles";
import Trash from "lucide-react-native/icons/trash";
import { ai } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { ChatArt } from "../components/Illustrations";
import { IconButton } from "../components/ui";
import { colors, fonts } from "../theme";

const SUGGESTIONS = [
  "How much did I spend this month?",
  "Where am I spending the most?",
  "Am I over any budget?",
  "Indha maasam food-ku evlo selavu?",
  "How can I save ₹2,000 more a month?",
  "Which bills are due soon?",
];

// Shows **bold** text and keeps line breaks from the AI's answer.
function RichText({ text, style }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text style={style}>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <Text key={i} style={{ fontWeight: "800" }}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          p.replace(/^\s*[*-]\s+/gm, "• ")
        )
      )}
    </Text>
  );
}

export default function AIChatScreen({ navigation }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState(null);
  const list = useRef(null);

  useEffect(() => {
    ai.status()
      .then((s) => setEnabled(s.enabled))
      .catch(() => setEnabled(false));
  }, []);

  useEffect(() => {
    navigation.setOptions({
      headerRight: messages.length ? () => <IconButton icon={Trash} label="Clear chat" onPress={() => setMessages([])} /> : undefined,
    });
  }, [messages.length, navigation]);

  const send = async (q) => {
    const question = (q ?? text).trim();
    if (!question || busy) return;
    const next = [...messages, { role: "user", text: question }];
    setMessages(next);
    setText("");
    setBusy(true);
    try {
      const { reply } = await ai.chat(next.filter((m) => !m.error));
      setMessages((m) => [...m, { role: "assistant", text: reply }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", text: e.message, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    setTimeout(() => list.current?.scrollToEnd?.({ animated: true }), 80);
  }, [messages.length, busy]);

  const first = (user?.name || "").split(" ")[0] || "there";

  const Empty = (
    <View style={{ alignItems: "center", paddingTop: 20, gap: 10 }}>
      <ChatArt />
      <Text style={[fonts.h2, { textAlign: "center" }]}>Hi {first}, ask me about your money</Text>
      <Text style={[fonts.small, { textAlign: "center", lineHeight: 19, paddingHorizontal: 10 }]}>
        I can see your transactions, budgets, goals and bills. You can ask in English or Tamil.
      </Text>
      {enabled === false ? (
        <View style={styles.notice}>
          <Text style={{ color: colors.amber, fontSize: 13, lineHeight: 19 }}>
            AI isn't switched on yet. Add GEMINI_API_KEY to backend/.env and restart the backend.
          </Text>
        </View>
      ) : (
        <View style={styles.chips}>
          {SUGGESTIONS.map((s) => (
            <Pressable key={s} onPress={() => send(s)} style={({ pressed }) => [styles.chip, pressed && { backgroundColor: colors.purpleBg }]}>
              <Text style={{ color: colors.textSoft, fontSize: 13 }}>{s}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
          ListEmptyComponent={Empty}
          renderItem={({ item }) =>
            item.role === "user" ? (
              <View style={[styles.bubble, styles.mine]}>
                <Text style={{ color: colors.onGreen, fontSize: 15, lineHeight: 21 }}>{item.text}</Text>
              </View>
            ) : (
              <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-start", maxWidth: "92%" }}>
                <View style={styles.aiIcon}>
                  <Sparkles size={14} color={colors.purple} />
                </View>
                <View style={[styles.bubble, styles.theirs, item.error && { borderColor: colors.redBorder }]}>
                  <RichText text={item.text} style={{ color: item.error ? colors.red : colors.text, fontSize: 15, lineHeight: 22 }} />
                </View>
              </View>
            )
          }
          ListFooterComponent={
            busy ? (
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center", marginTop: 4 }}>
                <View style={styles.aiIcon}>
                  <Sparkles size={14} color={colors.purple} />
                </View>
                <ActivityIndicator color={colors.purple} size="small" />
                <Text style={fonts.small}>Thinking...</Text>
              </View>
            ) : null
          }
        />
        <View style={styles.inputBar}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Ask about your spending..."
            placeholderTextColor={colors.faint}
            style={styles.input}
            multiline
            maxLength={500}
            editable={enabled !== false}
            onSubmitEditing={() => send()}
            blurOnSubmit
            returnKeyType="send"
          />
          <Pressable
            onPress={() => send()}
            disabled={!text.trim() || busy}
            style={[styles.send, (!text.trim() || busy) && { opacity: 0.4 }]}
            accessibilityLabel="Send"
          >
            <SendHorizontal size={20} color={colors.onGreen} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center", marginTop: 10 },
  chip: { borderWidth: 1, borderColor: "#3d3a6b", borderRadius: 20, paddingHorizontal: 13, paddingVertical: 9, backgroundColor: colors.panel },
  notice: { backgroundColor: colors.amberBg, borderRadius: 12, padding: 14, marginTop: 10 },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, maxWidth: "85%" },
  mine: { alignSelf: "flex-end", backgroundColor: colors.green, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.border, borderTopLeftRadius: 6, flexShrink: 1 },
  aiIcon: { width: 28, height: 28, borderRadius: 9, backgroundColor: colors.purpleBg, alignItems: "center", justifyContent: "center", marginTop: 2 },
  inputBar: { flexDirection: "row", alignItems: "flex-end", gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  input: { flex: 1, color: colors.text, fontSize: 15, backgroundColor: colors.panel, borderRadius: 22, borderWidth: 1, borderColor: colors.borderStrong, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, maxHeight: 120 },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.green, alignItems: "center", justifyContent: "center" },
});
