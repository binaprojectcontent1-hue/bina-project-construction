/**
 * Lightweight Vanilla TS engine for Bina Project's Liquid Glass optical layer:
 * 1) Desktop fine-pointer cursor glare (--gx, --gy, --glare-opacity)
 * 2) Passive rAF scroll parallax (--mesh-y) on visible ambient Bina Navy sections
 * Zero idle animation loops and full prefers-reduced-motion compliance.
 */

const GLARE_SELECTORS = [
  '.liquid-glare',
  '.editorial-card',
  '.blog-grid',
  '.bento-pillar-card',
  '.stack-card-inner',
  '.contact-bento-card',
  '.svc-card__inner',
  '.ledger-lead',
  '.ledger-cell--link',
].join(', ');

const DARK_GLARE_SELECTOR = '.bento-pillar-card, .ledger-lead, .ledger-cell--link, .milestones-bp-canvas, .liquid-glare-dark';

const AMBIENT_SELECTORS = [
  '.bina-ambient-light',
  '.bina-ambient-dark',
  '#about-sec',
  '#why-bina-sec',
  '#process-sec',
  '#faq-sec',
  '#milestones-sec',
  '.contact-bento-section',
  '.contact-map-section',
].join(', ');

export function initLiquidGlassEngine(): () => void {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cleanups: Array<() => void> = [];

  if (prefersReduced) {
    return () => {};
  }

  // 1. Cursor glare on desktop fine-pointer devices only
  if (finePointer) {
    const glareNodes = Array.from(document.querySelectorAll<HTMLElement>(GLARE_SELECTORS));
    glareNodes.forEach((el) => {
      el.classList.add('liquid-glare');
      if (el.matches(DARK_GLARE_SELECTOR)) {
        el.classList.add('liquid-glare-dark');
      }

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        el.style.setProperty('--gx', `${x.toFixed(1)}%`);
        el.style.setProperty('--gy', `${y.toFixed(1)}%`);
        el.style.setProperty('--glare-opacity', '1');
      };

      const onLeave = () => {
        el.style.setProperty('--glare-opacity', '0');
      };

      el.addEventListener('pointermove', onMove, { passive: true });
      el.addEventListener('pointerleave', onLeave, { passive: true });
      cleanups.push(() => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
        el.style.removeProperty('--glare-opacity');
      });
    });
  }

  // 2. Passive rAF scroll parallax for ambient Bina Navy refraction meshes
  const ambientNodes = Array.from(document.querySelectorAll<HTMLElement>(AMBIENT_SELECTORS));
  if (ambientNodes.length > 0) {
    const visible = new Set<HTMLElement>();
    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const vh = window.innerHeight || 900;
      visible.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const total = vh + rect.height;
        const progress = total > 0 ? Math.max(0, Math.min(1, (vh - rect.top) / total)) : 0.5;
        const offset = (progress - 0.5) * 52;
        el.style.setProperty('--mesh-y', `${offset.toFixed(2)}px`);
      });
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateParallax);
    };

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const target = entry.target as HTMLElement;
            if (entry.isIntersecting) visible.add(target);
            else visible.delete(target);
          });
          scheduleUpdate();
        },
        { rootMargin: '120px 0px' }
      );
      ambientNodes.forEach((node) => io.observe(node));
      cleanups.push(() => io.disconnect());
    } else {
      ambientNodes.forEach((node) => visible.add(node));
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    scheduleUpdate();

    cleanups.push(() => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    });
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
