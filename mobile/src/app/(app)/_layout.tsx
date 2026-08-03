import { Redirect, Stack } from "expo-router";
import { LoadingScreen } from "@/components/FieldUi";
import { useAuth } from "@/providers/AuthProvider";
import { colors } from "@/theme";

export default function ProtectedLayout() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Redirect href="/(auth)/login" />;
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
