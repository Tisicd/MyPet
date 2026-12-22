import { useRouter } from "expo-router";
import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { Button, ErrorText, Field } from "@/src/components/ui";
import { colors } from "@/src/constants/theme";
import { useAuth } from "@/src/context/AuthContext";
import { API_ROUTES, ApiError, type CaseDetail, type CaseInput, type Pet } from "@/src/lib/api";
import { LOST_FOUND_TYPES } from "@city-pet/shared";

const RADIUS_OPTIONS = [100, 300, 1000];

export default function NewCaseScreen() {
  const { authFetch, user } = useAuth();
  const router = useRouter();

  const [pets, setPets] = useState<Pet[]>([]);
  const [petId, setPetId] = useState<string | null>(null);
  const [caseType, setCaseType] = useState<"lost" | "found" | "rescue">("lost");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [radius, setRadius] = useState(300);
  const [showContact, setShowContact] = useState(true);
  const [contactName, setContactName] = useState(user?.full_name ?? "");
  const [contactPhone, setContactPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setPets(await authFetch<Pet[]>(API_ROUTES.lostfound.pets));
      } catch {
        setPets([]);
      }
    })();
  }, [authFetch]);

  const useMyLocation = useCallback(async () => {
    setError(null);
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Permiso de ubicación denegado. Ingresa las coordenadas manualmente.");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setLatitude(pos.coords.latitude.toFixed(6));
      setLongitude(pos.coords.longitude.toFixed(6));
    } catch {
      setError("No se pudo obtener la ubicación");
    } finally {
      setLocating(false);
    }
  }, []);

  const submit = async () => {
    setError(null);
    if (title.trim().length < 3) {
      setError("El título debe tener al menos 3 caracteres");
      return;
    }
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!latitude || !longitude || Number.isNaN(lat) || Number.isNaN(lng)) {
      setError("Ingresa una ubicación válida (o usa tu ubicación actual)");
      return;
    }
    const payload: CaseInput = {
      case_type: caseType,
      title: title.trim(),
      description: description.trim(),
      pet_id: petId,
      latitude: lat,
      longitude: lng,
      privacy_radius_m: radius,
      search_radius_km: 5,
      last_seen_at: new Date().toISOString(),
      contact_name: contactName.trim() || null,
      contact_phone: contactPhone.trim() || null,
      show_contact_publicly: showContact,
    };
    setBusy(true);
    try {
      const created = await authFetch<CaseDetail>(API_ROUTES.lostfound.cases, {
        method: "POST",
        body: payload,
      });
      Alert.alert("Caso publicado", "Tu caso ya es visible y tiene un enlace público.");
      router.replace(`/cases/${created.id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo crear el caso");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Tipo de caso</Text>
      <View style={styles.chips}>
        {LOST_FOUND_TYPES.map((t) => (
          <Pressable
            key={t.value}
            onPress={() => setCaseType(t.value)}
            style={[styles.chip, caseType === t.value && styles.chipActive]}
          >
            <Text style={[styles.chipText, caseType === t.value && styles.chipTextActive]}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Mascota (opcional)</Text>
      <View style={styles.chips}>
        <Pressable
          onPress={() => setPetId(null)}
          style={[styles.chip, petId === null && styles.chipActive]}
        >
          <Text style={[styles.chipText, petId === null && styles.chipTextActive]}>Sin mascota</Text>
        </Pressable>
        {pets.map((pet) => (
          <Pressable
            key={pet.id}
            onPress={() => setPetId(pet.id)}
            style={[styles.chip, petId === pet.id && styles.chipActive]}
          >
            <Text style={[styles.chipText, petId === pet.id && styles.chipTextActive]}>
              {pet.name}
            </Text>
          </Pressable>
        ))}
      </View>

      <Field label="Título *" value={title} onChangeText={setTitle} placeholder="Ej. Rex perdido en el centro" />
      <Field
        label="Descripción"
        value={description}
        onChangeText={setDescription}
        multiline
        placeholder="¿Cómo ocurrió? ¿Qué características tiene?"
        style={styles.multiline}
      />

      <Text style={styles.label}>Ubicación</Text>
      <Button title={locating ? "Obteniendo…" : "Usar mi ubicación"} variant="secondary" onPress={useMyLocation} loading={locating} />
      <View style={styles.coordRow}>
        <Field
          label="Latitud"
          value={latitude}
          onChangeText={setLatitude}
          keyboardType="numeric"
          placeholder="19.4326"
          style={styles.coordInput}
        />
        <Field
          label="Longitud"
          value={longitude}
          onChangeText={setLongitude}
          keyboardType="numeric"
          placeholder="-99.1332"
          style={styles.coordInput}
        />
      </View>

      <Text style={styles.label}>Privacidad de ubicación</Text>
      <View style={styles.chips}>
        {RADIUS_OPTIONS.map((r) => (
          <Pressable
            key={r}
            onPress={() => setRadius(r)}
            style={[styles.chip, radius === r && styles.chipActive]}
          >
            <Text style={[styles.chipText, radius === r && styles.chipTextActive]}>± {r} m</Text>
          </Pressable>
        ))}
      </View>

      <Pressable style={styles.toggle} onPress={() => setShowContact((v) => !v)}>
        <Text style={styles.toggleText}>Mostrar contacto públicamente</Text>
        <Text style={styles.toggleValue}>{showContact ? "Sí" : "No"}</Text>
      </Pressable>

      <Field label="Nombre de contacto" value={contactName} onChangeText={setContactName} />
      <Field
        label="Teléfono de contacto"
        value={contactPhone}
        onChangeText={setContactPhone}
        keyboardType="phone-pad"
        placeholder="+52 …"
      />

      <ErrorText>{error}</ErrorText>
      <Button title="Publicar caso" onPress={submit} loading={busy} style={styles.submit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 48 },
  label: { color: colors.muted, fontSize: 12, marginBottom: 6, marginTop: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.muted, fontSize: 13 },
  chipTextActive: { color: "#fff", fontWeight: "700" },
  multiline: { minHeight: 100, textAlignVertical: "top" },
  coordRow: { flexDirection: "row", gap: 12, marginTop: 12 },
  coordInput: { flex: 1 },
  toggle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
  },
  toggleText: { color: colors.text, fontSize: 14 },
  toggleValue: { color: colors.primary, fontWeight: "700" },
  submit: { marginTop: 8 },
});
