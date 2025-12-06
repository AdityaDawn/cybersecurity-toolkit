import { ToolCard } from './ToolCard';

const tools = [
  {
    id: 'password-checker',
    icon: '🔐',
    name: 'Password Breach Checker',
    tag: 'Credential Hygiene',
    description:
      'Instantly check whether passwords appear in known breach corpuses without sending the raw secret.',
  },
  {
    id: 'url-phishing',
    icon: '🌐',
    name: 'URL Phishing Detector',
    tag: 'Link Intel',
    description:
      'Spot look‑alike domains, unicode tricks, and redirect chains before users ever click.',
  },
  {
    id: 'file-malware',
    icon: '📁',
    name: 'File Malware Analyzer',
    tag: 'File Triage',
    description:
      'Surface suspicious file characteristics, metadata anomalies, and indicators of compromise.',
  },
  {
    id: 'network-info',
    icon: '📡',
    name: 'Network Info Viewer',
    tag: 'Recon',
    description:
      'Quickly see IP, ASN, geolocation, and DNS details to validate your environment.',
  },
  {
    id: 'email-analyzer',
    icon: '📧',
    name: 'Email Phishing Analyzer',
    tag: 'Inbox Defense',
    description:
      'Inspect headers, links, and language signals to catch social‑engineering attempts.',
  },
];

export function ToolsOverview() {
  return (
    <section className="relative border-y border-slate-800/80 bg-slate-950/70 py-16 md:py-20">
      <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-neon-cyan/50 to-transparent" />
      <div className="absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-neon-purple/40 to-transparent" />

      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 md:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-50 md:text-3xl">
            Operational tools tuned for security workflows
          </h2>
          <p className="mt-3 text-sm text-slate-300/85 md:text-base">
            Each module is designed to test or detect a vulnerability quickly—no dashboards, no noise, just focused analysis.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool, index) => (
            <ToolCard key={tool.id} id={tool.id} delay={index * 120} {...tool} />
          ))}
        </div>
      </div>
    </section>
  );
}
