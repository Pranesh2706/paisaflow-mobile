import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import Camera from "lucide-react-native/icons/camera";
import Images from "lucide-react-native/icons/images";
import ScanLine from "lucide-react-native/icons/scan-line";
import Sun from "lucide-react-native/icons/sun";
import Crop from "lucide-react-native/icons/crop";
import Receipt from "lucide-react-native/icons/receipt";
import PencilLine from "lucide-react-native/icons/pencil-line";
import RefreshCw from "lucide-react-native/icons/refresh-cw";
import { useFinance } from "../context/FinanceContext";
import { uploadBill } from "../lib/api";
import { Screen, Header, Card, Button, FormError, Row } from "../components/ui";
import { ScanArt } from "../components/Illustrations";
import { colors, fonts } from "../theme";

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

export default function ScanScreen({ navigation }) {
  const { categoryByName, categories } = useFinance();
  const [selected, setSelected] = useState(null); // the photo the user picked, waiting to be scanned
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needsSettings, setNeedsSettings] = useState(false);

  // Step 1: take or choose a photo (no crop screen), then show it with a "Scan my bill" button.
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
        eyebrow="SNAP & SAVE"
        title="Scan a bill"
        subtitle="Take a photo of any bill or receipt. PaisaFlow AI reads the total, date, shop and items for you."
      />

      {busy ? (
        // Reading the bill
        <Card style={{ alignItems: "center", gap: 14, paddingVertical: 26 }}>
          <Image
            source={{ uri: selected?.uri }}
            style={styles.preview}
            resizeMode="cover"
          />
          <Row>
            <ActivityIndicator color={colors.green} />
            <Text style={{ color: colors.text, fontWeight: "700" }}>
              Reading your bill...
            </Text>
          </Row>
          <Text style={[fonts.small, { textAlign: "center" }]}>
            This usually takes a few seconds.
          </Text>
        </Card>
      ) : selected ? (
        // Photo picked: preview + "Scan my bill"
        <Card style={{ alignItems: "center", gap: 14, paddingVertical: 22 }}>
          <Image
            source={{ uri: selected.uri }}
            style={styles.bigPreview}
            resizeMode="contain"
          />
          <Button
            title="Scan my bill"
            icon={ScanLine}
            style={{ alignSelf: "stretch" }}
            onPress={scan}
          />
          <Button
            title="Choose another photo"
            icon={RefreshCw}
            variant="secondary"
            style={{ alignSelf: "stretch" }}
            onPress={() => setSelected(null)}
          />
        </Card>
      ) : (
        // Nothing picked yet
        <>
          <View style={{ alignItems: "center" }}>
            <ScanArt width={220} height={170} />
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.bigBtn,
              pressed && { opacity: 0.85 },
            ]}
            onPress={() => pick(true)}
          >
            <View style={styles.bigIcon}>
              <Camera size={30} color={colors.onGreen} />
            </View>
            <Text style={styles.bigTitle}>Take a photo</Text>
            <Text style={styles.bigSub}>
              Use your camera to scan a paper bill
            </Text>
          </Pressable>

          <Row gap={10}>
            <Button
              title="Choose from gallery"
              icon={Images}
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => pick(false)}
            />
          </Row>
          <Button
            title="Enter manually instead"
            icon={PencilLine}
            variant="ghost"
            onPress={() =>
              navigation.navigate("TransactionForm", { type: "expense" })
            }
          />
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
        <Row style={{ marginBottom: 12 }}>
          <ScanLine size={18} color={colors.greenSoft} />
          <Text style={fonts.h3}>Tips for a good scan</Text>
        </Row>
        {[
          [Sun, "Use good light, no shadows on the bill"],
          [Crop, "Keep just the bill in the photo so the total is clear"],
          [Receipt, "Flatten crumpled bills and keep the text straight"],
        ].map(([Icon, text]) => (
          <Row key={text} style={{ paddingVertical: 7 }}>
            <Icon size={16} color={colors.muted} />
            <Text style={[fonts.small, { flex: 1 }]}>{text}</Text>
          </Row>
        ))}
        <Text style={[fonts.tiny, { marginTop: 8, lineHeight: 17 }]}>
          You'll always see the details before anything is saved.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bigBtn: {
    backgroundColor: colors.greenDeep,
    borderColor: "#285c4b",
    borderWidth: 1,
    borderRadius: 18,
    padding: 26,
    alignItems: "center",
    gap: 8,
  },
  bigIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  bigTitle: { color: colors.text, fontSize: 18, fontWeight: "800" },
  bigSub: { color: "#91b5a7", fontSize: 13 },
  preview: {
    width: 150,
    height: 200,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  bigPreview: {
    width: "100%",
    height: 340,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
});
