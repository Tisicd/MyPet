import { useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Button, ErrorText, Field, Loading } from "@/src/components/ui";
import { colors } from "@/src/constants/theme";
import { useAuth } from "@/src/context/AuthContext";
import {
  API_ROUTES,
  API_URL,
  ApiError,
  fetchApi,
  type CaseDetail,
  type CaseMatch,
  type EventLog,
  type LostFoundCase,
  type Sighting,
} from "@/src/lib/api";
import {
  EVENT_TYPE_LABELS,
  LOST_FOUND_STATUS_LABELS,
  LOST_FOUND_TYPES,
  MATCH_STATUS_LABELS,
} from "@city-pet/shared";

const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? "http://localhost:3000";

const TYPE_COLORS: Record<string, string> = {
  lost: "#dc2626",
  found: "#16a34a",
  rescue: colors.accent,
};

export default function CaseDetailScreen() {
  const { id, token } = useLocalSearchParams<{ id: string; token?: string }>();
  const { authFetch } = useAuth();

  const [detail, setDetail] = useState<CaseDetail | null>(null);
  const [publicCase, setPublicCase] = useState<LostFoundCase | null>(null);
  const [timeline, setTimeline] = useState<EventLog[]>([]);
  const [sightings, setSightings] = useState<Sighting[]>([]);
  const [matches, setMatches] = useState<CaseMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSighting, setShowSighting] = useState(false);

  const [sDesc, setSDesc] = useState("");
  const [sLat, setSLat] = useState("");
  const [sLng, setSLng] = useState("");
  const [sPhoto, setSPhoto] = useState("");

  const isOwner = detail !== null;
  const current = detail ?? publicCase;

  const loadOwner = useCallback(async () => {
    const d = await authFetch<CaseDetail>(API_ROUTES.lostfound.case(id));
    const [tl, sg, mt] = await Promise.all([
      authFetch<EventLog[]>(API_ROUTES.lostfound.caseTimeline(id)),
      authFetch<Sighting[]>(API_ROUTES.lostfound.caseSightings(id)),
      authFetch<CaseMatch[]>(API_ROUTES.lostfound.caseMatches(id)),
    ]);
    setDetail(d);
    setTimeline(tl);
    setSightings(sg);
    setMatches(mt);
  }, [authFetch, id]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        await loadOwner();
      } catch (e) {
        if (e instanceof ApiError && (e.status === 403 || e.status === 404) && token) {
          try {
            setPublicCase(await fetchApi<LostFoundCase>(API_ROUTES.lostfound.publicCase(token)));
          } catch {
            setError("No se pudo cargar el caso");
          }
        } else {
          setError(e instanceof ApiError ? e.message : "No se pudo cargar el caso");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [loadOwner, token]);

  const share = async () => {
    if (!current) return;
    const url = `${WEB_URL}/cases/${current.public_token}`;
    try {
      await Share.share({ message: `${current.title} — ${url}`, url });
    } catch {
      // cancelado
    }
  };

  const useMyLocation = async () => {
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Permiso de ubicación denegado");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setSLat(pos.coords.latitude.toFixed(6));
      setSLng(pos.coords.longitude.toFixed(6));
    } catch {
      setError("No se pudo obtener la ubicación");
    }
  };

  const submitSighting = async () => {
    setError(null);
    if (!sLat || !sLng) {
      setError("Indica la ubicación del avistamiento");
      return;
    }
    setBusy(true);
    try {
      await authFetch(API_ROUTES.lostfound.caseSightings(id), {
        method: "POST",
        body: {
          description: sDesc.trim(),
          latitude: Number(sLat),
          longitude: Number(sLng),
          photo_url: sPhoto.trim() || null,
          occurred_at: new Date().toISOString(),
        },
      });
      setShowSighting(false);
      setSDesc("");
      setSPhoto("");
      if (isOwner) {
        await loadOwner();
      } else {
        Alert.alert("Avistamiento enviado", "Gracias por ayudar.");
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo registrar el avistamiento");
    } finally {
      setBusy(false);
    }
  };

  const runMatches = async () => {
    setBusy(true);
    setError(null);
    try {
      setMatches(await authFetch<CaseMatch[]>(API_ROUTES.lostfound.caseMatchesRun(id), { method: "POST" }));
      setDetail(await authFetch<CaseDetail>(API_ROUTES.lostfound.case(id)));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo buscar coincidencias");
    } finally {
      setBusy(false);
    }
  };

  const reactMatch = async (matchId: string, status: "confirmed" | "dismissed") => {
    setBusy(true);
    try {
      await authFetch(API_ROUTES.lostfound.match(matchId), { method: "PATCH", body: { status } });
      setMatches(await authFetch<CaseMatch[]>(API_ROUTES.lostfound.caseMatches(id)));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo actualizar la coincidencia");
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = (status: "recovered" | "closed") => {
    const isRecover = status === "recovered";
    Alert.alert(
      isRecover ? "Marcar como recuperado" : "Cerrar caso",
      isRecover ? "¿Confirmas que la mascota fue recuperada?" : "¿Cerrar el caso sin recuperación?",
      [
        {
          text: "Confirmar",
          style: isRecover ? "default" : "destructive",
          onPress: async () => {
            setBusy(true);
            try {
              await authFetch(API_ROUTES.lostfound.case(id), { method: "PATCH", body: { status } });
              await loadOwner();
            } catch (e) {
              setError(e instanceof ApiError ? e.message : "No se pudo actualizar el estado");
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  if (loading) return <Loading />;

  if (!current) {
    return (
      <View style={styles.centered}>
        <ErrorText>{error ?? "Caso no disponible"}</ErrorText>
      </View>
    );
  }

  const typeLabel = LOST_FOUND_TYPES.find((t) => t.value === current.case_type)?.label ?? current.case_type;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={[styles.badge, { backgroundColor: TYPE_COLORS[current.case_type] }]}>
          {typeLabel.toUpperCase()}
        </Text>
        <Text style={styles.status}>{LOST_FOUND_STATUS_LABELS[current.status] ?? current.status}</Text>
      </View>

      <Text style={styles.title}>{current.title}</Text>
      {current.photo_url ? <Image source={{ uri: current.photo_url }} style={styles.photo} /> : null}
      {current.description ? <Text style={styles.description}>{current.description}</Text> : null}

      <Text style={styles.meta}>
        {current.species ? `Especie: ${current.species} · ` : ""}
        {detail
          ? `${detail.exact_latitude.toFixed(5)}, ${detail.exact_longitude.toFixed(5)}`
          : `Zona aprox. ${current.latitude.toFixed(3)}, ${current.longitude.toFixed(3)}`}
      </Text>

      {isOwner && detail?.contact_email ? (
        <Text style={styles.meta}>Contacto interno: {detail.contact_email}</Text>
      ) : null}

      <View style={styles.buttonRow}>
        <Button title="Compartir" onPress={share} style={styles.flex} />
        <Button
          title="Cartel / QR"
          variant="secondary"
          onPress={() => Linking.openURL(`${API_URL}${API_ROUTES.lostfound.poster(current.public_token)}`)}
          style={styles.flex}
        />
      </View>

      {/* Avistamientos */}
      <Text style={styles.section}>Avistamientos</Text>
      {sightings.length === 0 ? (
        <Text style={styles.meta}>Aún no hay avistamientos.</Text>
      ) : (
        sightings.map((s) => (
          <View key={s.id} style={styles.item}>
            <Text style={styles.itemTitle}>{s.reporter_name || "Anónimo"}</Text>
            {s.description ? <Text style={styles.meta}>{s.description}</Text> : null}
            <Text style={styles.meta}>
              {s.latitude.toFixed(4)}, {s.longitude.toFixed(4)} ·{" "}
              {new Date(s.occurred_at).toLocaleString("es")}
            </Text>
          </View>
        ))
      )}

      <Button
        title={showSighting ? "Cancelar avistamiento" : "+ Registrar avistamiento"}
        variant="secondary"
        onPress={() => setShowSighting((v) => !v)}
        style={styles.spaced}
      />
      {showSighting ? (
        <View style={styles.form}>
          <Field
            label="Descripción"
            value={sDesc}
            onChangeText={setSDesc}
            placeholder="¿Dónde y cómo lo viste?"
          />
          <Button title="Usar mi ubicación" variant="secondary" onPress={useMyLocation} />
          <View style={styles.coordRow}>
            <Field label="Latitud" value={sLat} onChangeText={setSLat} keyboardType="numeric" style={styles.flex} />
            <Field label="Longitud" value={sLng} onChangeText={setSLng} keyboardType="numeric" style={styles.flex} />
          </View>
          <Field label="Foto (URL, opcional)" value={sPhoto} onChangeText={setSPhoto} autoCapitalize="none" />
          <Button title="Enviar avistamiento" onPress={submitSighting} loading={busy} />
        </View>
      ) : null}

      {/* Coincidencias + acciones (solo propietario) */}
      {isOwner ? (
        <>
          <Text style={styles.section}>Posibles coincidencias</Text>
          {matches.length === 0 ? (
            <Text style={styles.meta}>Sin coincidencias por ahora.</Text>
          ) : (
            matches.map((m) => (
              <View key={m.id} style={styles.item}>
                <Text style={styles.itemTitle}>
                  {m.candidate?.title ?? "Caso"} · {Math.round(m.score * 100)}%
                </Text>
                <Text style={styles.meta}>
                  {m.distance_km != null ? `${m.distance_km} km · ` : ""}
                  {MATCH_STATUS_LABELS[m.status] ?? m.status}
                </Text>
                {m.factors.length > 0 ? (
                  <Text style={styles.meta}>{m.factors.join(" · ")}</Text>
                ) : null}
                {m.status === "suggested" ? (
                  <View style={styles.buttonRow}>
                    <Button
                      title="Confirmar"
                      onPress={() => reactMatch(m.id, "confirmed")}
                      style={styles.flex}
                    />
                    <Button
                      title="Descartar"
                      variant="secondary"
                      onPress={() => reactMatch(m.id, "dismissed")}
                      style={styles.flex}
                    />
                  </View>
                ) : null}
              </View>
            ))
          )}
          <Button title="Buscar coincidencias" variant="secondary" onPress={runMatches} loading={busy} style={styles.spaced} />

          <Text style={styles.section}>Acciones</Text>
          {current.status === "recovered" || current.status === "closed" ? (
            <Text style={styles.meta}>Caso {LOST_FOUND_STATUS_LABELS[current.status]}.</Text>
          ) : (
            <View style={styles.buttonRow}>
              <Button title="Recuperado" onPress={() => changeStatus("recovered")} style={styles.flex} />
              <Button
                title="Cerrar"
                variant="danger"
                onPress={() => changeStatus("closed")}
                style={styles.flex}
              />
            </View>
          )}

          <Text style={styles.section}>Historial</Text>
          {timeline.map((e) => (
            <View key={e.id} style={styles.timelineItem}>
              <Text style={styles.itemTitle}>{EVENT_TYPE_LABELS[e.event_type] ?? e.event_type}</Text>
              {e.detail ? <Text style={styles.meta}>{e.detail}</Text> : null}
              <Text style={styles.timestamp}>{new Date(e.created_at).toLocaleString("es")}</Text>
            </View>
          ))}
        </>
      ) : (
        <Text style={styles.meta}>
          Estás viendo información pública. Puedes registrar un avistamiento si viste a esta mascota.
        </Text>
      )}

      <ErrorText>{error}</ErrorText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 48 },
  centered: { flex: 1, backgroundColor: colors.background, padding: 16, justifyContent: "center" },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  badge: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: "hidden",
  },
  status: { color: colors.muted, fontSize: 13 },
  title: { color: colors.text, fontSize: 22, fontWeight: "800", marginTop: 10 },
  photo: { width: "100%", height: 200, borderRadius: 12, marginTop: 12 },
  description: { color: colors.text, fontSize: 15, marginTop: 12, lineHeight: 21 },
  meta: { color: colors.muted, fontSize: 13, marginTop: 6 },
  buttonRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  flex: { flex: 1 },
  section: { color: colors.text, fontSize: 17, fontWeight: "700", marginTop: 24, marginBottom: 8 },
  item: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  itemTitle: { color: colors.text, fontSize: 14, fontWeight: "600" },
  timelineItem: {
    borderLeftWidth: 2,
    borderLeftColor: colors.primary,
    paddingLeft: 12,
    paddingVertical: 6,
    marginBottom: 6,
  },
  timestamp: { color: colors.muted, fontSize: 11, marginTop: 2 },
  spaced: { marginTop: 12 },
  form: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 14,
    marginTop: 12,
  },
  coordRow: { flexDirection: "row", gap: 12 },
});
