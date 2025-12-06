export function Footer() {
  return (
    <footer className="relative border-t border-slate-800/80 bg-slate-950/95">
      <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-neon-cyan/40 to-transparent" />

      <div className="mx-auto flex w-full flex-col gap-6 px-4 py-8 text-sm text-slate-400/85 md:flex-row md:items-center md:justify-between md:px-10">
        <nav className="flex flex-wrap items-center gap-4 text-xs md:text-[0.8rem] md:self-start">
          <a
            href="https://github.com/"
            target="_blank"
            rel="noreferrer"
            className="hover:text-neon-cyan transition-colors"
          >
            GitHub
          </a>
          <a
            href="https://www.linkedin.com/"
            target="_blank"
            rel="noreferrer"
            className="hover:text-neon-cyan transition-colors"
          >
            LinkedIn
          </a>
          <a
            href="#"
            className="hover:text-neon-cyan transition-colors"
          >
            Project Overview
          </a>
        </nav>

        <div className="space-y-1 text-left md:text-right">
          <p className="text-xs font-semibold tracking-[0.22em] text-slate-500 uppercase">
            Cybersecurity Toolkit
          </p>
          <p className="text-xs md:text-[0.8rem]">
            Built for experimentation and education. Do not use on data you don&apos;t control.
          </p>
        </div>
      </div>
    </footer>
  );
}
