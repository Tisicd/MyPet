import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { BADGE_LABELS } from "@city-pet/shared";
import { fetchApi, type Business } from "@/src/lib/api";
import { colors } from "@/src/constants/theme";

export default function BusinessesScreen() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const data = await fetchApi<Business[]>("/api/v1/businesses?verified_only=true");
      setBusinesses(data);
    } catch {
      setBusinesses([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={businesses}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
          tintColor={colors.primary}
        />
      }
      ListEmptyComponent={
        <Text style={styles.empty}>
          No hay negocios. Ejecuta: docker compose up -d && python seed.py
        </Text>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.name}>{item.name}</Text>
            {item.verified && <Text style={styles.verified}>✓ Verificado</Text>}
          </View>
          <Text style={styles.badge}>
            {BADGE_LABELS[item.badge_level] ?? item.badge_level}
          </Text>
          <Text style={styles.desc} numberOfLines={2}>
            {item.description}
          </Text>
          <View style={styles.footer}>
            <Text style={styles.category}>{item.category}</Text>
            <Text style={styles.rating}>★ {item.rating}</Text>
          </View>
          <Text style={styles.address}>{item.address}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },
  empty: { color: colors.muted, textAlign: "center", marginTop: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: 17, fontWeight: "600", color: colors.text, flex: 1 },
  verified: { fontSize: 11, color: colors.primary },
  badge: { fontSize: 12, color: colors.accent, marginTop: 4 },
  desc: { fontSize: 13, color: colors.muted, marginTop: 8, lineHeight: 18 },
  footer: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
  category: { fontSize: 12, color: colors.muted, textTransform: "capitalize" },
  rating: { fontSize: 12, color: colors.primary },
  address: { fontSize: 11, color: colors.border, marginTop: 6 },
});
