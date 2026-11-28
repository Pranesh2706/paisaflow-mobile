// PaisaFlow splash — cinematic version.
// Timeline (~2.2s):
//   0.00s  gold + emerald sparks start rising, a growth line draws up the screen
//   0.55s  logo slams in (haptic), double shockwave ring bursts out
//   0.95s  growth line fades, "PaisaFlow" letters drop in one by one
//   1.35s  light sweep glides across the logo
//   1.55s  tagline + loading bar
import { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, {
  Defs,
  LinearGradient as SvgGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import { LogoMark } from "../components/Logo";
import { haptic } from "../components/ui";
import { colors } from "../theme";

const native = Platform.OS !== "web";
const AnimatedPath = Animated.createAnimatedComponent(Path);
const LOGO = 100;

function CenterGlow() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="splashGlow" cx="50%" cy="44%" r="60%">
            <Stop offset="0" stopColor={colors.green} stopOpacity="0.24" />
            <Stop offset="0.4" stopColor="#0f3d32" stopOpacity="0.10" />
            <Stop offset="1" stopColor={colors.bg} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#splashGlow)" />
      </Svg>
    </View>
  );
}

// One spark rising from the bottom, looping forever.
function Spark({ x, delay, size, gold, height, duration }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, {
          toValue: 1,
          duration,
          easing: Easing.out(Easing.quad),
          useNativeDriver: native,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 0,
          useNativeDriver: native,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay, duration]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: x,
        bottom: -10,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: gold ? colors.gold : colors.greenSoft,
        opacity: v.interpolate({
          inputRange: [0, 0.15, 0.7, 1],
          outputRange: [0, 0.9, 0.5, 0],
        }),
        transform: [
          {
            translateY: v.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -height * 0.75],
            }),
          },
        ],
      }}
    />
  );
}

// Growth line that draws itself from bottom-left up towards the logo.
function GrowthLine({ width, height, progress, fade }) {
  const w = width;
  const h = height;
  const cx = w / 2;
  const cy = h * 0.44;
  const d = `M -10 ${h * 0.86} L ${w * 0.18} ${h * 0.74} L ${w * 0.3} ${h * 0.79} L ${w * 0.44} ${h * 0.62} L ${w * 0.38} ${h * 0.58} L ${cx} ${cy + 40}`;
  const LEN = w * 1.6; // generous: longer than the path
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { opacity: fade }]}
    >
      <Svg width={w} height={h}>
        <Defs>
          <SvgGradient id="lineGrad" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor={colors.green} stopOpacity="0" />
            <Stop offset="0.5" stopColor={colors.green} stopOpacity="0.8" />
            <Stop offset="1" stopColor={colors.goldSoft} stopOpacity="1" />
          </SvgGradient>
        </Defs>
        <AnimatedPath
          d={d}
          stroke="url(#lineGrad)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          strokeDasharray={`${LEN} ${LEN}`}
          strokeDashoffset={progress.interpolate({
            inputRange: [0, 1],
            outputRange: [LEN, 0],
          })}
        />
      </Svg>
    </Animated.View>
  );
}

const WORD = [
  ..."Paisa".split("").map((ch) => ({ ch, color: colors.text })),
  ..."Flow".split("").map((ch) => ({ ch, color: colors.green })),
];

export default function SplashScreen() {
  const { width, height } = useWindowDimensions();

  const line = useRef(new Animated.Value(0)).current;
  const lineFade = useRef(new Animated.Value(1)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;
  const tag = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;
  const letters = useRef(WORD.map(() => new Animated.Value(0))).current;

  // Random-but-stable sparks.
  const sparks = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        x: Math.round((((i * 53) % 97) / 97) * width),
        delay: (i * 137) % 1400,
        size: 2 + (i % 3),
        gold: i % 3 === 0,
        duration: 2200 + ((i * 211) % 1600),
      })),
    [width],
  );

  useEffect(() => {
    // 1. growth line draws
    Animated.timing(line, {
      toValue: 1,
      duration: 750,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start();

    // 2. logo slams in + shockwaves
    const t1 = setTimeout(() => {
      haptic.tap();
      Animated.spring(pop, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: native,
      }).start();
      Animated.timing(wave1, {
        toValue: 1,
        duration: 750,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: native,
      }).start();
      Animated.sequence([
        Animated.delay(140),
        Animated.timing(wave2, {
          toValue: 1,
          duration: 850,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: native,
        }),
      ]).start();
    }, 550);

    // 3. line fades, letters drop in
    const t2 = setTimeout(() => {
      Animated.timing(lineFade, {
        toValue: 0,
        duration: 400,
        useNativeDriver: native,
      }).start();
      Animated.stagger(
        45,
        letters.map((v) =>
          Animated.spring(v, {
            toValue: 1,
            friction: 6,
            tension: 140,
            useNativeDriver: native,
          }),
        ),
      ).start();
    }, 950);

    // 4. light sweep across logo
    const t3 = setTimeout(() => {
      Animated.timing(sweep, {
        toValue: 1,
        duration: 650,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: native,
      }).start();
    }, 1350);

    // 5. tagline
    const t4 = setTimeout(() => {
      Animated.timing(tag, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: native,
      }).start();
    }, 1550);

    // loading bar + breathing halo
    Animated.sequence([
      Animated.timing(bar, {
        toValue: 0.75,
        duration: 1400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(bar, {
        toValue: 0.96,
        duration: 2500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: native,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: native,
        }),
      ]),
    );
    loop.start();

    return () => {
      [t1, t2, t3, t4].forEach(clearTimeout);
      loop.stop();
    };
  }, [line, lineFade, pop, wave1, wave2, sweep, breathe, tag, bar, letters]);

  const wave = (v, color, max) => ({
    position: "absolute",
    width: LOGO,
    height: LOGO,
    borderRadius: LOGO / 2,
    borderWidth: 2,
    borderColor: color,
    opacity: v.interpolate({
      inputRange: [0, 0.1, 1],
      outputRange: [0, 0.8, 0],
    }),
    transform: [
      { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, max] }) },
    ],
  });

  return (
    <View style={styles.wrap}>
      <CenterGlow />
      {sparks.map((s, i) => (
        <Spark key={i} {...s} height={height} />
      ))}
      <GrowthLine
        width={width}
        height={height}
        progress={line}
        fade={lineFade}
      />

      <View style={[styles.center, { marginTop: -height * 0.06 }]}>
        {/* breathing halo */}
        <Animated.View
          style={[
            styles.halo,
            {
              opacity: Animated.multiply(
                pop,
                breathe.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.08, 0.18],
                }),
              ),
              transform: [
                {
                  scale: breathe.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.12],
                  }),
                },
              ],
            },
          ]}
        />
        {/* shockwaves */}
        <Animated.View
          pointerEvents="none"
          style={wave(wave1, colors.green, 3.2)}
        />
        <Animated.View
          pointerEvents="none"
          style={wave(wave2, colors.gold, 2.4)}
        />

        {/* logo */}
        <Animated.View
          style={{
            opacity: pop,
            transform: [
              {
                scale: pop.interpolate({
                  inputRange: [0, 1],
                  outputRange: [2.2, 1],
                }),
              },
              {
                rotate: pop.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["-18deg", "0deg"],
                }),
              },
            ],
          }}
        >
          <View style={styles.logoClip}>
            <LogoMark size={LOGO} />
            {/* light sweep */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.sweep,
                {
                  transform: [
                    {
                      translateX: sweep.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-LOGO * 1.4, LOGO * 1.4],
                      }),
                    },
                    { rotate: "20deg" },
                  ],
                },
              ]}
            >
              <LinearGradient
                colors={[
                  "rgba(255,255,255,0)",
                  "rgba(255,255,255,0.55)",
                  "rgba(255,255,255,0)",
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{ flex: 1 }}
              />
            </Animated.View>
          </View>
        </Animated.View>
      </View>

      {/* wordmark, letter by letter */}
      <View style={styles.word}>
        {WORD.map(({ ch, color }, i) => (
          <Animated.Text
            key={i}
            style={[
              styles.letter,
              {
                color,
                opacity: letters[i],
                transform: [
                  {
                    translateY: letters[i].interpolate({
                      inputRange: [0, 1],
                      outputRange: [-26, 0],
                    }),
                  },
                  {
                    scale: letters[i].interpolate({
                      inputRange: [0, 1],
                      outputRange: [1.4, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            {ch}
          </Animated.Text>
        ))}
      </View>

      <Animated.View
        style={{
          alignItems: "center",
          opacity: tag,
          transform: [
            {
              translateY: tag.interpolate({
                inputRange: [0, 1],
                outputRange: [10, 0],
              }),
            },
          ],
        }}
      >
        <Text style={styles.tag}>Track every rupee. Grow every month.</Text>
        <View style={styles.badge}>
          <View style={styles.badgeDot} />
          <Text style={styles.badgeText}>AI-POWERED MONEY</Text>
        </View>
      </Animated.View>

      <View style={styles.bottom}>
        <View style={styles.track}>
          <Animated.View
            style={[
              styles.fill,
              {
                width: bar.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0%", "100%"],
                }),
              },
            ]}
          >
            <LinearGradient
              colors={[colors.green, colors.goldSoft]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ flex: 1 }}
            />
          </Animated.View>
        </View>
        <Text style={styles.footer}>MADE IN INDIA</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  center: {
    width: LOGO * 3,
    height: LOGO * 2.4,
    alignItems: "center",
    justifyContent: "center",
  },
  halo: {
    position: "absolute",
    width: LOGO * 2.3,
    height: LOGO * 2.3,
    borderRadius: LOGO * 1.15,
    backgroundColor: colors.green,
  },
  logoClip: { borderRadius: LOGO * 0.28, overflow: "hidden" },
  sweep: {
    position: "absolute",
    top: -LOGO * 0.3,
    bottom: -LOGO * 0.3,
    width: LOGO * 0.45,
  },

  word: { flexDirection: "row", marginTop: 6 },
  letter: { fontSize: 40, fontWeight: "800", letterSpacing: -1.6 },
  tag: { color: colors.muted, fontSize: 14, marginTop: 10, letterSpacing: 0.2 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 14,
    borderColor: colors.goldBorder,
    borderWidth: 1,
    backgroundColor: colors.goldBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.gold,
  },
  badgeText: {
    color: colors.goldSoft,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1.6,
  },

  bottom: { position: "absolute", bottom: 46, alignItems: "center", gap: 14 },
  track: {
    width: 140,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.panelHigh,
    overflow: "hidden",
  },
  fill: { height: 3, borderRadius: 2, overflow: "hidden" },
  footer: { color: colors.faint, fontSize: 10, letterSpacing: 2.4 },
});
