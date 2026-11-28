// 3 premium welcome slides shown the first time the app opens.
// Visuals are built from the app's own look (cards, scan frame, AI bubble) instead of cartoons.
import { useRef, useState } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import Sparkles from "lucide-react-native/icons/sparkles";
import Utensils from "lucide-react-native/icons/utensils";
import CalendarIcon from "lucide-react-native/icons/calendar";
import Store from "lucide-react-native/icons/store";
import { Button, haptic } from "../components/ui";
import Logo from "../components/Logo";
import { AuthGlow, CardStack } from "./LoginScreen";
import { colors, gradients, radius, shadows } from "../theme";

// ---- slide 2 visual: a bill being read, with the fields AI pulled out ----
function ScanVisual() {
  const corner = {
    position: "absolute",
    width: 22,
    height: 22,
    borderColor: colors.greenSoft,
  };
  return (
    <View
      style={{
        width: 260,
        height: 220,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View style={styles.bill}>
        <View
          style={[
            styles.bLine,
            {
              width: "55%",
              alignSelf: "center",
              height: 7,
              backgroundColor: "rgba(255,255,255,0.2)",
            },
          ]}
        />
        <View
          style={[
            styles.bLine,
            { width: "35%", alignSelf: "center", marginBottom: 10 },
          ]}
        />
        {[68, 50, 60].map((w, i) => (
          <View
            key={i}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 7,
            }}
          >
            <View style={[styles.bLine, { width: `${w}%` }]} />
            <View style={[styles.bLine, { width: "16%" }]} />
          </View>
        ))}
        <View style={styles.bDash} />
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View
            style={[
              styles.bLine,
              { width: "26%", backgroundColor: "rgba(255,255,255,0.2)" },
            ]}
          />
          <Text
            style={{ color: colors.goldSoft, fontWeight: "600", fontSize: 13 }}
          >
            ₹1,693
          </Text>
        </View>
        <View
          style={[
            corner,
            {
              top: -6,
              left: -6,
              borderTopWidth: 3,
              borderLeftWidth: 3,
              borderTopLeftRadius: 8,
            },
          ]}
        />
        <View
          style={[
            corner,
            {
              top: -6,
              right: -6,
              borderTopWidth: 3,
              borderRightWidth: 3,
              borderTopRightRadius: 8,
            },
          ]}
        />
        <View
          style={[
            corner,
            {
              bottom: -6,
              left: -6,
              borderBottomWidth: 3,
              borderLeftWidth: 3,
              borderBottomLeftRadius: 8,
            },
          ]}
        />
        <View
          style={[
            corner,
            {
              bottom: -6,
              right: -6,
              borderBottomWidth: 3,
              borderRightWidth: 3,
              borderBottomRightRadius: 8,
            },
          ]}
        />
      </View>
      {/* fields "pulled out" by AI */}
      <View style={[styles.tag, { top: 6, right: -4 }]}>
        <Store size={12} color={colors.gold} />
        <Text style={styles.tagText}>Saravana Bhavan</Text>
      </View>
      <View style={[styles.tag, { top: 96, left: -14 }]}>
        <Utensils size={12} color={colors.gold} />
        <Text style={styles.tagText}>Food</Text>
      </View>
      <View style={[styles.tag, { bottom: 4, right: 6 }]}>
        <CalendarIcon size={12} color={colors.gold} />
        <Text style={styles.tagText}>Today</Text>
      </View>
    </View>
  );
}

// ---- slide 3 visual: AI bubble + mini weekly bars ----
function AIVisual() {
  const bars = [38, 62, 45, 80, 52, 30, 58];
  return (
    <View style={{ width: 280, gap: 14 }}>
      <View style={styles.chartCard}>
        <Text style={{ color: colors.muted, fontSize: 11 }}>This week</Text>
        <Text
          style={{
            color: colors.text,
            fontSize: 24,
            fontWeight: "300",
            letterSpacing: -0.6,
          }}
        >
          ₹4,280
        </Text>
        <View style={styles.bars}>
          {bars.map((h, i) => (
            <View key={i} style={{ alignItems: "center", gap: 5, flex: 1 }}>
              <View
                style={{
                  height: h,
                  width: 14,
                  borderRadius: 5,
                  backgroundColor: i === 3 ? colors.gold : colors.green,
                  opacity: i === 3 ? 1 : 0.75,
                }}
              />
              <Text style={{ color: colors.faint, fontSize: 9 }}>
                {"MTWTFSS"[i]}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
        <LinearGradient colors={gradients.gold} style={styles.aiAvatar}>
          <Sparkles size={14} color="#2a1f08" strokeWidth={2.4} />
        </LinearGradient>
        <View style={styles.aiBubble}>
          <Text style={{ color: colors.text, fontSize: 13, lineHeight: 19 }}>
            Thursday was your big day —{" "}
            <Text style={{ color: colors.goldSoft, fontWeight: "600" }}>
              ₹1,840 on food
            </Text>
            . Cooking twice a week saves ~₹900.
          </Text>
        </View>
      </View>
    </View>
  );
}

const SLIDES = [
  {
    Visual: CardStack,
    eyebrow: "TRACK",
    title: "All your money,\none beautiful app",
    text: "Income, expenses, budgets and savings goals — always in sync.",
  },
  {
    Visual: ScanVisual,
    eyebrow: "SCAN",
    title: "Snap a bill,\nwe do the rest",
    text: "PaisaFlow AI reads the total, date, shop and items in seconds.",
  },
  {
    Visual: AIVisual,
    eyebrow: "UNDERSTAND",
    title: "Insights that\nhelp you save",
    text: "Ask in English or Tamil. Get tips made from your own spending.",
  },
];

export default function OnboardingScreen({ onDone }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const scroller = useRef(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const last = index === SLIDES.length - 1;

  const goTo = (i) => {
    scroller.current?.scrollTo({ x: width * i, animated: true });
    setIndex(i);
  };

  const next = () => {
    if (last) {
      haptic.success();
      return onDone();
    }
    goTo(index + 1);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <AuthGlow />
      <View style={styles.top}>
        <Logo size={30} textSize={19} />
        {!last ? (
          <Pressable onPress={onDone} hitSlop={12} style={styles.skip}>
            <Text
              style={{
                color: colors.textSoft,
                fontWeight: "500",
                fontSize: 13,
              }}
            >
              Skip
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Animated.ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false },
        )}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / width);
          if (i !== index) haptic.select();
          setIndex(i);
        }}
        style={{ flex: 1 }}
      >
        {SLIDES.map(({ Visual, eyebrow, title, text }, i) => {
          const range = [(i - 1) * width, i * width, (i + 1) * width];
          const opacity = scrollX.interpolate({
            inputRange: range,
            outputRange: [0, 1, 0],
            extrapolate: "clamp",
          });
          const translateY = scrollX.interpolate({
            inputRange: range,
            outputRange: [30, 0, 30],
            extrapolate: "clamp",
          });
          const scale = scrollX.interpolate({
            inputRange: range,
            outputRange: [0.9, 1, 0.9],
            extrapolate: "clamp",
          });
          return (
            <View key={title} style={[styles.slide, { width }]}>
              <Animated.View
                style={[styles.visual, { opacity, transform: [{ scale }] }]}
              >
                <Visual />
              </Animated.View>
              <Animated.View
                style={{
                  opacity,
                  transform: [{ translateY }],
                  alignItems: "center",
                }}
              >
                <Text style={styles.eyebrow}>{eyebrow}</Text>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.text}>{text}</Text>
              </Animated.View>
            </View>
          );
        })}
      </Animated.ScrollView>

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => {
            const w = scrollX.interpolate({
              inputRange: [(i - 1) * width, i * width, (i + 1) * width],
              outputRange: [8, 26, 8],
              extrapolate: "clamp",
            });
            const bg = scrollX.interpolate({
              inputRange: [(i - 1) * width, i * width, (i + 1) * width],
              outputRange: [
                colors.borderStrong,
                colors.green,
                colors.borderStrong,
              ],
              extrapolate: "clamp",
            });
            return (
              <Pressable key={s.title} onPress={() => goTo(i)} hitSlop={8}>
                <Animated.View
                  style={[styles.dot, { width: w, backgroundColor: bg }]}
                />
              </Pressable>
            );
          })}
        </View>
        <Button
          title={last ? "Get started" : "Next"}
          icon={last ? undefined : ArrowRight}
          onPress={next}
        />
        <Text style={styles.footnote}>
          Free to use · Your data stays private
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  skip: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },

  slide: {
    paddingHorizontal: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  visual: {
    height: 260,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 34,
  },
  eyebrow: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 2.4,
    marginBottom: 10,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "600",
    letterSpacing: -0.8,
    textAlign: "center",
    lineHeight: 37,
  },
  text: {
    color: colors.muted,
    fontSize: 15,
    textAlign: "center",
    lineHeight: 23,
    marginTop: 14,
    maxWidth: 320,
  },

  bottom: { paddingHorizontal: 24, paddingBottom: 20, gap: 20 },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  dot: { height: 8, borderRadius: 4 },
  footnote: {
    color: colors.faint,
    fontSize: 11,
    textAlign: "center",
    marginTop: -6,
  },

  bill: {
    width: 170,
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    ...shadows.card,
  },
  bLine: {
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.1)",
    marginBottom: 6,
  },
  bDash: {
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.18)",
    marginVertical: 8,
  },
  tag: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.goldBg,
    borderColor: colors.goldBorder,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  tagText: { color: colors.goldSoft, fontSize: 11, fontWeight: "500" },

  chartCard: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 16,
  },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 100,
    marginTop: 12,
  },
  aiAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  aiBubble: {
    flex: 1,
    backgroundColor: colors.panel,
    borderColor: colors.goldBorder,
    borderWidth: 1,
    borderRadius: 18,
    borderTopLeftRadius: 6,
    padding: 12,
  },
});
