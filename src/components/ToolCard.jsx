import { useScrollReveal } from '../hooks/useScrollReveal';
import { useAuth } from '../contexts/AuthContext';
import { authAPI } from '../utils/api';

export function ToolCard({ id, icon, name, description, tag, ctaLabel = 'Open Tool', delay = 0 }) {
  const ref = useScrollReveal({ delay });
  const { isAuthenticated } = useAuth();

  const handleToolClick = async () => {
    // Track tool usage if user is authenticated
    if (isAuthenticated) {
      try {
        await authAPI.trackToolUsage(id, 'Tool opened');
      } catch (error) {
        // Silently fail - don't interrupt user experience
        console.error('Failed to track tool usage:', error);
      }
    }
    // Note: Actual tool opening logic would go here
    // For now, we just track the usage
  };

  return (
    <article
      ref={ref}
      className="tool-card group flex flex-col justify-between bg-slate-950/40"
    >
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900/80 border border-slate-700/70 text-2xl shadow-inner shadow-slate-900/80 group-hover:border-neon-cyan/70 group-hover:text-neon-cyan transition-colors">
          <span aria-hidden="true">{icon}</span>
        </div>
        <div className="flex-1">
          <div className="mb-1 inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-neon-cyan/90">
            <span className="h-[2px] w-4 rounded-full bg-neon-cyan/80" />
            {tag}
          </div>
          <h3 className="text-lg font-semibold text-slate-50">
            {name}
          </h3>
          <p className="mt-2 text-xs text-slate-300/80 md:text-sm">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-slate-400/80">
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-3 py-1 border border-slate-700/80 group-hover:border-neon-blue/70">
          <span className="h-1 w-1 rounded-full bg-neon-blue" />
          Browser‑native check
        </span>
        <button 
          onClick={handleToolClick}
          className="btn-primary !px-4 !py-1.5 text-xs md:text-[0.75rem]"
        >
          {ctaLabel}
        </button>
      </div>
    </article>
  );
}
