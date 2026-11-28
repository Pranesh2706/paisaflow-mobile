// Animated splash shown while PaisaFlow starts up.
import { useEffect, useRef } from "react";
import { Animated, Easing, Platform, StyleSheet, Text, View } from "react-native";
import { LogoMark, Wordmark } from "../components/Logo";
import { colors } from "../theme";

const native = Platform.OS !== "web";

export default function SplashScreen() {
  const pop = useRef(new Animated.Value(0)).current;
  const text = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, friction: 6, tension: 90, useNativeDriver: native }),
      Animated.timing(text, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
    ]).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        Animated.timing(pulse, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      ])
    ).start();
  }, [pop, text, pulse]);

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.ring, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.06, 0.16] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) }] }]} />
      <Animated.View style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }, { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ["-12deg", "0deg"] }) }], opacity: pop }}>
        <LogoMark size={104} />
      </Animated.View>
      <Animated.View style={{ alignItems: "center", marginTop: 22, opacity: text, transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
        <Wordmark size={34} />
        <Text style={styles.tag}>Track every rupee. Grow every month.</Text>
      </Animated.View>
      <Text style={styles.footer}>Made in India 🇮🇳</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: 230, height: 230, borderRadius: 115, backgroundColor: colors.green },
  tag: { color: colors.muted, fontSize: 14, marginTop: 10 },
  footer: { position: "absolute", bottom: 46, color: colors.faint, fontSize: 12 },
});
