import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button, ErrorText, Field } from "@/src/components/ui";
import { colors } from "@/src/constants/theme";
import { useAuth } from "@/src/context/AuthContext";
import { ApiError } from "@/src/lib/api";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === "register";

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError("Email y contraseña son obligatorios");
      return;
    }
    if (isRegister && fullName.trim().length < 2) {
      setError("Indica tu nombre completo");
      return;
    }
    if (isRegister && password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres");
      return;
    }
    setBusy(true);
    try {
      if (isRegister) {
        await register({ email: email.trim(), password, full_name: fullName.trim() });
      } else {
        await login(email.trim(), password);
      }
      router.replace("/(tabs)");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo conectar con el servidor");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>🐾 City Pet</Text>
      <Text style={styles.subtitle}>
        {isRegister ? "Crea tu cuenta para reportar y encontrar mascotas" : "Inicia sesión para continuar"}
      </Text>

      {isRegister ? (
        <Field
          label="Nombre completo"
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          placeholder="Tu nombre"
        />
      ) : null}

      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="tucorreo@ejemplo.com"
      />
      <Field
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="••••••••"
      />

      <ErrorText>{error}</ErrorText>

      <Button
        title={isRegister ? "Crear cuenta" : "Entrar"}
        onPress={submit}
        loading={busy}
      />

      <View style={styles.switch}>
        {isRegister ? (
          <Link href="/login" style={styles.link}>
            Ya tengo cuenta — Iniciar sesión
          </Link>
        ) : (
          <Link href="/register" style={styles.link}>
            No tengo cuenta — Registrarme
          </Link>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 24,
    justifyContent: "center",
  },
  brand: { color: colors.primary, fontSize: 32, fontWeight: "800", textAlign: "center" },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 28,
  },
  switch: { marginTop: 18, alignItems: "center" },
  link: { color: colors.primary, fontSize: 14 },
});
