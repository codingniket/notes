import { Redirect } from "expo-router";
import { LoadingScreen } from "@/components/FieldUi";
import { useAuth } from "@/providers/AuthProvider";

export default function Index() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  return <Redirect href={user ? "/(app)/landing" : "/(auth)/login"} />;
}
