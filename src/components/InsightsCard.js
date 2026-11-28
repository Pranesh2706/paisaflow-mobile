// "PaisaFlow AI" insights on the Home screen.
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Sparkles from "lucide-react-native/icons/sparkles";
import RefreshCw from "lucide-react-native/icons/refresh-cw";
import MessageCircle from "lucide-react-native/icons/message-circle";
import { ai } from "../lib/api";
import { colors, fonts } from "../theme";

const TONE = {
  good: { bg: "#123c31", fg: "#36d9a1" },
  warn: { bg: colors.amberBg, fg: colors.amber },
  alert: { bg: colors.redBg, fg: colors.red },
  tip: { bg: colors.purpleBg, fg: colors.purple },
};

export default function InsightsCard({ refreshKey, onAsk }) {
  const [state, setState] = useState({ loading: true, insights: [], error: "", disabled: false });

  const load = useCallback(async (fresh) => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const status = await ai.status();
      if (!status.enabled) return setState({ loading: false, insights: [], error: "", disabled: true });
      const { insights } = await ai.insights(fresh);
      setState({ loading: false, insights, error: "", disabled: false });
    } catch (e) {
      // Older backend without AI routes: hide the card quietly.
      if (e.status === 404) return setState({ loading: false, insights: [], error: "", disabled: true });
      setState({ loading: false, insights: [], error: e.message, disabled: false });
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load, refreshKey]);

  if (state.disabled) return null;

  return (
    <View style={{ backgroundColor: colors.panel, borderColor: "#2b3f55", borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: colors.purpleBg, alignItems: "center", justifyContent: "center" }}>
          <Sparkles size={17} color={colors.purple} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={fonts.h3}>PaisaFlow AI</Text>
          <Text style={fonts.tiny}>Insights from your spending</Text>
        </View>
        <Pressable onPress={() => load(true)} hitSlop={10} disabled={state.loading} accessibilityLabel="Refresh insights">
          {state.loading ? <ActivityIndicator size="small" color={colors.purple} /> : <RefreshCw size={17} color={colors.muted} />}
        </Pressable>
      </View>

      {state.loading && !state.insights.length ? (
        <Text style={fonts.small}>Looking at your spending...</Text>
      ) : state.error ? (
        <Text style={{ color: colors.red, fontSize: 13 }}>{state.error}</Text>
      ) : (
        state.insights.map((i, n) => {
          const t = TONE[i.tone] || TONE.tip;
          return (
            <View key={n} style={{ flexDirection: "row", gap: 12, backgroundColor: colors.surface, borderRadius: 12, padding: 12 }}>
              <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 17 }}>{i.emoji}</Text>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ color: t.fg, fontWeight: "700", fontSize: 13 }}>{i.title}</Text>
                <Text style={{ color: colors.textSoft, fontSize: 13, lineHeight: 18 }}>{i.text}</Text>
              </View>
            </View>
          );
        })
      )}

      <Pressable
        onPress={onAsk}
        style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: "#3d3a6b", backgroundColor: pressed ? colors.purpleBg : "transparent" })}
      >
        <MessageCircle size={16} color={colors.purple} />
        <Text style={{ color: colors.purple, fontWeight: "700", fontSize: 13 }}>Ask PaisaFlow AI</Text>
      </Pressable>
    </View>
  );
}
