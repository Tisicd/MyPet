import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Share,
} from "react-native";
import { useRouter } from "expo-router";

import { API_ROUTES, API_URL, fetchApi, type LostFoundCase } from "@/src/lib/api";
import { colors } from "@/src/constants/theme";

const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? "http://localhost:3000";

const FILTERS = [
  { value: undefined, label: "Todos" },
  { value: "lost", label: "Perdidos" },
  { value: "found", label: "Encontrados" },
] as const;

type StatusFilter = "all" | "active" | "recovered";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Activos" },
  { value: "recovered", label: "Recuperados" },
];

const TYPE_COLORS: Record<string, string> = {
  lost: "#dc2626",
  found: "#16a34a",
  rescue: colors.accent,
};

export default function LostFoundScreen() {
  const router = useRouter();
  const [cases, setCases] = useState<LostFoundCase[]>([]);
  const [filter, setFilter] = useState<string | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (type?: string, status: StatusFilter = "all") => {
    const params = new URLSearchParams();
    if (type) params.set("case_type", type);
    if (status === "active") params.set("active_only", "true");
    if (status === "recovered") params.set("status", "recovered");
    const query = params.toString();
    try {
      const url = `${API_ROUTES.lostfound.cases}${query ? `?${query}` : ""}`;
      setCases(await fetchApi<LostFoundCase[]>(url));
    } catch {
      setCases([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load(filter, statusFilter);
  }, [filter, statusFilter]);

  const share = async (c: LostFoundCase) => {
    const url = `${WEB_URL}/cases/${c.public_token}`;
    try {
      await Share.share({ message: `${c.title} — ${url}`, url });
    } catch {
      // el usuario canceló la hoja de compartir
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load(filter, statusFilter);
          }}
          tintColor={colors.primary}
        />
      }
    >
      <Text style={styles.sectionTitle}>Perdidos y Encontrados</Text>

      <View style={styles.navRow}>
        <Pressable style={styles.navButton} onPress={() => router.push("/cases")}>
          <Text style={styles.navText}>Mis casos</Text>
        </Pressable>
        <Pressable style={[styles.navButton, styles.navPrimary]} onPress={() => router.push("/cases/new")}>
          <Text style={styles.navText}>+ Nuevo caso</Text>
        </Pressable>
      </View>

      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <Pressable
            key={f.label}
            onPress={() => setFilter(f.value)}
            style={[styles.chip, filter === f.value && styles.chipActive]}
          >
            <Text style={[styles.chipText, filter === f.value && styles.chipTextActive]}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.filters}>
        {STATUS_FILTERS.map((s) => (
          <Pressable
            key={s.value}
            onPress={() => setStatusFilter(s.value)}
            style={[styles.chip, statusFilter === s.value && styles.chipActive]}
          >
            <Text style={[styles.chipText, statusFilter === s.value && styles.chipTextActive]}>
              {s.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {cases.length === 0 ? (
        <Text style={styles.empty}>Sin casos — inicia la API con seed</Text>
      ) : (
        cases.map((c) => (
          <View key={c.id} style={styles.card}>
            {c.photo_url ? <Image source={{ uri: c.photo_url }} style={styles.photo} /> : null}
            <View style={styles.cardBody}>
              <View style={styles.row}>
                <Text style={[styles.badge, { backgroundColor: TYPE_COLORS[c.case_type] }]}>
                  {c.case_type.toUpperCase()}
                </Text>
                <Text style={styles.status}>{c.status}</Text>
              </View>
              <Text style={styles.title}>{c.title}</Text>
              <Text style={styles.desc}>{c.description}</Text>
              {c.species ? <Text style={styles.meta}>Especie: {c.species}</Text> : null}
              <View style={styles.actions}>
                <Pressable
                  style={[styles.shareButton, styles.actionSecondary]}
                  onPress={() =>
                    Linking.openURL(`${API_URL}${API_ROUTES.lostfound.poster(c.public_token)}`)
                  }
                >
                  <Text style={styles.shareText}>Cartel / QR</Text>
                </Pressable>
                <Pressable style={styles.shareButton} onPress={() => share(c)}>
                  <Text style={styles.shareText}>Compartir</Text>
                </Pressable>
              </View>
              {c.status !== "recovered" && c.status !== "closed" ? (
                <Pressable
                  style={styles.sightingButton}
                  onPress={() => router.push(`/cases/${c.id}?token=${c.public_token}`)}
                >
                  <Text style={styles.shareText}>📍 Reportar avistamiento</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: colors.text, marginBottom: 12 },
  navRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  navButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  navPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  navText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  filters: { flexDirection: "row", gap: 8, marginBottom: 16 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.muted, fontSize: 13 },
  chipTextActive: { color: "#fff", fontWeight: "600" },
  empty: { color: colors.muted, fontSize: 14 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    overflow: "hidden",
  },
  photo: { width: "100%", height: 180 },
  cardBody: { padding: 16 },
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
  title: { fontSize: 16, fontWeight: "600", color: colors.text, marginTop: 8 },
  desc: { fontSize: 13, color: colors.muted, marginTop: 6, lineHeight: 19 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 8 },
  actions: { flexDirection: "row", gap: 8, marginTop: 12 },
  shareButton: {
    flex: 1,
    backgroundColor: colors.primaryDark,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  actionSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary },
  sightingButton: {
    marginTop: 10,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  shareText: { color: "#fff", fontWeight: "600", fontSize: 13 },
});
