import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";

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

export function AppMap({ points, region }: AppMapProps) {
  return (
    <MapView style={{ flex: 1 }} provider={PROVIDER_DEFAULT} region={region}>
      {points.map((p) => (
        <Marker
          key={p.id}
          coordinate={{ latitude: p.latitude, longitude: p.longitude }}
          title={p.name}
          description={p.category ?? "pet-friendly"}
          pinColor={colors.primary}
        />
      ))}
    </MapView>
  );
}
