import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { fetchApi, type Post, type Campaign } from "@/src/lib/api";
import { colors } from "@/src/constants/theme";

export default function CommunityScreen() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [p, c] = await Promise.all([
        fetchApi<Post[]>("/api/v1/community/posts"),
        fetchApi<Campaign[]>("/api/v1/community/campaigns"),
      ]);
      setPosts(p);
      setCampaigns(c);
    } catch {
      setPosts([]);
      setCampaigns([]);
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
    <ScrollView
      style={styles.container}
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
    >
      <Text style={styles.sectionTitle}>Campañas activas</Text>
      {campaigns.length === 0 ? (
        <Text style={styles.empty}>Sin campañas — inicia la API con seed</Text>
      ) : (
        campaigns.map((c) => (
          <View key={c.id} style={styles.campaignCard}>
            <Text style={styles.campaignTitle}>{c.title}</Text>
            <Text style={styles.campaignDesc}>{c.description}</Text>
            {c.goal_amount ? (
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(100, (c.raised_amount / c.goal_amount) * 100)}%` },
                  ]}
                />
              </View>
            ) : null}
            <Text style={styles.raised}>
              ${c.raised_amount.toLocaleString()}
              {c.goal_amount ? ` / $${c.goal_amount.toLocaleString()}` : ""}
            </Text>
          </View>
        ))
      )}

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Feed de la comunidad</Text>
      {posts.length === 0 ? (
        <Text style={styles.empty}>Sin publicaciones</Text>
      ) : (
        posts.map((p) => (
          <View key={p.id} style={styles.postCard}>
            <Text style={styles.author}>{p.author_name}</Text>
            <Text style={styles.content}>{p.content}</Text>
            <Text style={styles.meta}>
              ❤️ {p.likes_count} · 💬 {p.comments_count}
            </Text>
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
  empty: { color: colors.muted, fontSize: 14, marginBottom: 16 },
  campaignCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  campaignTitle: { fontSize: 16, fontWeight: "600", color: colors.text },
  campaignDesc: { fontSize: 13, color: colors.muted, marginTop: 6 },
  progressBar: { height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 12, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: colors.primary, borderRadius: 3 },
  raised: { fontSize: 12, color: colors.primary, marginTop: 6 },
  postCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  author: { fontSize: 13, fontWeight: "600", color: colors.primary },
  content: { fontSize: 14, color: colors.text, marginTop: 6, lineHeight: 20 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 10 },
});
