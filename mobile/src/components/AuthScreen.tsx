import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from "react-native";
import { Link, useRouter } from "expo-router";
import { MapPin } from "lucide-react-native";
import {
  DisplayTitle,
  ErrorNotice,
  Eyebrow,
  FieldButton,
  FieldInput,
  PaperCard,
  Screen,
  BodyText
} from "@/components/FieldUi";
import { useAuth } from "@/providers/AuthProvider";
import { colors, fonts } from "@/theme";

export function AuthScreen({ registering }: { registering: boolean }) {
  const router = useRouter();
  const auth = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit() {
    setError("");
    if (registering && username.trim().length < 3)
      return setError("Username must contain at least 3 characters.");
    if (registering && password.length < 6)
      return setError("Password must contain at least 6 characters.");
    setLoading(true);
    try {
      if (registering)
        await auth.register({ username: username.trim(), email: email.trim(), password });
      else await auth.login({ email: email.trim(), password });
      router.replace("/(app)/landing");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign in could not be completed.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.wrap}
      >
        <View style={styles.brand}>
          <View style={styles.pin}>
            <MapPin color={colors.ink} />
          </View>
          <View>
            <Eyebrow>Field notes, found</Eyebrow>
            <Text style={styles.brandName}>Find Your Sticky Note</Text>
          </View>
        </View>
        <PaperCard style={styles.card}>
          <Eyebrow color={colors.coral}>
            {registering ? "Start a new trail" : "Return to your trails"}
          </Eyebrow>
          <DisplayTitle size={40}>{registering ? "Make your mark." : "Welcome back."}</DisplayTitle>
          <BodyText muted>
            {registering
              ? "Create an account to leave location-bound notes for yourself or your people."
              : "Your groups, places, and notes are waiting."}
          </BodyText>
          <View style={styles.form}>
            {registering && (
              <FieldInput
                label="Username"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                maxLength={24}
              />
            )}
            <FieldInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <FieldInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            <ErrorNotice message={error} />
            <FieldButton loading={loading} onPress={submit}>
              {registering ? "Create account" : "Sign in"}
            </FieldButton>
          </View>
          <Text style={styles.switchText}>
            {registering ? "Already have an account? " : "New around here? "}
            <Link href={registering ? "/(auth)/login" : "/(auth)/register"} style={styles.link}>
              {registering ? "Sign in" : "Create account"}
            </Link>
          </Text>
        </PaperCard>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "center", gap: 20, paddingVertical: 18 },
  brand: { flexDirection: "row", alignItems: "center", gap: 12 },
  pin: {
    width: 50,
    height: 50,
    transform: [{ rotate: "-4deg" }],
    backgroundColor: colors.yellow,
    alignItems: "center",
    justifyContent: "center"
  },
  brandName: { color: colors.ink, fontFamily: fonts.display, fontSize: 23, fontWeight: "700" },
  card: { gap: 10, paddingVertical: 28 },
  form: { marginTop: 10, gap: 15 },
  switchText: {
    marginTop: 14,
    textAlign: "center",
    color: "#656970",
    fontFamily: fonts.body,
    fontSize: 14
  },
  link: { color: colors.teal, fontWeight: "800", textDecorationLine: "underline" }
});
