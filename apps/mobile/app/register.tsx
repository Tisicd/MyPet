import { Redirect } from "expo-router";

import { AuthForm } from "@/src/components/AuthForm";
import { Loading } from "@/src/components/ui";
import { useAuth } from "@/src/context/AuthContext";

export default function RegisterScreen() {
  const { token, loading } = useAuth();
  if (loading) return <Loading />;
  if (token) return <Redirect href="/(tabs)" />;
  return <AuthForm mode="register" />;
}
