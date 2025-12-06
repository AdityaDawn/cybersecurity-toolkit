import { useScrollReveal } from '../hooks/useScrollReveal';
import { useAuth } from '../contexts/AuthContext';

export function Hero() {
  const ref = useScrollReveal();
  const { isAuthenticated } = useAuth();

  return (
    <section
      ref={ref}
      className="relative overflow-hidden pt-24 pb-20 md:pt-28 md:pb-28"
    >
      <div className="absolute inset-0 bg-slate-950" aria-hidden="true" />

      {/* Animated gradient blob layer */}
      <div
        className="pointer-events-none absolute inset-0 opacity-70 mix-blend-screen hero-gradient bg-[length:200%_200%] animate-gradient-x"
        aria-hidden="true"
      />

      {/* Grid + subtle glow overlay */}
      <div
        className="pointer-events-none absolute inset-0 hero-grid-overlay opacity-60"
        aria-hidden="true"
      />

      {/* Soft radial glows */}
      <div
        className="pointer-events-none absolute -left-32 top-16 h-72 w-72 rounded-full bg-neon-cyan/20 blur-3xl animate-pulse-soft"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-neon-purple/25 blur-3xl animate-pulse-soft"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-4 text-center md:px-6">
        <span className="mb-5 inline-flex items-center gap-3 rounded-full border border-neon-cyan/40 bg-slate-900/50 px-5 py-1.5 text-sm font-semibold uppercase tracking-[0.25em] text-neon-cyan shadow-neon-soft backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-neon-teal animate-pulse" />
          Real‑time Browser Toolkit
        </span>

        <h1 className="mt-4 bg-gradient-to-br from-slate-50 via-neon-cyan to-neon-purple bg-clip-text text-5xl font-semibold tracking-tight text-transparent sm:text-6xl md:text-7xl">
          Harden your browser.
          <span className="block text-slate-300/90">One tool at a time.</span>
        </h1>

        <p className="mt-6 max-w-3xl text-base text-slate-200/85 md:text-lg">
          Run focused security checks directly in your browser: passwords, URLs, files,
          network intel, and email analysis. No installs. No data leaves your session.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-5">
          {!isAuthenticated && (
            <a href="/signup" className="btn-primary text-base">
              Sign up
            </a>
          )}
          <button className="btn-secondary text-base">
            View GitHub Repo
          </button>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-300/85 md:text-base">
          <div className="inline-flex items-center gap-3 rounded-full border border-slate-800/80 bg-slate-950/60 px-4 py-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Client‑side only
          </div>
          <div className="inline-flex items-center gap-3 rounded-full border border-slate-800/80 bg-slate-950/60 px-4 py-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            Open‑source & extensible
          </div>
          <div className="inline-flex items-center gap-3 rounded-full border border-slate-800/80 bg-slate-950/60 px-4 py-1.5">
            <span className="h-2 w-2 rounded-full bg-fuchsia-400" />
            Built for security engineers
          </div>
        </div>
      </div>
    </section>
  );
}
