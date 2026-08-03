import { Redirect } from "expo-router";
import { AuthScreen } from "@/components/AuthScreen";
import { LoadingScreen } from "@/components/FieldUi";
import { useAuth } from "@/providers/AuthProvider";

export default function LoginScreen() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user) return <Redirect href="/(app)/landing" />;
  return <AuthScreen registering={false} />;
}
