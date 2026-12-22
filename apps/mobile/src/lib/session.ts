import * as SecureStore from "expo-secure-store";

import type { User } from "./api";

const KEY = "citypet.session";

export interface Session {
  token: string;
  user: User;
}

export async function loadSession(): Promise<Session | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export async function saveSession(session: Session): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(session));
  } catch {
    // almacenamiento no disponible (p. ej. web): la sesión vive en memoria
  }
}

export async function clearSession(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(KEY);
  } catch {
    // sin sesión persistida
  }
}
