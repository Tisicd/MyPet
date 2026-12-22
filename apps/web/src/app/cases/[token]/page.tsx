import Link from "next/link";
import { API_URL, fetchApi, type LostFoundCase } from "@/lib/api";
import { LOST_FOUND_STATUS_LABELS, LOST_FOUND_TYPES } from "@city-pet/shared";

export const dynamic = "force-dynamic";

const TYPE_STYLES: Record<string, string> = {
  lost: "bg-red-900/60 text-red-200",
  found: "bg-green-900/60 text-green-200",
  rescue: "bg-amber-900/60 text-amber-200",
};

async function getCase(token: string): Promise<LostFoundCase | null> {
  try {
    return await fetchApi<LostFoundCase>(`/api/v1/lostfound/public/cases/${token}`);
  } catch {
    return null;
  }
}

export default async function PublicCasePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const c = await getCase(token);

  if (!c) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-slate-300">Este caso no existe o ya no está disponible.</p>
        <Link href="/cases" className="text-teal-400 hover:underline">
          Ver todos los casos
        </Link>
      </div>
    );
  }

  const label = LOST_FOUND_TYPES.find((t) => t.value === c.case_type)?.label ?? c.case_type;
  const osmUrl = `https://www.openstreetmap.org/?mlat=${c.latitude}&mlon=${c.longitude}#map=15/${c.latitude}/${c.longitude}`;

  return (
    <div className="min-h-screen bg-slate-900">
      <header className="border-b border-slate-700 px-6 py-4">
        <Link href="/cases" className="text-slate-400 hover:text-white text-sm">
          ← Casos
        </Link>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8">
        <div className="rounded-2xl bg-slate-800 border border-slate-700 overflow-hidden">
          <div
            className={`px-6 py-4 text-center font-bold text-lg tracking-wide ${
              TYPE_STYLES[c.case_type] ?? "bg-slate-700 text-slate-200"
            }`}
          >
            {label?.toUpperCase()} · {LOST_FOUND_STATUS_LABELS[c.status] ?? c.status}
          </div>

          {c.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.photo_url} alt={c.title} className="w-full h-72 object-cover" />
          ) : (
            <div className="w-full h-56 flex items-center justify-center text-6xl bg-slate-700/40">
              🐾
            </div>
          )}

          <div className="p-6 space-y-4">
            <h1 className="text-2xl font-bold">{c.title}</h1>
            <p className="text-slate-300">{c.description}</p>

            <dl className="text-sm text-slate-400 space-y-1">
              {c.species ? (
                <div>
                  <span className="text-slate-500">Especie:</span> {c.species}
                </div>
              ) : null}
              {c.last_seen_at ? (
                <div>
                  <span className="text-slate-500">Visto:</span>{" "}
                  {new Date(c.last_seen_at).toLocaleString("es")}
                </div>
              ) : null}
              <div>
                <span className="text-slate-500">Zona aproximada:</span> {c.latitude.toFixed(3)},{" "}
                {c.longitude.toFixed(3)} (radio {c.search_radius_km} km)
              </div>
            </dl>

            {c.contact_name || c.contact_phone ? (
              <div className="rounded-xl bg-slate-900/60 border border-slate-700 p-4 text-sm">
                <p className="font-semibold text-teal-300 mb-1">Contacto</p>
                {c.contact_name ? <p>{c.contact_name}</p> : null}
                {c.contact_phone ? <p>{c.contact_phone}</p> : null}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`${API_URL}/api/v1/lostfound/public/cases/${token}/poster`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 font-medium"
              >
                Ver cartel / QR
              </a>
              <a
                href={osmUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-lg border border-slate-600 hover:border-slate-400"
              >
                Ver zona en el mapa
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
