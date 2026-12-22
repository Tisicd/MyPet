export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export async function fetchApi<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    next: { revalidate: 30 },
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json() as Promise<T>;
}

export interface AnalyticsOverview {
  total_users: number;
  total_businesses: number;
  verified_businesses: number;
  total_posts: number;
  active_campaigns: number;
  open_reports: number;
  active_lost_found: number;
  recovered_lost_found: number;
  sightings: number;
}

export type CaseType = "lost" | "found" | "rescue";
export type CaseStatus = "active" | "searching" | "possible_match" | "recovered" | "closed";

export interface LostFoundCase {
  id: string;
  public_token: string;
  case_type: CaseType;
  status: CaseStatus;
  title: string;
  description: string;
  species?: string | null;
  latitude: number;
  longitude: number;
  search_radius_km: number;
  last_seen_at?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  photo_url?: string | null;
  created_at: string;
  updated_at: string;
  recovered_at?: string | null;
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
  review_count: number;
}
