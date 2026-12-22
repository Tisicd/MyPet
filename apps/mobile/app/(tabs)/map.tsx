import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import * as Location from "expo-location";

import { AppMap, type AppMapRegion } from "@/src/components/AppMap";
import { fetchApi, type MapPoint } from "@/src/lib/api";
import { colors } from "@/src/constants/theme";

const DEFAULT_REGION: AppMapRegion = {
  latitude: 19.4326,
  longitude: -99.1332,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

export default function MapScreen() {
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [region, setRegion] = useState<AppMapRegion>(DEFAULT_REGION);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        let lat = DEFAULT_REGION.latitude;
        let lng = DEFAULT_REGION.longitude;
        if (status === "granted") {
          const loc = await Location.getCurrentPositionAsync({});
          lat = loc.coords.latitude;
          lng = loc.coords.longitude;
          setRegion({ ...DEFAULT_REGION, latitude: lat, longitude: lng });
        }
        const data = await fetchApi<MapPoint[]>(
          `/api/v1/map/points?lat=${lat}&lng=${lng}&radius_km=15`
        );
        setPoints(data);
      } catch {
        setError("Conecta la API local (puerto 8000) para ver el mapa.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {error ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{error}</Text>
        </View>
      ) : null}
      <AppMap points={points} region={region} />
      <View style={styles.footer}>
        <Text style={styles.footerText}>{points.length} puntos pet-friendly</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },
  banner: { backgroundColor: "#78350f", padding: 10 },
  bannerText: { color: "#fef3c7", fontSize: 12, textAlign: "center" },
  footer: { padding: 12, backgroundColor: colors.surface },
  footerText: { color: colors.muted, textAlign: "center", fontSize: 13 },
});
