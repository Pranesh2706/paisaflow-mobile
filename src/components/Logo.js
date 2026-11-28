// PaisaFlow logo: a rupee whose tail flows up into an arrow ("money flowing up").
import { Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Stop, Rect, G, Path } from "react-native-svg";
import { colors } from "../theme";

export function LogoMark({ size = 44 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="pfTile" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#34d399" />
          <Stop offset="0.55" stopColor="#10b981" />
          <Stop offset="1" stopColor="#047857" />
        </LinearGradient>
        <LinearGradient id="pfShine" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
          <Stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" rx="24" fill="url(#pfTile)" />
      <Rect width="100" height="100" rx="24" fill="url(#pfShine)" />
      <G transform="translate(-2.5 3)" fill="none" stroke="#ffffff" strokeWidth={7.5} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M27 25 H64" />
        <Path d="M27 38.5 H64" />
        <Path d="M39 25 C56 25 57 51 38 51 H31 C38 58 44 66 50 70 C58 75 66 66 76 54" />
        <Path d="M65.5 53.5 L77 52 L78.5 63.5" />
      </G>
    </Svg>
  );
}

export function Wordmark({ size = 26 }) {
  return (
    <Text style={{ fontSize: size, fontWeight: "800", color: colors.text, letterSpacing: -size * 0.04 }}>
      Paisa<Text style={{ color: colors.green }}>Flow</Text>
    </Text>
  );
}

export default function Logo({ size = 42, textSize = 26 }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
      <LogoMark size={size} />
      <Wordmark size={textSize} />
    </View>
  );
}
