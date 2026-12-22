import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { Button, ErrorText, Field, Loading } from "@/src/components/ui";
import { colors } from "@/src/constants/theme";
import { useAuth } from "@/src/context/AuthContext";
import {
  API_ROUTES,
  ApiError,
  type Pet,
  type PetInput,
  type Sex,
  type Size,
  type Species,
} from "@/src/lib/api";
import { PET_SEX_OPTIONS, PET_SIZE_OPTIONS, PET_SPECIES } from "@city-pet/shared";

function Chips({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.chips}>
        {options.map((opt) => (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[styles.chip, value === opt.value && styles.chipActive]}
          >
            <Text style={[styles.chipText, value === opt.value && styles.chipTextActive]}>
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function PetFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { authFetch } = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(Boolean(id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [species, setSpecies] = useState<Species>("perro");
  const [sex, setSex] = useState<Sex>("desconocido");
  const [size, setSize] = useState<Size>("desconocido");
  const [breed, setBreed] = useState("");
  const [age, setAge] = useState("");
  const [color, setColor] = useState("");
  const [characteristics, setCharacteristics] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const pet = await authFetch<Pet>(API_ROUTES.lostfound.pet(id));
        setName(pet.name);
        setSpecies(pet.species);
        setSex(pet.sex);
        setSize(pet.size);
        setBreed(pet.breed ?? "");
        setAge(pet.age_years != null ? String(pet.age_years) : "");
        setColor(pet.color);
        setCharacteristics(pet.characteristics);
        setPhotos(pet.photos.map((p) => p.url));
      } catch (e) {
        setError(e instanceof ApiError ? e.message : "No se pudo cargar la mascota");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, authFetch]);

  const submit = async () => {
    setError(null);
    if (name.trim().length < 1) {
      setError("El nombre es obligatorio");
      return;
    }
    const payload: PetInput = {
      name: name.trim(),
      species,
      sex,
      size,
      breed: breed.trim() || null,
      age_years: age.trim() ? Number(age) : null,
      color: color.trim(),
      characteristics: characteristics.trim(),
      photo_urls: photos.map((p) => p.trim()).filter(Boolean),
    };
    setBusy(true);
    try {
      if (id) {
        await authFetch<Pet>(API_ROUTES.lostfound.pet(id), { method: "PATCH", body: payload });
      } else {
        await authFetch<Pet>(API_ROUTES.lostfound.pets, { method: "POST", body: payload });
      }
      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo guardar la mascota");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: id ? "Editar mascota" : "Nueva mascota" }} />

      <Field label="Nombre *" value={name} onChangeText={setName} placeholder="Ej. Rex" />
      <Chips label="Especie" options={PET_SPECIES} value={species} onChange={(v) => setSpecies(v as Species)} />
      <Chips label="Sexo" options={PET_SEX_OPTIONS} value={sex} onChange={(v) => setSex(v as Sex)} />
      <Chips label="Tamaño" options={PET_SIZE_OPTIONS} value={size} onChange={(v) => setSize(v as Size)} />
      <Field label="Raza" value={breed} onChangeText={setBreed} placeholder="Ej. Labrador" />
      <Field
        label="Edad (años)"
        value={age}
        onChangeText={setAge}
        keyboardType="numeric"
        placeholder="Ej. 3"
      />
      <Field label="Color / señas" value={color} onChangeText={setColor} placeholder="Ej. marrón con pecho blanco" />
      <Field
        label="Características"
        value={characteristics}
        onChangeText={setCharacteristics}
        multiline
        placeholder="Microchip, cicatrices, temperamento…"
        style={styles.multiline}
      />

      <Text style={styles.fieldLabel}>Fotos (URLs)</Text>
      {photos.map((url, index) => (
        <View key={index} style={styles.photoRow}>
          <Field
            label={`Foto ${index + 1}`}
            value={url}
            onChangeText={(value) => setPhotos(photos.map((p, i) => (i === index ? value : p)))}
            autoCapitalize="none"
            placeholder="https://…"
            style={styles.photoInput}
          />
          <Pressable onPress={() => setPhotos(photos.filter((_, i) => i !== index))} style={styles.remove}>
            <Text style={styles.removeText}>✕</Text>
          </Pressable>
        </View>
      ))}
      <Button title="+ Añadir foto" variant="secondary" onPress={() => setPhotos([...photos, ""])} />

      <ErrorText>{error}</ErrorText>
      <Button title={id ? "Guardar cambios" : "Crear mascota"} onPress={submit} loading={busy} style={styles.submit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 48 },
  field: { marginBottom: 14 },
  fieldLabel: { color: colors.muted, fontSize: 12, marginBottom: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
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
  multiline: { minHeight: 90, textAlignVertical: "top" },
  photoRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  photoInput: { flex: 1 },
  remove: { padding: 12, marginBottom: 14 },
  removeText: { color: "#fca5a5", fontSize: 18 },
  submit: { marginTop: 16 },
});
