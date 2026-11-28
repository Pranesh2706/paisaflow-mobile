// PaisaFlow Scan (premium): animated viewfinder, camera / gallery / manual,
// photo preview with scan frame, live "AI is reading" state, tips.
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  Linking,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { LinearGradient } from "expo-linear-gradient";
import Camera from "lucide-react-native/icons/camera";
import Images from "lucide-react-native/icons/images";
import ScanLine from "lucide-react-native/icons/scan-line";
import Sun from "lucide-react-native/icons/sun";
import Crop from "lucide-react-native/icons/crop";
import Receipt from "lucide-react-native/icons/receipt";
import PencilLine from "lucide-react-native/icons/pencil-line";
import RefreshCw from "lucide-react-native/icons/refresh-cw";
import Sparkles from "lucide-react-native/icons/sparkles";
import ShieldCheck from "lucide-react-native/icons/shield-check";
import { useFinance } from "../context/FinanceContext";
import { uploadBill } from "../lib/api";
import {
  Screen,
  Header,
  Card,
  Button,
  FormError,
  Row,
  PressableScale,
  haptic,
} from "../components/ui";
import { colors, fonts, gradients, radius, shadows } from "../theme";

const native = Platform.OS !== "web";

// Always save the photo as a JPEG (phones can give HEIC/WEBP/PNG, which the
// server's OCR can't read) and shrink it to 1600px wide for a faster upload.
async function shrink(asset) {
  let image = ImageManipulator.manipulate(asset.uri);
  if (asset.width && asset.width > 1600) image = image.resize({ width: 1600 });
  const rendered = await image.renderAsync();
  const saved = await rendered.saveAsync({
    compress: 0.8,
    format: SaveFormat.JPEG,
  });
  return { uri: saved.uri, mimeType: "image/jpeg" };
}

// "Masala Dosa x2, Filter Coffee x2, Mini Meals" (fits the 200-character note)
function itemsNote(items = []) {
  if (!items.length) return "";
  let note = "";
  for (const i of items) {
    const part = `${i.name}${i.qty > 1 ? ` x${i.qty}` : ""}`;
    const next = note ? `${note}, ${part}` : part;
    if (next.length > 190) return `${note}...`;
    note = next;
  }
  return note;
}

const READING_STEPS = [
  "Finding the total…",
  "Reading the date…",
  "Spotting the shop…",
  "Listing the items…",
  "Picking a category…",
];

// Four corner brackets, like a camera viewfinder.
function Corners({ color = colors.green, size = 26, thickness = 3 }) {
  const base = {
    position: "absolute",
    width: size,
    height: size,
    borderColor: color,
  };
  return (
    <>
      <View
        style={[
          base,
          {
            top: 0,
            left: 0,
            borderTopWidth: thickness,
            borderLeftWidth: thickness,
            borderTopLeftRadius: 10,
          },
        ]}
      />
      <View
        style={[
          base,
          {
            top: 0,
            right: 0,
            borderTopWidth: thickness,
            borderRightWidth: thickness,
            borderTopRightRadius: 10,
          },
        ]}
      />
      <View
        style={[
          base,
          {
            bottom: 0,
            left: 0,
            borderBottomWidth: thickness,
            borderLeftWidth: thickness,
            borderBottomLeftRadius: 10,
          },
        ]}
      />
      <View
        style={[
          base,
          {
            bottom: 0,
            right: 0,
            borderBottomWidth: thickness,
            borderRightWidth: thickness,
            borderBottomRightRadius: 10,
          },
        ]}
      />
    </>
  );
}

// Glowing line that sweeps up and down inside a frame of the given height.
function ScanSweep({ height, speed = 1600 }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, {
          toValue: 1,
          duration: speed,
          useNativeDriver: native,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: speed,
          useNativeDriver: native,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, speed]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.sweep,
        {
          transform: [
            {
              translateY: v.interpolate({
                inputRange: [0, 1],
                outputRange: [8, height - 10],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.sweepGlow} />
      <View style={styles.sweepLine} />
    </Animated.View>
  );
}

// Fake receipt drawn with views, shown inside the idle viewfinder.
function ReceiptSketch() {
  return (
    <View style={styles.receipt}>
      <View
        style={[
          styles.rLine,
          {
            width: "55%",
            alignSelf: "center",
            height: 7,
            backgroundColor: "rgba(255,255,255,0.22)",
          },
        ]}
      />
      <View
        style={[
          styles.rLine,
          { width: "35%", alignSelf: "center", marginBottom: 10 },
        ]}
      />
      {[70, 52, 63, 45].map((w, i) => (
        <View
          key={i}
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginBottom: 7,
          }}
        >
          <View style={[styles.rLine, { width: `${w}%` }]} />
          <View style={[styles.rLine, { width: "16%" }]} />
        </View>
      ))}
      <View style={styles.rDash} />
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <View
          style={[
            styles.rLine,
            { width: "28%", backgroundColor: "rgba(255,255,255,0.22)" },
          ]}
        />
        <Text style={styles.rTotal}>₹1,693</Text>
      </View>
    </View>
  );
}

export default function ScanScreen({ navigation }) {
  const { categoryByName, categories } = useFinance();
  const [selected, setSelected] = useState(null); // photo picked, waiting to be scanned
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [needsSettings, setNeedsSettings] = useState(false);

  // Rotate the "AI is reading" message while busy.
  useEffect(() => {
    if (!busy) return;
    setStep(0);
    const id = setInterval(
      () => setStep((s) => (s + 1) % READING_STEPS.length),
      1300,
    );
    return () => clearInterval(id);
  }, [busy]);

  // Step 1: take or choose a photo, then show it with a "Scan my bill" button.
  const pick = async (fromCamera) => {
    setError("");
    setNeedsSettings(false);
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setNeedsSettings(!perm.canAskAgain);
      return setError(
        fromCamera
          ? "PaisaFlow needs camera access to scan bills."
          : "PaisaFlow needs access to your photos to pick a bill.",
      );
    }
    const options = {
      mediaTypes: ["images"],
      quality: 0.85,
      allowsEditing: false,
    };
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled || !result.assets?.[0]) return;
    haptic.success();
    setSelected(result.assets[0]);
  };

  // Step 2: user taps "Scan my bill".
  const scan = async () => {
    if (!selected) return;
    setError("");
    setBusy(true);
    try {
      const small = await shrink(selected);
      const bill = await uploadBill(
        small,
        categories.filter((c) => c.type === "expense").map((c) => c.name),
      );
      // Use the suggested category only if this user has it.
      const category =
        bill.category && categoryByName[bill.category]
          ? bill.category
          : undefined;
      haptic.success();
      navigation.navigate("TransactionForm", {
        prefill: {
          type: "expense",
          name: bill.merchant || "Bill",
          // TextInput needs a string ("1693"), not a number
          amount: bill.amount != null ? String(bill.amount) : "",
          date: bill.date || undefined,
          category,
          paymentMethod: bill.paymentMethod || undefined,
          note: itemsNote(bill.items) || "Scanned bill",
          amountConfidence: bill.amount ? bill.amountConfidence : "low",
          photoUri: selected.uri,
          items: bill.items || [],
          source: bill.source,
        },
      });
      setSelected(null);
    } catch (e) {
      // The photo stays selected, so "Scan my bill" can simply be tapped again.
      setError(
        e.message ||
          "Couldn't read this bill right now. Please try again, or enter it manually.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header
        eyebrow="Snap and save"
        title="Scan a bill"
        subtitle="PaisaFlow AI reads the total, date, shop and items for you."
      />

      {selected ? (
        // Photo picked (and maybe being read)
        <Card style={{ gap: 16, padding: 14 }}>
          <View style={styles.photoFrame}>
            <Image
              source={{ uri: selected.uri }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
            {busy ? <View style={styles.photoDim} /> : null}
            <View style={styles.cornerPad}>
              <Corners color={busy ? colors.gold : colors.green} />
            </View>
            {busy ? <ScanSweep height={PHOTO_H} speed={1300} /> : null}
          </View>

          {busy ? (
            <View style={styles.readingBox}>
              <Row gap={8} style={{ justifyContent: "center" }}>
                <Sparkles size={16} color={colors.gold} />
                <Text style={styles.readingTitle}>AI is reading your bill</Text>
              </Row>
              <Text style={styles.readingStep}>{READING_STEPS[step]}</Text>
              <View style={styles.dots}>
                {READING_STEPS.map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.dotStep,
                      i <= step && { backgroundColor: colors.gold, width: 14 },
                    ]}
                  />
                ))}
              </View>
            </View>
          ) : (
            <>
              <Button title="Scan my bill" icon={ScanLine} onPress={scan} />
              <Button
                title="Choose another photo"
                icon={RefreshCw}
                variant="secondary"
                onPress={() => setSelected(null)}
              />
            </>
          )}
        </Card>
      ) : (
        // Nothing picked yet
        <>
          <View style={[{ borderRadius: radius.xl + 4 }, shadows.glow]}>
            <LinearGradient
              colors={gradients.hero}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.hero}
            >
              <View pointerEvents="none" style={styles.orb} />
              <Row style={{ justifyContent: "space-between" }}>
                <View style={styles.aiChip}>
                  <Sparkles size={12} color={colors.gold} />
                  <Text style={styles.aiChipText}>AI POWERED</Text>
                </View>
                <Text style={styles.heroHint}>Takes ~5 seconds</Text>
              </Row>

              <View style={styles.viewfinder}>
                <ReceiptSketch />
                <Corners color={colors.greenSoft} />
                <ScanSweep height={VIEW_H} />
              </View>

              <PressableScale
                onPress={() => pick(true)}
                scaleTo={0.95}
                style={styles.shutterWrap}
                accessibilityLabel="Take a photo"
              >
                <View style={styles.shutter}>
                  <Camera size={28} color={colors.onGreen} strokeWidth={2.2} />
                </View>
              </PressableScale>
              <Text style={styles.heroTitle}>Take a photo</Text>
              <Text style={styles.heroSub}>
                Point your camera at a paper bill
              </Text>
            </LinearGradient>
          </View>

          <Row gap={10}>
            <PressableScale onPress={() => pick(false)} style={styles.tile}>
              <View style={styles.tileIcon}>
                <Images size={20} color={colors.green} />
              </View>
              <Text style={styles.tileTitle}>Gallery</Text>
              <Text style={styles.tileSub}>Pick a saved bill</Text>
            </PressableScale>
            <PressableScale
              onPress={() =>
                navigation.navigate("TransactionForm", { type: "expense" })
              }
              style={styles.tile}
            >
              <View style={styles.tileIcon}>
                <PencilLine size={20} color={colors.textSoft} />
              </View>
              <Text style={styles.tileTitle}>Manual</Text>
              <Text style={styles.tileSub}>Type it yourself</Text>
            </PressableScale>
          </Row>
        </>
      )}

      <FormError message={error} />
      {needsSettings ? (
        <Button
          title="Open phone settings"
          variant="secondary"
          onPress={() => Linking.openSettings()}
        />
      ) : null}

      <Card>
        <Text style={[fonts.h3, { marginBottom: 12 }]}>
          Tips for a good scan
        </Text>
        {[
          [Sun, "Good light", "No shadows across the bill"],
          [Crop, "Fill the frame", "Keep just the bill so the total is clear"],
          [Receipt, "Flat and straight", "Smooth out crumpled bills"],
        ].map(([Icon, title, text]) => (
          <Row key={title} gap={12} style={{ paddingVertical: 8 }}>
            <View style={styles.tipIcon}>
              <Icon size={16} color={colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tipTitle}>{title}</Text>
              <Text style={fonts.small}>{text}</Text>
            </View>
          </Row>
        ))}
        <Row gap={8} style={styles.safeNote}>
          <ShieldCheck size={15} color={colors.greenSoft} />
          <Text style={[fonts.tiny, { flex: 1, lineHeight: 16 }]}>
            You'll always check the details before anything is saved.
          </Text>
        </Row>
      </Card>
    </Screen>
  );
}

const PHOTO_H = 360;
const VIEW_H = 190;

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.xl + 4,
    padding: 18,
    paddingBottom: 22,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.greenBorder,
    alignItems: "stretch",
  },
  orb: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(255,255,255,0.04)",
    right: -100,
    top: -110,
  },
  aiChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,0,0,0.28)",
    borderColor: colors.goldBorder,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  aiChipText: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1.4,
  },
  heroHint: { color: colors.cardText, fontSize: 11 },

  viewfinder: {
    height: VIEW_H,
    marginTop: 16,
    marginHorizontal: 34,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  receipt: {
    width: "70%",
    backgroundColor: "rgba(0,0,0,0.25)",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  rLine: {
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.12)",
    marginBottom: 6,
  },
  rDash: {
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.18)",
    marginVertical: 8,
  },
  rTotal: {
    color: colors.goldSoft,
    fontSize: 14,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },

  sweep: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    alignItems: "stretch",
  },
  sweepGlow: {
    height: 14,
    marginBottom: -8,
    backgroundColor: "rgba(47,211,154,0.18)",
    borderRadius: 7,
  },
  sweepLine: { height: 2, backgroundColor: colors.greenSoft, borderRadius: 1 },

  shutterWrap: {
    alignSelf: "center",
    marginTop: 18,
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 2,
    borderColor: "rgba(159,216,194,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  shutter: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 12,
  },
  heroSub: {
    color: colors.cardText,
    fontSize: 13,
    textAlign: "center",
    marginTop: 3,
  },

  tile: {
    flex: 1,
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 14,
    gap: 4,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.panelHigh,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  tileTitle: { color: colors.text, fontSize: 15, fontWeight: "600" },
  tileSub: { color: colors.muted, fontSize: 12 },

  photoFrame: {
    height: PHOTO_H,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.surface,
  },
  photoDim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(6,9,13,0.35)",
  },
  cornerPad: { ...StyleSheet.absoluteFillObject, margin: 12 },

  readingBox: { alignItems: "center", gap: 6, paddingVertical: 6 },
  readingTitle: { color: colors.text, fontSize: 15, fontWeight: "600" },
  readingStep: { color: colors.goldSoft, fontSize: 13 },
  dots: { flexDirection: "row", gap: 5, marginTop: 6 },
  dotStep: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.borderStrong,
  },

  tipIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.greenBg,
    alignItems: "center",
    justifyContent: "center",
  },
  tipTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 1,
  },
  safeNote: {
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
