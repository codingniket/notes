import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { LogOut, Save, UserRound } from "lucide-react-native";
import { apiFetch } from "@/lib/api";
import { BottomBar } from "@/components/BottomBar";
import {
  BodyText,
  DisplayTitle,
  ErrorNotice,
  Eyebrow,
  FieldButton,
  FieldInput,
  PaperCard,
  Screen
} from "@/components/FieldUi";
import { useAuth } from "@/providers/AuthProvider";
import { colors } from "@/theme";
import type { User } from "@/types";

export default function ProfileScreen() {
  const router = useRouter();
  const auth = useAuth();
  const [username, setUsername] = useState(auth.user?.username ?? "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function save() {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const result = await apiFetch<{ user: User }>("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({ username: username.trim() })
      });
      auth.setUser(result.user);
      setMessage("Name saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Name could not be changed.");
    } finally {
      setLoading(false);
    }
  }
  async function logout() {
    await auth.logout();
    router.replace("/(auth)/login");
  }
  return (
    <View style={styles.root}>
      <Screen>
        <View style={styles.hero}>
          <View style={styles.avatar}>
            <UserRound color={colors.ink} size={32} />
          </View>
          <View style={styles.heroCopy}>
            <Eyebrow>Your profile</Eyebrow>
            <DisplayTitle>{auth.user?.username}</DisplayTitle>
            <BodyText muted>{auth.user?.email}</BodyText>
          </View>
        </View>
        <PaperCard style={styles.card}>
          <FieldInput label="Username" value={username} onChangeText={setUsername} maxLength={24} />
          <ErrorNotice message={error} />
          {message ? <BodyText style={styles.success}>{message}</BodyText> : null}
          <FieldButton loading={loading} onPress={save}>
            <Save color={colors.white} size={18} />
            <BodyText style={styles.white}>Save changes</BodyText>
          </FieldButton>
          <FieldButton kind="outline" onPress={logout}>
            <LogOut color={colors.ink} size={18} />
            <BodyText>Log out</BodyText>
          </FieldButton>
        </PaperCard>
        <FieldButton
          kind="yellow"
          style={styles.back}
          onPress={() => router.replace("/(app)/landing")}
        >
          Back to groups
        </FieldButton>
      </Screen>
      <BottomBar mapHref="/(app)/explore" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  hero: { flexDirection: "row", alignItems: "center", gap: 15, marginBottom: 24 },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.yellow,
    alignItems: "center",
    justifyContent: "center"
  },
  heroCopy: { flex: 1, gap: 3 },
  card: { gap: 15 },
  success: { color: colors.teal, fontWeight: "800" },
  white: { color: colors.white, fontWeight: "800" },
  back: { marginTop: 22 }
});
