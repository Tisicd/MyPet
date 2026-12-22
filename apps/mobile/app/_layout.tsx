import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AuthProvider } from "@/src/context/AuthContext";
import { colors } from "@/src/constants/theme";

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ title: "Crear cuenta" }} />
        <Stack.Screen name="notifications" options={{ title: "Notificaciones" }} />
        <Stack.Screen name="pets/index" options={{ title: "Mis mascotas" }} />
        <Stack.Screen name="pets/new" options={{ title: "Mascota" }} />
        <Stack.Screen name="cases/index" options={{ title: "Mis casos" }} />
        <Stack.Screen name="cases/new" options={{ title: "Nuevo caso" }} />
        <Stack.Screen name="cases/[id]" options={{ title: "Detalle del caso" }} />
      </Stack>
    </AuthProvider>
  );
}
