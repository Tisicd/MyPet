import { API_ROUTES } from "@city-pet/shared";

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const raw = (data as { detail?: unknown } | null)?.detail;
    const message =
      typeof raw === "string"
        ? raw
        : Array.isArray(raw)
          ? raw.map((d) => (d as { msg?: string }).msg ?? "dato inválido").join(", ")
          : `Error ${res.status}`;
    throw new ApiError(res.status, message);
  }
  return data as T;
}

/** Compatibilidad con pantallas existentes (solo lecturas GET). */
export async function fetchApi<T>(path: string, token?: string): Promise<T> {
  return apiRequest<T>(path, { token });
}

export { API_ROUTES };

// --- Tipos ------------------------------------------------------------------

export type Species = "perro" | "gato" | "ave" | "conejo" | "otro";
export type Sex = "macho" | "hembra" | "desconocido";
export type Size = "pequeno" | "mediano" | "grande" | "desconocido";
export type CaseType = "lost" | "found" | "rescue";
export type CaseStatus = "active" | "searching" | "possible_match" | "recovered" | "closed";
export type MatchStatus = "suggested" | "confirmed" | "dismissed";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "user" | "business" | "admin";
  avatar_url?: string | null;
  created_at: string;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export interface PetPhoto {
  id: string;
  url: string;
  position: number;
}

export interface Pet {
  id: string;
  owner_id: string;
  name: string;
  species: Species;
  breed?: string | null;
  sex: Sex;
  age_years?: number | null;
  size: Size;
  color: string;
  characteristics: string;
  photos: PetPhoto[];
  created_at: string;
}

export interface LostFoundCase {
  id: string;
  public_token: string;
  case_type: CaseType;
  status: CaseStatus;
  title: string;
  description: string;
  species?: Species | null;
  latitude: number;
  longitude: number;
  search_radius_km: number;
  last_seen_at?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  photo_url?: string | null;
  created_at: string;
  updated_at?: string;
  recovered_at?: string | null;
}

export interface CaseDetail extends LostFoundCase {
  owner_id: string;
  pet_id?: string | null;
  exact_latitude: number;
  exact_longitude: number;
  contact_email?: string | null;
  pet?: Pet | null;
  sightings_count: number;
  matches_count: number;
}

export interface Sighting {
  id: string;
  case_id: string;
  reporter_id?: string | null;
  reporter_name: string;
  description: string;
  photo_url?: string | null;
  latitude: number;
  longitude: number;
  occurred_at: string;
  created_at: string;
}

export interface CaseMatch {
  id: string;
  lost_case_id: string;
  found_case_id: string;
  score: number;
  factors: string[];
  status: MatchStatus;
  distance_km?: number | null;
  candidate?: LostFoundCase | null;
  created_at: string;
}

export interface EventLog {
  id: string;
  case_id?: string | null;
  actor_id?: string | null;
  event_type: string;
  detail: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  case_id?: string | null;
  type: "match" | "sighting" | "case_update";
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface MapPoint {
  id: string;
  type: string;
  name: string;
  latitude: number;
  longitude: number;
  category?: string;
}

export interface Business {
  id: string;
  name: string;
  description: string;
  category: string;
  address: string;
  latitude: number;
  longitude: number;
  badge_level: string;
  verified: boolean;
  rating: number;
}

export interface Post {
  id: string;
  author_name: string;
  content: string;
  likes_count: number;
  comments_count: number;
  created_at: string;
}

export interface Campaign {
  id: string;
  title: string;
  description: string;
  goal_amount?: number;
  raised_amount: number;
  active: boolean;
}

export interface PetInput {
  name: string;
  species: Species;
  breed?: string | null;
  sex: Sex;
  age_years?: number | null;
  size: Size;
  color?: string;
  characteristics?: string;
  photo_urls?: string[];
}

export interface CaseInput {
  case_type: CaseType;
  title: string;
  description?: string;
  pet_id?: string | null;
  species?: Species | null;
  breed?: string | null;
  sex?: Sex;
  size?: Size;
  color?: string;
  latitude: number;
  longitude: number;
  privacy_radius_m?: number;
  search_radius_km?: number;
  last_seen_at?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  show_contact_publicly?: boolean;
}

export interface SightingInput {
  description?: string;
  latitude: number;
  longitude: number;
  occurred_at?: string | null;
  photo_url?: string | null;
}
