import Link from "next/link";
import { fetchApi, type LostFoundCase } from "@/lib/api";
import { LOST_FOUND_STATUS_LABELS, LOST_FOUND_TYPES } from "@city-pet/shared";

export const dynamic = "force-dynamic";

const TYPE_STYLES: Record<string, string> = {
  lost: "bg-red-900/50 text-red-300",
  found: "bg-green-900/50 text-green-300",
  rescue: "bg-amber-900/50 text-amber-300",
};

async function getCases(type?: string, status?: string): Promise<LostFoundCase[]> {
  const params = new URLSearchParams();
  if (type) params.set("case_type", type);
  if (status === "active") params.set("active_only", "true");
  if (status === "recovered") params.set("status", "recovered");
  const query = params.toString();
  try {
    return await fetchApi<LostFoundCase[]>(`/api/v1/lostfound/cases${query ? `?${query}` : ""}`);
  } catch {
    return [];
  }
}

function href(type?: string, status?: string): string {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (status) params.set("status", status);
  const q = params.toString();
  return `/cases${q ? `?${q}` : ""}`;
}

const STATUS_FILTERS = [
  { value: undefined, label: "Todos" },
  { value: "active", label: "Activos" },
  { value: "recovered", label: "Recuperados" },
] as const;

export default async function CasesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string }>;
}) {
  const { type, status } = await searchParams;
  const cases = await getCases(type, status);

  return (
    <div className="min-h-screen bg-slate-900">
      <header className="border-b border-slate-700 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-slate-400 hover:text-white text-sm">
            ← Inicio
          </Link>
          <h1 className="text-xl font-bold text-teal-400">Perdidos y Encontrados</h1>
        </div>
        <Link href="/dashboard" className="text-sm text-slate-400 hover:text-white">
          Dashboard
        </Link>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <nav className="flex flex-wrap gap-2 mb-4">
          <Link
            href={href(undefined, status)}
            className={`px-4 py-2 rounded-lg text-sm border ${
              !type ? "bg-teal-600 border-teal-500 text-white" : "border-slate-700 text-slate-300"
            }`}
          >
            Todos
          </Link>
          {LOST_FOUND_TYPES.map((t) => (
            <Link
              key={t.value}
              href={href(t.value, status)}
              className={`px-4 py-2 rounded-lg text-sm border ${
                type === t.value
                  ? "bg-teal-600 border-teal-500 text-white"
                  : "border-slate-700 text-slate-300"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <nav className="flex flex-wrap gap-2 mb-8">
          {STATUS_FILTERS.map((s) => (
            <Link
              key={s.label}
              href={href(type, s.value)}
              className={`px-4 py-2 rounded-lg text-sm border ${
                status === s.value
                  ? "bg-teal-600 border-teal-500 text-white"
                  : "border-slate-700 text-slate-300"
              }`}
            >
              {s.label}
            </Link>
          ))}
        </nav>

        {cases.length === 0 ? (
          <p className="text-slate-500 text-sm">
            No hay casos publicados o la API no está disponible.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cases.map((c) => (
              <Link
                key={c.id}
                href={`/cases/${c.public_token}`}
                className="rounded-xl bg-slate-800 border border-slate-700 overflow-hidden hover:border-teal-600/60 transition"
              >
                {c.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.photo_url} alt={c.title} className="h-40 w-full object-cover" />
                ) : (
                  <div className="h-40 w-full flex items-center justify-center text-4xl bg-slate-700/40">
                    🐾
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`text-xs px-2 py-0.5 rounded ${
                        TYPE_STYLES[c.case_type] ?? "bg-slate-700 text-slate-300"
                      }`}
                    >
                      {LOST_FOUND_TYPES.find((t) => t.value === c.case_type)?.label ?? c.case_type}
                    </span>
                    <span className="text-xs text-slate-400">
                      {LOST_FOUND_STATUS_LABELS[c.status] ?? c.status}
                    </span>
                  </div>
                  <h2 className="font-semibold">{c.title}</h2>
                  <p className="text-sm text-slate-400 line-clamp-2 mt-1">{c.description}</p>
                  <p className="text-xs text-slate-500 mt-2">
                    {c.species ? `Especie: ${c.species} · ` : ""}Zona {c.latitude.toFixed(3)},{" "}
                    {c.longitude.toFixed(3)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
