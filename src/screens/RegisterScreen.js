import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { Button, Input, FormError } from "../components/ui";
import { colors, fonts } from "../theme";
import { Brand } from "./LoginScreen";

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = "Enter a valid email.";
    if (form.password.length < 6) errs.password = "At least 6 characters.";
    if (form.confirm !== form.password) errs.confirm = "Passwords don't match.";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setError("");
    const res = await register(form.name.trim(), form.email.trim().toLowerCase(), form.password);
    setBusy(false);
    if (!res.success) {
      setError(res.message);
      if (res.errors) setFieldErrors(res.errors);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 40 }} keyboardShouldPersistTaps="handled">
          <Brand />
          <View style={{ gap: 8, marginTop: 30, marginBottom: 24 }}>
            <Text style={fonts.h1}>Create your account</Text>
            <Text style={fonts.small}>Start tracking every rupee in a minute.</Text>
          </View>
          <View style={{ gap: 14 }}>
            <Input label="Full name" value={form.name} onChangeText={set("name")} placeholder="e.g. Harish Kumar" error={fieldErrors.name} autoComplete="name" />
            <Input
              label="Email"
              value={form.email}
              onChangeText={set("email")}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              error={fieldErrors.email}
            />
            <Input label="Password" value={form.password} onChangeText={set("password")} placeholder="At least 6 characters" secureTextEntry error={fieldErrors.password} />
            <Input label="Confirm password" value={form.confirm} onChangeText={set("confirm")} placeholder="Type it again" secureTextEntry error={fieldErrors.confirm} onSubmitEditing={submit} />
            <FormError message={error} />
            <Button title="Create account" onPress={submit} loading={busy} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 24 }}>
            <Text style={fonts.small}>Already have an account? </Text>
            <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
              <Text style={{ color: colors.greenSoft, fontWeight: "700", fontSize: 13 }}>Log in</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
