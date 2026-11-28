// 3 welcome slides shown the first time the app opens.
import { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import { Button } from "../components/ui";
import Logo from "../components/Logo";
import { WalletArt, ScanArt, GrowthArt } from "../components/Illustrations";
import { colors, fonts } from "../theme";

const SLIDES = [
  { Art: WalletArt, title: "All your money,\none simple app", text: "Track income, expenses, budgets and savings goals. Your data syncs with the PaisaFlow website." },
  { Art: ScanArt, title: "Snap a bill,\nwe do the rest", text: "Take a photo of any bill. PaisaFlow AI reads the total, date, shop and items for you." },
  { Art: GrowthArt, title: "Smart insights\nfrom PaisaFlow AI", text: "Ask “How much did I spend on food?” and get tips that help you save more every month." },
];

export default function OnboardingScreen({ onDone }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const scroller = useRef(null);
  const last = index === SLIDES.length - 1;

  const next = () => {
    if (last) return onDone();
    scroller.current?.scrollTo({ x: width * (index + 1), animated: true });
    setIndex(index + 1);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.top}>
        <Logo size={32} textSize={20} />
        {!last ? (
          <Pressable onPress={onDone} hitSlop={12}>
            <Text style={{ color: colors.muted, fontWeight: "700" }}>Skip</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={{ flex: 1 }}
      >
        {SLIDES.map(({ Art, title, text }) => (
          <View key={title} style={[styles.slide, { width }]}>
            <View style={styles.artBox}>
              <Art width={Math.min(300, width - 60)} height={Math.min(240, (width - 60) * 0.8)} />
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.text}>{text}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <View key={s.title} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
        <Button title={last ? "Get started" : "Next"} icon={last ? undefined : ArrowRight} onPress={next} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24, paddingTop: 12 },
  slide: { paddingHorizontal: 30, justifyContent: "center", alignItems: "center" },
  artBox: { marginBottom: 30 },
  title: { ...fonts.h1, fontSize: 28, textAlign: "center", lineHeight: 35 },
  text: { ...fonts.small, fontSize: 15, textAlign: "center", lineHeight: 23, marginTop: 14, maxWidth: 330 },
  bottom: { paddingHorizontal: 24, paddingBottom: 24, gap: 22 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.borderStrong },
  dotOn: { width: 24, backgroundColor: colors.green },
});
