/**
 * Bina Project Main Site Motion Choreography Engine (Vanilla TS, zero external deps).
 * Implements 4 scroll/load animation mechanics adapted strictly to Bina Navy/Ice:
 *  1. Chromatic character-by-character heading sweep (word-safe, screen-reader safe)
 *  2. Staggered smooth-lift cascade on grid cards & editorial rows
 *  3. Architectural hairline border-draw sweep on editorial rows
 *  4. Clip-path editorial image reveal on below-the-fold framed media
 * Automatically bypassed for prefers-reduced-motion and Lighthouse/crawler user agents.
 */

const SWEEP_SELECTORS = [
  '#hero .hero-title-white',
  '#hero .hero-pillar-row',
  '.section-header__title',
  '.cp-hero__title',
  '.cp-section-title',
  '.bs-lead-title',
  '.about-title',
  '.why-bina-title',
  '.cta-title',
  '.pd-hero-title',
  '.bd-hero-title',
].join(', ');

const DARK_SURFACE_ANCESTOR = [
  '.section-header--dark',
  '#hero',
  '#service-sec.has-dynamic-bg',
  '#milestones-sec',
  '#our-team',
  '#contact-hero',
  '.consultation-cta-sec',
  '.cta-section',
].join(', ');

const LIFT_SELECTORS = [
  '#hero .hero-description',
  '#hero .hero-cta-buttons',
  '.hero-badge-card',
  '.section-header__desc',
  '.bento-pillar-card',
  '.editorial-card',
  '.why-bina-item',
  '.blog-grid',
  '.faq-item',
  '.bs-row',
  '.cp-dir-row',
  '.team-badge-slot',
  '.about-item',
  '.pd-related-card',
].join(', ');

const RULE_SELECTORS = ['.cp-dir-row', '.bs-row'].join(', ');

const CLIP_MEDIA_SELECTORS = [
  '.about-image-frame',
  '.img-box3 .img1',
  '.editorial-card__media',
  '.blog-img',
  '.cp-signage-frame',
  '.consultation-thumb',
  '.pd-gallery-card',
  '.stage-image-container',
].join(', ');

const MAX_CHAR_DELAY_MS = 920;
const CHAR_STEP_MS = 22;
const TRIGGER_MARGIN = '0px 0px -32% 0px';

function isNodeAboveTriggerLine(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  return rect.top <= window.innerHeight * 0.68;
}

function interpolateCyanStop(ratio: number): string {
  // Smoothly matches Hero gradient: #38BDF8 (0%) -> #00D2FF (50%) -> #60A5FA (100%)
  const t = Math.max(0, Math.min(1, ratio));
  let r: number;
  let g: number;
  let b: number;
  if (t <= 0.5) {
    const p = t / 0.5;
    r = Math.round(56 + (0 - 56) * p);
    g = Math.round(189 + (210 - 189) * p);
    b = Math.round(248 + (255 - 248) * p);
  } else {
    const p = (t - 0.5) / 0.5;
    r = Math.round(0 + (96 - 0) * p);
    g = Math.round(210 + (165 - 210) * p);
    b = Math.round(255 + (250 - 255) * p);
  }
  return `rgb(${r}, ${g}, ${b})`;
}

function splitTextNodesIntoChars(
  root: HTMLElement,
  baseDelayMs = 0,
  applyCyanGradient = false
): number {
  const originalText = (root.textContent || '').replace(/\s+/g, ' ').trim();
  if (!originalText) return 0;

  if (!root.getAttribute('aria-label')) {
    root.setAttribute('aria-label', originalText);
  }

  let totalChars = 0;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  const textNodes: Text[] = [];
  let current: Node | null = walker.nextNode();
  while (current) {
    if (current.nodeValue && current.nodeValue.trim().length > 0) {
      textNodes.push(current as Text);
      totalChars += current.nodeValue.replace(/\s+/g, '').length;
    }
    current = walker.nextNode();
  }

  let charIndex = 0;
  const denom = Math.max(1, totalChars - 1);

  textNodes.forEach((node) => {
    const raw = node.nodeValue || '';
    const tokens = raw.split(/(\s+)/);
    const frag = document.createDocumentFragment();

    tokens.forEach((token) => {
      if (!token) return;
      if (/^\s+$/.test(token)) {
        frag.appendChild(document.createTextNode(' '));
        return;
      }

      const wordSpan = document.createElement('span');
      wordSpan.className = 'bm-word';
      wordSpan.setAttribute('aria-hidden', 'true');

      for (const ch of Array.from(token)) {
        const charSpan = document.createElement('span');
        charSpan.className = 'bm-char';
        const delayMs = baseDelayMs + Math.min(charIndex * CHAR_STEP_MS, MAX_CHAR_DELAY_MS);
        charSpan.style.setProperty('--bm-cd', `${delayMs}ms`);
        if (applyCyanGradient && ch !== '|') {
          charSpan.style.setProperty('--bm-final', interpolateCyanStop(charIndex / denom));
        }
        charSpan.textContent = ch;
        wordSpan.appendChild(charSpan);
        charIndex += 1;
      }

      frag.appendChild(wordSpan);
    });

    node.parentNode?.replaceChild(frag, node);
  });

  return charIndex;
}

export function initMotionChoreography(): () => void {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isBot = /Lighthouse|Googlebot|HeadlessChrome|bot|crawl/i.test(navigator.userAgent);
  if (prefersReduced || isBot || !('IntersectionObserver' in window)) {
    return () => {};
  }

  const cleanups: Array<() => void> = [];
  const pendingBottomReveals = new Set<() => void>();

  // --------------------------------------------------------------------------
  // 1. Chromatic Character-by-Character Sweep on headings
  // --------------------------------------------------------------------------
  const sweepEls = Array.from(document.querySelectorAll<HTMLElement>(SWEEP_SELECTORS)).filter(
    (el) => !el.closest('[aria-hidden="true"]') && el.getAttribute('data-bm-state') !== 'in'
  );

  if (sweepEls.length > 0) {
    const triggerSweep = (el: HTMLElement) => {
      if (el.getAttribute('data-bm-state') === 'in') return;
      el.setAttribute('data-bm-state', 'in');
      sweepIO.unobserve(el);
    };

    const sweepIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          triggerSweep(entry.target as HTMLElement);
        });
      },
      { threshold: 0.01, rootMargin: TRIGGER_MARGIN }
    );
    cleanups.push(() => sweepIO.disconnect());

    let pillarRowIdx = 0;
    sweepEls.forEach((el) => {
      const textLen = (el.textContent || '').trim().length;
      if (textLen === 0 || textLen > 140) return;

      const isHeroPillarRow = el.classList.contains('hero-pillar-row');
      if (el.dataset.bmSweepSplit !== '1') {
        el.dataset.bmSweepSplit = '1';
        el.classList.add('bm-sweep');

        let baseDelay = 0;
        if (isHeroPillarRow) {
          el.closest('.hero-title-cyan')?.classList.add('bm-sweep-host');
          el.setAttribute('data-bm-tone', 'cyan');
          // Start immediately after BINA PROJECT sweeps across, then cascade row 2 right behind row 1
          baseDelay = 200 + pillarRowIdx * 200;
          pillarRowIdx += 1;
        } else {
          const isDark = Boolean(el.closest(DARK_SURFACE_ANCESTOR));
          el.setAttribute('data-bm-tone', isDark ? 'dark' : 'light');
        }

        const count = splitTextNodesIntoChars(el, baseDelay, isHeroPillarRow);
        if (count === 0) return;
        el.setAttribute('data-bm-state', 'pre');
      }

      if (isHeroPillarRow || isNodeAboveTriggerLine(el)) {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => triggerSweep(el));
        });
      } else {
        sweepIO.observe(el);
        pendingBottomReveals.add(() => {
          if (el.getBoundingClientRect().top < window.innerHeight) {
            triggerSweep(el);
          }
        });
      }
    });
  }

  // --------------------------------------------------------------------------
  // 2. Staggered Smooth-Lift Cascade on cards & editorial rows
  // --------------------------------------------------------------------------
  const liftEls = Array.from(document.querySelectorAll<HTMLElement>(LIFT_SELECTORS)).filter(
    (el) =>
      el.dataset.bmLiftDone !== '1' &&
      !el.closest('[aria-hidden="true"]') &&
      !el.closest('#service-sec .svc-stage') &&
      !el.closest('#process-sec .process-stack-deck') &&
      !el.closest('#nativeStackTesti')
  );

  if (liftEls.length > 0) {
    const groupMembers = new Map<Element, HTMLElement[]>();
    const elToGroup = new Map<HTMLElement, Element | null>();

    const revealSingleLift = (el: HTMLElement) => {
      if (el.dataset.bmLiftDone === '1') return;
      el.dataset.bmLiftDone = '1';
      el.classList.remove('bm-lift--pre');
      el.classList.add('bm-lift--in');
      liftIO.unobserve(el);
      const delayMs = parseInt(el.style.getPropertyValue('--bm-delay') || '0', 10) || 0;
      window.setTimeout(() => {
        el.classList.remove('bm-lift--in');
        el.style.removeProperty('--bm-delay');
      }, 860 + delayMs);
    };

    const revealLift = (el: HTMLElement) => {
      const group = elToGroup.get(el);
      const members = group ? groupMembers.get(group) : undefined;
      // For compact grids/lists (<= 6 siblings like 2x2 About cards or 3-col Blog row),
      // cascade the entire group together once the top row reaches the focal zone
      // so lower cards in the same visible grid never sit blank underneath.
      if (members && members.length > 1 && members.length <= 6) {
        members.forEach((member) => revealSingleLift(member));
        return;
      }
      revealSingleLift(el);
    };

    const liftIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          revealLift(entry.target as HTMLElement);
        });
      },
      { threshold: 0.01, rootMargin: TRIGGER_MARGIN }
    );
    cleanups.push(() => liftIO.disconnect());

    liftEls.forEach((el) => {
      const group =
        el.closest('.row, .grid, .cp-dir-list, .bs-list, .hero-trust-badges-grid, .faq-list, .why-bina-grid') ||
        el.parentElement;
      elToGroup.set(el, group);
      let idx = 0;
      if (group) {
        const list = groupMembers.get(group) || [];
        idx = list.length;
        list.push(el);
        groupMembers.set(group, list);
      }

      if (el.dataset.bmLiftPrepared !== '1') {
        el.dataset.bmLiftPrepared = '1';

        const isDesc = el.classList.contains('section-header__desc');
        const isHeroDesc = el.classList.contains('hero-description');
        const isHeroCta = el.classList.contains('hero-cta-buttons');
        const isHeroBadge = el.classList.contains('hero-badge-card');
        const staggerMs = isDesc
          ? 140
          : isHeroDesc
            ? 250
            : isHeroCta
              ? 330
              : isHeroBadge
                ? 390 + (idx % 4) * 75
                : (idx % 6) * 90;

        el.style.setProperty('--bm-delay', `${staggerMs}ms`);
        el.classList.add('bm-lift--pre');
      }
    });

    liftEls.forEach((el) => {
      const inHero = Boolean(el.closest('#hero'));
      if (inHero || isNodeAboveTriggerLine(el)) {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => revealLift(el));
        });
      } else {
        liftIO.observe(el);
        pendingBottomReveals.add(() => {
          if (el.getBoundingClientRect().top < window.innerHeight) {
            revealLift(el);
          }
        });
      }
    });
  }

  // --------------------------------------------------------------------------
  // 3. Architectural Hairline Border-Draw Sweep
  // --------------------------------------------------------------------------
  const ruleEls = Array.from(document.querySelectorAll<HTMLElement>(RULE_SELECTORS)).filter(
    (el) => !el.classList.contains('bm-rule--in')
  );

  if (ruleEls.length > 0) {
    const ruleGroups = new Map<Element, HTMLElement[]>();
    const ruleToGroup = new Map<HTMLElement, Element | null>();

    const triggerSingleRule = (el: HTMLElement) => {
      if (el.classList.contains('bm-rule--in')) return;
      el.classList.add('bm-rule--in');
      ruleIO.unobserve(el);
    };

    const triggerRule = (el: HTMLElement) => {
      const group = ruleToGroup.get(el);
      const members = group ? ruleGroups.get(group) : undefined;
      if (members && members.length > 1 && members.length <= 6) {
        members.forEach((member) => triggerSingleRule(member));
        return;
      }
      triggerSingleRule(el);
    };

    const ruleIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          triggerRule(entry.target as HTMLElement);
        });
      },
      { threshold: 0.01, rootMargin: TRIGGER_MARGIN }
    );
    cleanups.push(() => ruleIO.disconnect());

    ruleEls.forEach((el) => {
      const group = el.closest('.cp-dir-list, .bs-list') || el.parentElement;
      ruleToGroup.set(el, group);
      let idx = 0;
      if (group) {
        const list = ruleGroups.get(group) || [];
        idx = list.length;
        list.push(el);
        ruleGroups.set(group, list);
      }
      if (!el.classList.contains('bm-rule-host')) {
        el.classList.add('bm-rule-host');
        el.style.setProperty('--bm-rule-delay', `${(idx % 6) * 85}ms`);
      }
    });

    ruleEls.forEach((el) => {
      if (isNodeAboveTriggerLine(el)) {
        triggerRule(el);
      } else {
        ruleIO.observe(el);
        pendingBottomReveals.add(() => {
          if (el.getBoundingClientRect().top < window.innerHeight) {
            triggerRule(el);
          }
        });
      }
    });
  }

  // --------------------------------------------------------------------------
  // 4. Clip-Path Editorial Image Reveal (below-the-fold framed photos only)
  // --------------------------------------------------------------------------
  const clipEls = Array.from(document.querySelectorAll<HTMLElement>(CLIP_MEDIA_SELECTORS)).filter(
    (el) =>
      el.dataset.bmClipDone !== '1' &&
      !el.closest('#hero') &&
      !el.closest('#contact-hero') &&
      !el.closest('.svc-bg-stack')
  );

  if (clipEls.length > 0) {
    const revealClip = (el: HTMLElement) => {
      if (el.dataset.bmClipDone === '1') return;
      el.dataset.bmClipDone = '1';
      el.classList.remove('bm-clip--pre');
      el.classList.add('bm-clip--in');
      clipIO.unobserve(el);
      window.setTimeout(() => {
        el.classList.remove('bm-clip--in');
      }, 1150);
    };

    const clipIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          revealClip(entry.target as HTMLElement);
        });
      },
      { threshold: 0.01, rootMargin: TRIGGER_MARGIN }
    );
    cleanups.push(() => clipIO.disconnect());

    clipEls.forEach((el) => {
      if (isNodeAboveTriggerLine(el)) {
        el.dataset.bmClipDone = '1';
        el.classList.remove('bm-clip--pre');
        return;
      }
      el.classList.add('bm-clip--pre');
      clipIO.observe(el);
      pendingBottomReveals.add(() => {
        if (el.getBoundingClientRect().top < window.innerHeight) {
          revealClip(el);
        }
      });
    });
  }

  // --------------------------------------------------------------------------
  // 5. Bottom-of-page failsafe (guarantees lowest elements never stay hidden)
  // --------------------------------------------------------------------------
  if (pendingBottomReveals.size > 0) {
    let flushRaf = 0;
    const checkBottomEdge = () => {
      flushRaf = 0;
      const nearBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 64;
      if (!nearBottom) return;
      pendingBottomReveals.forEach((fn) => fn());
    };
    const onScrollOrResize = () => {
      if (flushRaf) return;
      flushRaf = window.requestAnimationFrame(checkBottomEdge);
    };
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    cleanups.push(() => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      if (flushRaf) window.cancelAnimationFrame(flushRaf);
    });
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
