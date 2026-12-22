import Link from "next/link";
import { APP_NAME, APP_TAGLINE } from "@city-pet/shared";

const features = [
  {
    title: "Mapa Pet-Friendly",
    description: "Descubre negocios verificados, parques y puntos de interés cerca de ti.",
    icon: "🗺️",
  },
  {
    title: "Comunidad Activa",
    description: "Feed social, campañas de impacto y reportes de animales en situación de riesgo.",
    icon: "🐾",
  },
  {
    title: "Negocios Aliados",
    description: "Red de establecimientos certificados con insignias y reputación medible.",
    icon: "🏪",
  },
  {
    title: "Impacto Medible",
    description: "Sigue el impacto real del ecosistema con analítica y trazabilidad.",
    icon: "📊",
  },
];

const pillars = [
  "Negocios Aliados verificados",
  "Comunidad y campañas",
  "Mapa interactivo",
  "Sistema de reputación",
  "Dashboard operativo",
  "Analítica básica",
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-700/50 backdrop-blur sticky top-0 z-50 bg-slate-900/80">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🐕</span>
            <span className="font-bold text-xl text-teal-400">{APP_NAME}</span>
          </div>
          <nav className="flex items-center gap-6 text-sm text-slate-300">
            <a href="#features" className="hover:text-white transition">Funciones</a>
            <a href="#mvp" className="hover:text-white transition">MVP</a>
            <Link href="/cases" className="hover:text-white transition">Perdidos</Link>
            <Link href="/dashboard" className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-medium transition">
              Dashboard
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-teal-900/30 via-slate-900 to-amber-900/20" />
        <div className="relative max-w-6xl mx-auto px-6 py-24 md:py-32">
          <p className="text-teal-400 font-medium mb-4">Argnix Smart Pet City Ecosystem</p>
          <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
            Infraestructura inteligente para el{" "}
            <span className="text-teal-400">bienestar animal urbano</span>
          </h1>
          <p className="text-lg text-slate-300 max-w-2xl mb-8">
            {APP_NAME} conecta negocios pet-friendly, comunidad activa y tecnología para generar
            impacto social medible. {APP_TAGLINE}.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              href="/dashboard"
              className="px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 font-semibold transition"
            >
              Ver Dashboard MVP
            </Link>
            <a
              href="#features"
              className="px-6 py-3 rounded-xl border border-slate-600 hover:border-slate-400 transition"
            >
              Conocer más
            </a>
          </div>
        </div>
      </section>

      <section id="features" className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold mb-12 text-center">Propuesta de valor</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50 hover:border-teal-600/50 transition"
            >
              <span className="text-3xl mb-4 block">{f.icon}</span>
              <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
              <p className="text-slate-400 text-sm">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="mvp" className="bg-slate-800/30 py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold mb-4 text-center">Pilares del MVP</h2>
          <p className="text-slate-400 text-center mb-12 max-w-xl mx-auto">
            Validación de una red pet-friendly inteligente según el documento base v1.0
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pillars.map((p) => (
              <div
                key={p}
                className="flex items-center gap-3 px-5 py-4 rounded-xl bg-slate-800 border border-slate-700"
              >
                <span className="text-teal-400">✓</span>
                <span>{p}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <blockquote className="text-xl md:text-2xl text-slate-300 italic max-w-3xl mx-auto">
          &ldquo;City Pet no comienza como una fundación. Comienza como infraestructura.&rdquo;
        </blockquote>
        <p className="mt-6 text-slate-500">Tecnología, empresa y propósito social — Argnix</p>
      </section>

      <footer className="border-t border-slate-800 py-8 text-center text-slate-500 text-sm">
        <p>{APP_NAME} by Argnix — v1.0 MVP — Documento confidencial</p>
      </footer>
    </div>
  );
}
