import { Link, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { colors } from "@/src/constants/theme";
import { useAuth } from "@/src/context/AuthContext";
import { API_ROUTES, type AppNotification } from "@/src/lib/api";

function Row({ href, label, emoji, badge }: { href: string; label: string; emoji: string; badge?: number }) {
  return (
    <Link href={href} asChild>
      <Pressable style={styles.row}>
        <Text style={styles.rowEmoji}>{emoji}</Text>
        <Text style={styles.rowLabel}>{label}</Text>
        {badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : (
          <Text style={styles.chevron}>›</Text>
        )}
      </Pressable>
    </Link>
  );
}

export default function AccountScreen() {
  const { user, logout, authFetch } = useAuth();
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    try {
      const notifications = await authFetch<AppNotification[]>(API_ROUTES.lostfound.notifications);
      setUnread(notifications.filter((n) => !n.is_read).length);
    } catch {
      setUnread(0);
    }
  }, [authFetch]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const confirmLogout = () => {
    Alert.alert("Cerrar sesión", "¿Deseas salir de tu cuenta?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Salir", style: "destructive", onPress: () => logout() },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profile}>
        <Text style={styles.avatar}>🧑</Text>
        <Text style={styles.name}>{user?.full_name ?? "Usuario"}</Text>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      <View style={styles.group}>
        <Row href="/pets" label="Mis mascotas" emoji="🐕" />
        <Row href="/cases" label="Mis casos" emoji="🔎" />
        <Row href="/notifications" label="Notificaciones" emoji="🔔" badge={unread} />
      </View>

      <View style={styles.ctaRow}>
        <Link href="/pets/new" asChild>
          <Pressable style={[styles.cta, styles.ctaPrimary]}>
            <Text style={styles.ctaText}>+ Mascota</Text>
          </Pressable>
        </Link>
        <Link href="/cases/new" asChild>
          <Pressable style={[styles.cta, styles.ctaPrimary]}>
            <Text style={styles.ctaText}>+ Caso</Text>
          </Pressable>
        </Link>
      </View>

      <Pressable style={styles.logout} onPress={confirmLogout}>
        <Text style={styles.logoutText}>Cerrar sesión</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40 },
  profile: { alignItems: "center", paddingVertical: 20 },
  avatar: { fontSize: 48 },
  name: { color: colors.text, fontSize: 20, fontWeight: "700", marginTop: 8 },
  email: { color: colors.muted, fontSize: 13, marginTop: 2 },
  group: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    marginBottom: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowEmoji: { fontSize: 18, width: 32 },
  rowLabel: { flex: 1, color: colors.text, fontSize: 15 },
  chevron: { color: colors.muted, fontSize: 22 },
  badge: {
    backgroundColor: "#dc2626",
    borderRadius: 999,
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignItems: "center",
  },
  badgeText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  ctaRow: { flexDirection: "row", gap: 12 },
  cta: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: "center" },
  ctaPrimary: { backgroundColor: colors.primary },
  ctaText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  logout: {
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#b91c1c",
    alignItems: "center",
  },
  logoutText: { color: "#fca5a5", fontWeight: "700", fontSize: 15 },
});
