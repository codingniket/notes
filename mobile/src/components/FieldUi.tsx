import type { PropsWithChildren, ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type TextInputProps,
  type ViewStyle
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts, shadow } from "@/theme";

export function Screen({
  children,
  scroll = true,
  style
}: PropsWithChildren<{ scroll?: boolean; style?: ViewStyle }>) {
  const content = <View style={[styles.screenContent, style]}>{children}</View>;
  return (
    <SafeAreaView style={styles.safe}>
      {scroll ? <ScrollView contentContainerStyle={styles.scroll}>{content}</ScrollView> : content}
    </SafeAreaView>
  );
}
export function Eyebrow({ children, color = colors.teal }: PropsWithChildren<{ color?: string }>) {
  return <Text style={[styles.eyebrow, { color }]}>{children}</Text>;
}
export function DisplayTitle({ children, size = 38 }: PropsWithChildren<{ size?: number }>) {
  return <Text style={[styles.display, { fontSize: size }]}>{children}</Text>;
}
export function BodyText({
  children,
  muted = false,
  style
}: PropsWithChildren<{ muted?: boolean; style?: object }>) {
  return <Text style={[styles.body, muted && styles.mutedText, style]}>{children}</Text>;
}
export function PaperCard({
  children,
  color = colors.paper,
  style
}: PropsWithChildren<{ color?: string; style?: ViewStyle }>) {
  return <View style={[styles.card, shadow, { backgroundColor: color }, style]}>{children}</View>;
}
export function FieldButton({
  children,
  kind = "primary",
  loading,
  style,
  disabled,
  ...props
}: PropsWithChildren<
  PressableProps & {
    kind?: "primary" | "outline" | "teal" | "yellow";
    loading?: boolean;
    style?: ViewStyle;
  }
>) {
  const background =
    kind === "primary"
      ? colors.coral
      : kind === "teal"
        ? colors.teal
        : kind === "yellow"
          ? colors.yellow
          : colors.paper;
  const foreground = kind === "primary" || kind === "teal" ? colors.white : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background, opacity: disabled || loading ? 0.55 : pressed ? 0.78 : 1 },
        style
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={foreground} />
      ) : typeof children === "string" ? (
        <Text style={[styles.buttonText, { color: foreground }]}>{children}</Text>
      ) : (
        children
      )}
    </Pressable>
  );
}
export function FieldInput({
  label,
  multiline,
  style,
  ...props
}: TextInputProps & { label: string }) {
  return (
    <View style={styles.inputWrap}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        placeholderTextColor="#777C82"
        multiline={multiline}
        style={[styles.input, multiline && styles.multiline, style]}
        {...props}
      />
    </View>
  );
}
export function ErrorNotice({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={styles.error}>
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}
export function LoadingScreen({ label = "Opening your field desk…" }: { label?: string }) {
  return (
    <Screen scroll={false} style={styles.loading}>
      <ActivityIndicator size="large" color={colors.teal} />
      <Text style={styles.loadingLabel}>{label}</Text>
    </Screen>
  );
}
export function SectionHeading({ children, right }: PropsWithChildren<{ right?: ReactNode }>) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1 },
  screenContent: {
    flex: 1,
    paddingHorizontal: 18,
    paddingVertical: 20,
    backgroundColor: colors.background
  },
  eyebrow: {
    fontFamily: fonts.mono,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    textTransform: "uppercase"
  },
  display: { color: colors.ink, fontFamily: fonts.display, fontWeight: "700", lineHeight: 44 },
  body: { color: colors.ink, fontFamily: fonts.body, fontSize: 15, lineHeight: 23 },
  mutedText: { opacity: 0.62 },
  card: { borderColor: colors.ink, borderWidth: 2, borderRadius: 9, padding: 18 },
  button: {
    minHeight: 50,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 9,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8
  },
  buttonText: { fontFamily: fonts.body, fontSize: 14, fontWeight: "800" },
  inputWrap: { gap: 7 },
  inputLabel: { color: colors.ink, fontFamily: fonts.body, fontSize: 13, fontWeight: "800" },
  input: {
    minHeight: 52,
    borderColor: "#59606A",
    borderWidth: 2,
    borderRadius: 9,
    backgroundColor: colors.white,
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  multiline: { minHeight: 120, textAlignVertical: "top" },
  error: {
    borderWidth: 2,
    borderColor: colors.coral,
    borderRadius: 9,
    backgroundColor: colors.dangerWash,
    padding: 12
  },
  errorText: { color: "#A83D33", fontFamily: fonts.body, fontSize: 13, fontWeight: "800" },
  loading: { alignItems: "center", justifyContent: "center", gap: 14 },
  loadingLabel: {
    color: colors.teal,
    fontFamily: fonts.mono,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1
  },
  sectionHeading: {
    marginBottom: 12,
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  sectionTitle: { color: colors.ink, fontFamily: fonts.display, fontSize: 26, fontWeight: "700" }
});
