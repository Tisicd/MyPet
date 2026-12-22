export const APP_NAME = "City Pet";
export const APP_TAGLINE = "Tecnología con Propósito";
export const ORGANIZATION = "Argnix";

export const BUSINESS_CATEGORIES = [
  { value: "veterinaria", label: "Veterinaria" },
  { value: "tienda", label: "Tienda" },
  { value: "restaurante", label: "Restaurante pet-friendly" },
  { value: "hotel", label: "Hotel / Hospedaje" },
  { value: "parque", label: "Parque / Área verde" },
  { value: "grooming", label: "Grooming / Spa" },
  { value: "otro", label: "Otro" },
] as const;

export const BADGE_LABELS: Record<string, string> = {
  bronze: "Pet-Friendly Básico",
  silver: "Pet-Friendly Verificado",
  gold: "Pet-Friendly Destacado",
  platinum: "City Pet Partner",
};

export const PET_SPECIES = [
  { value: "perro", label: "Perro" },
  { value: "gato", label: "Gato" },
  { value: "ave", label: "Ave" },
  { value: "conejo", label: "Conejo" },
  { value: "otro", label: "Otro" },
] as const;

export const LOST_FOUND_TYPES = [
  { value: "lost", label: "Perdido", color: "#dc2626" },
  { value: "found", label: "Encontrado", color: "#16a34a" },
  { value: "rescue", label: "Rescate", color: "#f59e0b" },
] as const;

export const LOST_FOUND_STATUS_LABELS: Record<string, string> = {
  active: "Activo",
  searching: "Buscando",
  possible_match: "Posible coincidencia",
  recovered: "Recuperado",
  closed: "Cerrado",
};

export const MATCH_STATUS_LABELS: Record<string, string> = {
  suggested: "Sugerida",
  confirmed: "Confirmada",
  dismissed: "Descartada",
};

export const EVENT_TYPE_LABELS: Record<string, string> = {
  case_created: "Caso creado",
  status_changed: "Estado actualizado",
  sighting_added: "Avistamiento registrado",
  match_found: "Coincidencia encontrada",
  match_confirmed: "Coincidencia confirmada",
  match_dismissed: "Coincidencia descartada",
  recovered: "Recuperado",
  closed: "Cerrado",
  note_added: "Nota",
};

export const PET_SEX_OPTIONS = [
  { value: "macho", label: "Macho" },
  { value: "hembra", label: "Hembra" },
  { value: "desconocido", label: "Desconocido" },
] as const;

export const PET_SIZE_OPTIONS = [
  { value: "pequeno", label: "Pequeño" },
  { value: "mediano", label: "Mediano" },
  { value: "grande", label: "Grande" },
  { value: "desconocido", label: "Desconocido" },
] as const;

export const API_ROUTES = {
  auth: {
    register: "/api/v1/auth/register",
    login: "/api/v1/auth/login",
    me: "/api/v1/auth/me",
  },
  businesses: "/api/v1/businesses",
  map: "/api/v1/map/points",
  mapLostFound: "/api/v1/map/lostfound",
  community: {
    posts: "/api/v1/community/posts",
    campaigns: "/api/v1/community/campaigns",
    reports: "/api/v1/community/reports",
  },
  lostfound: {
    pets: "/api/v1/lostfound/pets",
    cases: "/api/v1/lostfound/cases",
    myCases: "/api/v1/lostfound/my/cases",
    notifications: "/api/v1/lostfound/notifications",
    case: (id: string) => `/api/v1/lostfound/cases/${id}`,
    caseSightings: (id: string) => `/api/v1/lostfound/cases/${id}/sightings`,
    caseTimeline: (id: string) => `/api/v1/lostfound/cases/${id}/timeline`,
    caseMatches: (id: string) => `/api/v1/lostfound/cases/${id}/matches`,
    caseMatchesRun: (id: string) => `/api/v1/lostfound/cases/${id}/matches/run`,
    match: (id: string) => `/api/v1/lostfound/matches/${id}`,
    notificationRead: (id: string) => `/api/v1/lostfound/notifications/${id}/read`,
    pet: (id: string) => `/api/v1/lostfound/pets/${id}`,
    petPhotos: (id: string) => `/api/v1/lostfound/pets/${id}/photos`,
    publicCase: (token: string) => `/api/v1/lostfound/public/cases/${token}`,
    poster: (token: string) => `/api/v1/lostfound/public/cases/${token}/poster`,
  },
  admin: "/api/v1/admin",
  analytics: "/api/v1/analytics/overview",
} as const;
