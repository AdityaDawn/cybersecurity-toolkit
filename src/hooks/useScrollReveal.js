import { useEffect, useRef } from 'react';

// Small hook to add `.visible` when section enters viewport
export function useScrollReveal(config = {}) {
  const { delay = 0, ...observerOptions } = config;
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof window === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.2,
        ...observerOptions,
      }
    );

    node.style.setProperty('--sr-delay', `${delay}ms`);
    node.style.transitionDelay = `${delay}ms`;
    node.classList.add('scroll-fade-up');
    observer.observe(node);

    return () => observer.disconnect();
  }, [delay, observerOptions]);

  return ref;
}
