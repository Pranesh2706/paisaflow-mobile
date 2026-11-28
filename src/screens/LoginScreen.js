import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Eye from "lucide-react-native/icons/eye";
import EyeOff from "lucide-react-native/icons/eye-off";
import Logo from "../components/Logo";
import { WalletArt } from "../components/Illustrations";
import { useAuth } from "../context/AuthContext";
import { Button, Input, FormError } from "../components/ui";
import { colors, fonts } from "../theme";
import { API_URL } from "../config";

export function Brand() {
  return <Logo size={42} textSize={26} />;
}

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) return setError("Enter your email and password.");
    setBusy(true);
    setError("");
    const res = await login(email.trim().toLowerCase(), password);
    setBusy(false);
    if (!res.success) setError(res.message);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
          <Brand />
          <View style={{ alignItems: "center", marginTop: 18 }}>
            <WalletArt width={230} height={180} />
          </View>
          <View style={{ gap: 8, marginTop: 8, marginBottom: 24 }}>
            <Text style={fonts.h1}>Welcome back 👋</Text>
            <Text style={fonts.small}>Log in to track your money on the go.</Text>
          </View>
          <View style={{ gap: 16 }}>
            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="next"
            />
            <View>
              <Input
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Your password"
                secureTextEntry={!show}
                autoComplete="password"
                returnKeyType="go"
                onSubmitEditing={submit}
              />
              <Pressable onPress={() => setShow((s) => !s)} style={styles.eye} hitSlop={10}>
                {show ? <EyeOff size={18} color={colors.muted} /> : <Eye size={18} color={colors.muted} />}
              </Pressable>
            </View>
            <FormError message={error} />
            <Button title="Log in" onPress={submit} loading={busy} />
          </View>
          <View style={styles.footer}>
            <Text style={fonts.small}>New to PaisaFlow? </Text>
            <Pressable onPress={() => navigation.navigate("Register")} hitSlop={8}>
              <Text style={{ color: colors.greenSoft, fontWeight: "700", fontSize: 13 }}>Create an account</Text>
            </Pressable>
          </View>
          <Text style={[fonts.tiny, { textAlign: "center", marginTop: 30, color: colors.faint }]}>Server: {API_URL}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 24, paddingTop: 30, flexGrow: 1 },
  eye: { position: "absolute", right: 14, bottom: 15 },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 26, flexWrap: "wrap" },
});
