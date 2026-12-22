import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { Empty, Loading } from "@/src/components/ui";
import { colors } from "@/src/constants/theme";
import { useAuth } from "@/src/context/AuthContext";
import { API_ROUTES, type AppNotification } from "@/src/lib/api";

export default function NotificationsScreen() {
  const { authFetch } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setItems(await authFetch<AppNotification[]>(API_ROUTES.lostfound.notifications));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const markRead = async (id: string) => {
    try {
      await authFetch(API_ROUTES.lostfound.notificationRead(id), { method: "PATCH" });
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // silencioso: el usuario puede reintentar
    }
  };

  if (loading) return <Loading />;

  const unread = items.filter((n) => !n.is_read).length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.summary}>
        {unread > 0 ? `${unread} sin leer` : "Sin notificaciones nuevas"}
      </Text>

      {items.length === 0 ? (
        <Empty>No tienes notificaciones.</Empty>
      ) : (
        items.map((n) => (
          <Pressable
            key={n.id}
            style={[styles.card, !n.is_read && styles.unread]}
            onPress={() => !n.is_read && markRead(n.id)}
          >
            <View style={styles.row}>
              <Text style={styles.title}>{n.title}</Text>
              {!n.is_read ? <View style={styles.dot} /> : null}
            </View>
            {n.body ? <Text style={styles.body}>{n.body}</Text> : null}
            <Text style={styles.time}>{new Date(n.created_at).toLocaleString("es")}</Text>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40 },
  summary: { color: colors.muted, fontSize: 13, marginBottom: 14 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  unread: { borderColor: colors.primary },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { color: colors.text, fontSize: 15, fontWeight: "700", flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  body: { color: colors.muted, fontSize: 13, marginTop: 6 },
  time: { color: colors.muted, fontSize: 11, marginTop: 8 },
});
