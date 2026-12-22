export type UserRole = "user" | "business" | "admin";

export type BusinessCategory =
  | "veterinaria"
  | "tienda"
  | "restaurante"
  | "hotel"
  | "parque"
  | "grooming"
  | "otro";

export type BadgeLevel = "bronze" | "silver" | "gold" | "platinum";

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt: string;
}

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: BusinessCategory;
  address: string;
  latitude: number;
  longitude: number;
  phone?: string;
  website?: string;
  imageUrls: string[];
  badgeLevel: BadgeLevel;
  verified: boolean;
  rating: number;
  reviewCount: number;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  imageUrl?: string;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
}

export interface Campaign {
  id: string;
  title: string;
  description: string;
  goalAmount?: number;
  raisedAmount: number;
  imageUrl?: string;
  startDate: string;
  endDate?: string;
  active: boolean;
}

export interface AnimalReport {
  id: string;
  reporterId: string;
  description: string;
  latitude: number;
  longitude: number;
  status: "open" | "in_progress" | "resolved";
  createdAt: string;
}

export interface MapPoint {
  id: string;
  type: "business" | "park" | "smart_point" | "lost" | "found" | "rescue";
  name: string;
  latitude: number;
  longitude: number;
  category?: BusinessCategory;
}

export type PetSpecies = "perro" | "gato" | "ave" | "conejo" | "otro";
export type PetSex = "macho" | "hembra" | "desconocido";
export type PetSize = "pequeno" | "mediano" | "grande" | "desconocido";

export type LostFoundCaseType = "lost" | "found" | "rescue";
export type LostFoundStatus =
  | "active"
  | "searching"
  | "possible_match"
  | "recovered"
  | "closed";

export interface PetPhoto {
  id: string;
  url: string;
  position: number;
}

export interface Pet {
  id: string;
  owner_id: string;
  name: string;
  species: PetSpecies;
  breed?: string | null;
  sex: PetSex;
  age_years?: number | null;
  size: PetSize;
  color: string;
  characteristics: string;
  photos: PetPhoto[];
  created_at: string;
}

export interface LostFoundCase {
  id: string;
  public_token: string;
  case_type: LostFoundCaseType;
  status: LostFoundStatus;
  title: string;
  description: string;
  species?: PetSpecies | null;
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
