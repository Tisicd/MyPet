import { Redirect, Tabs } from "expo-router";
import { Text } from "react-native";

import { Loading } from "@/src/components/ui";
import { colors } from "@/src/constants/theme";
import { useAuth } from "@/src/context/AuthContext";

function TabIcon({ emoji }: { emoji: string }) {
  return <Text style={{ fontSize: 22 }}>{emoji}</Text>;
}

export default function TabLayout() {
  const { token, loading } = useAuth();

  if (loading) return <Loading />;
  if (!token) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inicio",
          tabBarIcon: () => <TabIcon emoji="🏠" />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: "Mapa",
          tabBarIcon: () => <TabIcon emoji="🗺️" />,
        }}
      />
      <Tabs.Screen
        name="community"
        options={{
          title: "Comunidad",
          tabBarIcon: () => <TabIcon emoji="🐾" />,
        }}
      />
      <Tabs.Screen
        name="businesses"
        options={{
          title: "Negocios",
          tabBarIcon: () => <TabIcon emoji="🏪" />,
        }}
      />
      <Tabs.Screen
        name="lostfound"
        options={{
          title: "Perdidos",
          tabBarIcon: () => <TabIcon emoji="🔎" />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Cuenta",
          tabBarIcon: () => <TabIcon emoji="🧑" />,
        }}
      />
    </Tabs>
  );
}
