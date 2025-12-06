import { useEffect, useRef } from 'react';
import { useScrollReveal } from '../hooks/useScrollReveal';

const overlaySignals = [
  {
    label: 'URL',
    value: 'https://vault.secure/login',
    style: { top: '10%', left: '6%' },
    className: 'sandbox-flow',
  },
  {
    label: 'HASH',
    value: 'b109f3bbb...1b',
    style: { bottom: '18%', right: '8%' },
    className: 'sandbox-hash',
  },
  {
    label: 'FILE',
    value: 'payload.tar.gz',
    style: { top: '32%', right: '15%' },
    className: 'sandbox-file',
  },
  {
    label: 'NODE',
    value: '172.16.10.24',
    style: { bottom: '28%', left: '12%' },
    className: 'sandbox-flow',
  },
];

const packetTrails = [
  { top: '20%', delay: '0s', duration: '8s' },
  { top: '45%', delay: '1.2s', duration: '6s' },
  { top: '65%', delay: '0.6s', duration: '7.5s' },
  { top: '80%', delay: '2s', duration: '5.5s' },
];

function CyberSandbox() {
  const containerRef = useScrollReveal();
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const particlesRef = useRef([]);
  const mouseRef = useRef({ x: 0, y: 0, active: false });
  const ratioRef = useRef(window.devicePixelRatio || 1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const createParticles = () => {
      const width = canvas.width / ratioRef.current;
      const height = canvas.height / ratioRef.current;
      const count = window.innerWidth < 768 ? 55 : 95;
      particlesRef.current = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4,
        radius: Math.random() * 2 + 1,
      }));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      ratioRef.current = ratio;
      canvas.width = rect.width * ratio;
      canvas.height = rect.height * ratio;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(ratio, ratio);
      createParticles();
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const particles = particlesRef.current;
      const width = canvas.width / ratioRef.current;
      const height = canvas.height / ratioRef.current;
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.x += p.vx + (mouseRef.current.active ? (mouseRef.current.x - p.x) * 0.0008 : 0);
        p.y += p.vy + (mouseRef.current.active ? (mouseRef.current.y - p.y) * 0.0008 : 0);

        if (p.x <= 0 || p.x >= width) p.vx *= -1;
        if (p.y <= 0 || p.y >= height) p.vy *= -1;

        ctx.beginPath();
        ctx.fillStyle = 'rgba(45, 212, 191, 0.8)';
        ctx.shadowColor = 'rgba(45, 212, 191, 0.7)';
        ctx.shadowBlur = 8;
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      for (let i = 0; i < particles.length; i += 1) {
        for (let j = i + 1; j < particles.length; j += 1) {
          const p1 = particles[i];
          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(99, 102, 241, ${1 - dist / 120})`;
            ctx.lineWidth = 1;
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      }

      if (mouseRef.current.active) {
        ctx.beginPath();
        const gradient = ctx.createRadialGradient(
          mouseRef.current.x,
          mouseRef.current.y,
          0,
          mouseRef.current.x,
          mouseRef.current.y,
          90,
        );
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.35)');
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');
        ctx.fillStyle = gradient;
        ctx.arc(mouseRef.current.x, mouseRef.current.y, 90, 0, Math.PI * 2);
        ctx.fill();
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleMouseMove = (event) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    mouseRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      active: true,
    };
  };

  const handleMouseLeave = () => {
    mouseRef.current.active = false;
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-950/80 shadow-neon-soft"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <canvas ref={canvasRef} className="h-[380px] w-full md:h-[520px]" />

      {/* Overlay elements */}
      <div className="pointer-events-none absolute inset-0">
        {/* Neon rule lines */}
        <div className="absolute left-0 right-0 top-12 h-px bg-gradient-to-r from-transparent via-neon-cyan/60 to-transparent" />
        <div className="absolute left-0 right-0 bottom-12 h-px bg-gradient-to-r from-transparent via-neon-purple/50 to-transparent" />

        {overlaySignals.map((signal) => (
          <div
            key={signal.label}
            style={signal.style}
            className={`sandbox-chip ${signal.className}`}
          >
            <span>{signal.label}</span>
            <span>{signal.value}</span>
          </div>
        ))}

        {packetTrails.map((packet, index) => (
          <span
            // eslint-disable-next-line react/no-array-index-key
            key={`packet-${index}`}
            className="sandbox-packet"
            style={{
              top: packet.top,
              animationDelay: packet.delay,
              '--packet-duration': packet.duration,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function FeaturesHighlight() {
  const ref = useScrollReveal();

  return (
    <section ref={ref} className="relative bg-slate-950 py-16 md:py-20">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-700/70 to-transparent" />

      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 md:px-6">
        <div className="max-w-3xl">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-50 md:text-3xl">
            Cybersecurity visual sandbox
          </h2>
          <p className="mt-3 text-sm text-slate-300/85 md:text-base">
            A full-width interactive playground where your cursor manipulates a neon cyber
            environment: glowing particles, connecting nodes, flowing URLs, pulsing hashes, and
            glitching file artifacts.
          </p>
        </div>

        <CyberSandbox />

      </div>
    </section>
  );
}
