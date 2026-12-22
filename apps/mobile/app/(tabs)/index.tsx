import { View, Text, StyleSheet, ScrollView } from "react-native";
import { APP_NAME, APP_TAGLINE } from "@city-pet/shared";
import { colors } from "@/src/constants/theme";

const highlights = [
  { emoji: "🗺️", title: "Mapa", desc: "Negocios pet-friendly cerca de ti" },
  { emoji: "🐾", title: "Comunidad", desc: "Feed, campañas y reportes" },
  { emoji: "🏪", title: "Aliados", desc: "Establecimientos verificados" },
  { emoji: "⭐", title: "Reputación", desc: "Insignias y valoraciones" },
];

export default function HomeScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.brand}>{APP_NAME}</Text>
      <Text style={styles.tagline}>{APP_TAGLINE}</Text>
      <Text style={styles.subtitle}>
        Ecosistema inteligente de bienestar animal urbano por Argnix
      </Text>

      <View style={styles.grid}>
        {highlights.map((h) => (
          <View key={h.title} style={styles.card}>
            <Text style={styles.cardEmoji}>{h.emoji}</Text>
            <Text style={styles.cardTitle}>{h.title}</Text>
            <Text style={styles.cardDesc}>{h.desc}</Text>
          </View>
        ))}
      </View>

      <View style={styles.quote}>
        <Text style={styles.quoteText}>
          &ldquo;City Pet no comienza como una fundación. Comienza como infraestructura.&rdquo;
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
  brand: { fontSize: 32, fontWeight: "bold", color: colors.primary },
  tagline: { fontSize: 16, color: colors.accent, marginTop: 4 },
  subtitle: { fontSize: 14, color: colors.muted, marginTop: 12, lineHeight: 20 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 28 },
  card: {
    width: "47%",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardEmoji: { fontSize: 28, marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: "600", color: colors.text },
  cardDesc: { fontSize: 12, color: colors.muted, marginTop: 4 },
  quote: {
    marginTop: 28,
    padding: 20,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  quoteText: { fontSize: 14, color: colors.muted, fontStyle: "italic", lineHeight: 22 },
});
