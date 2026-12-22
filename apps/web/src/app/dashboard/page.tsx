import Link from "next/link";
import { fetchApi, type AnalyticsOverview, type Business } from "@/lib/api";
import { BADGE_LABELS } from "@city-pet/shared";

async function getData() {
  try {
    const [analytics, businesses] = await Promise.all([
      fetchApi<AnalyticsOverview>("/api/v1/analytics/overview"),
      fetchApi<Business[]>("/api/v1/businesses?verified_only=true"),
    ]);
    return { analytics, businesses, error: null };
  } catch {
    return {
      analytics: null,
      businesses: [] as Business[],
      error: "No se pudo conectar con la API. Ejecuta Docker y el backend.",
    };
  }
}

const statCards = [
  { key: "total_users", label: "Usuarios", icon: "👥" },
  { key: "total_businesses", label: "Negocios", icon: "🏪" },
  { key: "verified_businesses", label: "Verificados", icon: "✅" },
  { key: "total_posts", label: "Publicaciones", icon: "💬" },
  { key: "active_campaigns", label: "Campañas activas", icon: "🎯" },
  { key: "open_reports", label: "Reportes abiertos", icon: "⚠️" },
  { key: "active_lost_found", label: "Casos activos", icon: "🔎" },
  { key: "recovered_lost_found", label: "Recuperados", icon: "🏡" },
  { key: "sightings", label: "Avistamientos", icon: "📍" },
] as const;

export default async function DashboardPage() {
  const { analytics, businesses, error } = await getData();

  return (
    <div className="min-h-screen bg-slate-900">
      <header className="border-b border-slate-700 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-slate-400 hover:text-white text-sm">
            ← Inicio
          </Link>
          <h1 className="text-xl font-bold text-teal-400">Dashboard Operativo</h1>
        </div>
        <Link
          href="/cases"
          className="text-sm text-teal-400 hover:text-teal-300 mr-4"
        >
          Perdidos y Encontrados →
        </Link>
        <span className="text-xs text-slate-500 bg-slate-800 px-3 py-1 rounded-full">MVP v1.0</span>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-amber-900/30 border border-amber-700 text-amber-200 text-sm">
            {error}
          </div>
        )}

        <section className="mb-10">
          <h2 className="text-lg font-semibold mb-4 text-slate-300">Analítica general</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {statCards.map(({ key, label, icon }) => (
              <div
                key={key}
                className="p-4 rounded-xl bg-slate-800 border border-slate-700"
              >
                <span className="text-2xl">{icon}</span>
                <p className="text-2xl font-bold mt-2">
                  {analytics ? analytics[key] : "—"}
                </p>
                <p className="text-xs text-slate-400">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-4 text-slate-300">Negocios aliados verificados</h2>
          {businesses.length === 0 ? (
            <p className="text-slate-500 text-sm">Sin negocios o API no disponible. Ejecuta el seed de datos.</p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {businesses.map((b) => (
                <div
                  key={b.id}
                  className="p-5 rounded-xl bg-slate-800 border border-slate-700"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold">{b.name}</h3>
                    <span className="text-xs bg-teal-900/50 text-teal-300 px-2 py-0.5 rounded">
                      {BADGE_LABELS[b.badge_level] ?? b.badge_level}
                    </span>
                  </div>
                  <p className="text-sm text-slate-400 mb-3 line-clamp-2">{b.description}</p>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="capitalize">{b.category}</span>
                    <span>★ {b.rating} ({b.review_count})</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2">{b.address}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
