import { ScrollView, StyleSheet, Text, View } from "react-native";

import { colors } from "@/src/constants/theme";
import type { MapPoint } from "@/src/lib/api";

export interface AppMapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface AppMapProps {
  points: MapPoint[];
  region: AppMapRegion;
}

/**
 * Fallback multiplataforma (web). En nativo se usa `AppMap.native.tsx`,
 * que monta el mapa interactivo con react-native-maps.
 */
export function AppMap({ points }: AppMapProps) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.hint}>
        El mapa interactivo está disponible en la app móvil (iOS/Android).
      </Text>
      {points.map((p) => (
        <View key={p.id} style={styles.item}>
          <Text style={styles.title}>{p.name}</Text>
          <Text style={styles.meta}>
            {p.latitude.toFixed(4)}, {p.longitude.toFixed(4)}
            {p.category ? ` · ${p.category}` : ""}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40 },
  hint: { color: colors.muted, fontSize: 13, marginBottom: 16 },
  item: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  title: { color: colors.text, fontSize: 14, fontWeight: "600" },
  meta: { color: colors.muted, fontSize: 12, marginTop: 4 },
});
