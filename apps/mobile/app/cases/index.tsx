import { Link, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { Button, Empty, Loading } from "@/src/components/ui";
import { colors } from "@/src/constants/theme";
import { useAuth } from "@/src/context/AuthContext";
import { API_ROUTES, type LostFoundCase } from "@/src/lib/api";
import { LOST_FOUND_STATUS_LABELS, LOST_FOUND_TYPES } from "@city-pet/shared";

const TYPE_COLORS: Record<string, string> = {
  lost: "#dc2626",
  found: "#16a34a",
  rescue: colors.accent,
};

export default function MyCasesScreen() {
  const { authFetch } = useAuth();
  const router = useRouter();
  const [cases, setCases] = useState<LostFoundCase[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setCases(await authFetch<LostFoundCase[]>(API_ROUTES.lostfound.myCases));
    } catch {
      setCases([]);
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading) return <Loading />;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Button title="+ Nuevo caso" onPress={() => router.push("/cases/new")} />

      <View style={styles.list}>
        {cases.length === 0 ? (
          <Empty>Todavía no has publicado casos.</Empty>
        ) : (
          cases.map((c) => (
            <Link key={c.id} href={`/cases/${c.id}`} asChild>
              <Pressable style={styles.card}>
                <View style={styles.row}>
                  <Text style={[styles.badge, { backgroundColor: TYPE_COLORS[c.case_type] }]}>
                    {LOST_FOUND_TYPES.find((t) => t.value === c.case_type)?.label.toUpperCase() ?? c.case_type}
                  </Text>
                  <Text style={styles.status}>
                    {LOST_FOUND_STATUS_LABELS[c.status] ?? c.status}
                  </Text>
                </View>
                <Text style={styles.title}>{c.title}</Text>
                {c.description ? (
                  <Text style={styles.desc} numberOfLines={2}>
                    {c.description}
                  </Text>
                ) : null}
              </Pressable>
            </Link>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40 },
  list: { marginTop: 16 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  badge: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: "hidden",
  },
  status: { color: colors.muted, fontSize: 12 },
  title: { color: colors.text, fontSize: 16, fontWeight: "700", marginTop: 8 },
  desc: { color: colors.muted, fontSize: 13, marginTop: 4 },
});
