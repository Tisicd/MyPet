import { Link, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Button, Empty, Loading } from "@/src/components/ui";
import { colors } from "@/src/constants/theme";
import { useAuth } from "@/src/context/AuthContext";
import { API_ROUTES, type Pet } from "@/src/lib/api";

export default function PetsScreen() {
  const { authFetch } = useAuth();
  const router = useRouter();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setPets(await authFetch<Pet[]>(API_ROUTES.lostfound.pets));
    } catch {
      setPets([]);
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading) return <Loading />;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Button title="+ Nueva mascota" onPress={() => router.push("/pets/new")} />

      <View style={styles.list}>
        {pets.length === 0 ? (
          <Empty>No tienes mascotas registradas todavía.</Empty>
        ) : (
          pets.map((pet) => (
            <Link key={pet.id} href={`/pets/new?id=${pet.id}`} asChild>
              <Pressable style={styles.card}>
                {pet.photos.length > 0 ? (
                  <Image source={{ uri: pet.photos[0].url }} style={styles.photo} />
                ) : (
                  <View style={[styles.photo, styles.placeholder]}>
                    <Text style={styles.placeholderText}>🐾</Text>
                  </View>
                )}
                <View style={styles.cardBody}>
                  <Text style={styles.name}>{pet.name}</Text>
                  <Text style={styles.meta}>
                    {pet.species}
                    {pet.breed ? ` · ${pet.breed}` : ""} · {pet.sex} · {pet.size}
                  </Text>
                  <Text style={styles.meta}>
                    {pet.photos.length} foto{pet.photos.length === 1 ? "" : "s"}
                  </Text>
                </View>
              </Pressable>
            </Link>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40 },
  list: { marginTop: 16 },
  card: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    marginBottom: 12,
  },
  photo: { width: 96, height: 96 },
  placeholder: { alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  placeholderText: { fontSize: 32 },
  cardBody: { flex: 1, padding: 12, justifyContent: "center" },
  name: { color: colors.text, fontSize: 17, fontWeight: "700" },
  meta: { color: colors.muted, fontSize: 13, marginTop: 4 },
});
