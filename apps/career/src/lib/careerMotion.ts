import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { StructureSceneController } from './structureScene';

gsap.registerPlugin(ScrollTrigger);

const STAGE_TARGETS = [0.16, 0.44, 0.72, 0.98];

function stageIndexFromProgress(progress: number): number {
  if (progress < 0.25) return 0;
  if (progress < 0.5) return 1;
  if (progress < 0.75) return 2;
  return 3;
}

export function initCareerMotion(): () => void {
  const mm = gsap.matchMedia();

  mm.add(
    {
      isDesktop: '(min-width: 1024px)',
      isMobile: '(max-width: 1023px)',
      reduceMotion: '(prefers-reduced-motion: reduce)',
      finePointer: '(hover: hover) and (pointer: fine)',
    },
    (context) => {
      const { isDesktop, reduceMotion, finePointer } = context.conditions ?? {};
      const cleanups: Array<() => void> = [];

      // 1. Reading scroll progress hairline (#scroll-progress-bar)
      const progressBar = document.getElementById('scroll-progress-bar');
      if (progressBar && !reduceMotion) {
        gsap.set(progressBar, { scaleX: 0 });
        gsap.to(progressBar, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.2,
          },
        });
      } else if (progressBar) {
        gsap.set(progressBar, { scaleX: 0 });
      }

      // 2. Subtle reveal animations on [data-reveal] (always stays visible under reduced motion)
      const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
      if (!reduceMotion && revealEls.length > 0) {
        revealEls.forEach((el) => {
          const delay = Number(el.dataset.revealDelay || 0);
          gsap.from(el, {
            y: 20,
            opacity: 0,
            duration: 0.6,
            delay,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          });
        });
      }

      // 3. Recruitment Flow SVG path draw (real 4-stage flow from FAQ)
      const flowRoot = document.getElementById('recruitment-flow');
      if (flowRoot) {
        const flowLines = Array.from(flowRoot.querySelectorAll<SVGLineElement>('[data-flow-line]'));
        const flowSteps = Array.from(flowRoot.querySelectorAll<HTMLElement>('[data-flow-step]'));

        const setFlowSteps = (p: number) => {
          const thresholds = [0, 0.28, 0.6, 0.88];
          flowSteps.forEach((stepEl, i) => {
            stepEl.setAttribute('data-reached', p >= thresholds[i] ? 'true' : 'false');
          });
        };

        if (reduceMotion) {
          flowLines.forEach((line) => {
            line.style.strokeDasharray = 'none';
            line.style.strokeDashoffset = '0';
          });
          setFlowSteps(1);
        } else {
          flowLines.forEach((line) => {
            const len = typeof line.getTotalLength === 'function' ? line.getTotalLength() : 1000;
            line.style.strokeDasharray = `${len}`;
            line.style.strokeDashoffset = `${len}`;
          });

          const flowState = { p: 0 };
          gsap.to(flowState, {
            p: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: flowRoot,
              start: 'top 80%',
              end: 'bottom 58%',
              scrub: 0.4,
            },
            onUpdate: () => {
              flowLines.forEach((line) => {
                const len = typeof line.getTotalLength === 'function' ? line.getTotalLength() : 1000;
                line.style.strokeDashoffset = `${len * (1 - flowState.p)}`;
              });
              setFlowSteps(flowState.p);
            },
          });
        }
      }

      // 4. CultureSection (#budaya): Pinned Three.js 3D wireframe assembly (desktop) or isometric SVG (mobile/fallback/reduced)
      const budayaEl = document.getElementById('budaya');
      const stageEl = document.getElementById('structure-stage');
      const webglMount = document.getElementById('structure-webgl-mount');
      const stageCode = document.getElementById('structure-stage-code');
      const stageName = document.getElementById('structure-stage-name');
      const stageFill = document.getElementById('structure-progress-fill');
      const dragHint = document.getElementById('structure-drag-hint');
      const stageBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-stage-btn]'));
      const isoStages = Array.from(document.querySelectorAll<SVGGElement>('[data-iso-stage]'));

      if (budayaEl && stageEl) {
        let controller: StructureSceneController | null = null;
        let currentProgress = reduceMotion ? 1 : 0.16;
        let destroyed = false;
        let loadingThree = false;
        let pinnedTrigger: ScrollTrigger | null = null;

        const updateUiForProgress = (p: number, forcedStage?: number) => {
          currentProgress = Math.max(0, Math.min(1, p));
          const activeIdx = forcedStage ?? stageIndexFromProgress(currentProgress);

          if (stageFill) {
            stageFill.style.transform = `scaleX(${Math.max(0.08, currentProgress)})`;
          }
          if (stageCode) {
            stageCode.textContent = `0${activeIdx + 1} / 04`;
          }
          const btn = stageBtns[activeIdx];
          if (stageName && btn) {
            stageName.textContent = btn.dataset.stageLabel || '';
          }

          stageBtns.forEach((b, i) => {
            const active = i === activeIdx;
            b.setAttribute('data-active', active ? 'true' : 'false');
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });

          isoStages.forEach((g, i) => {
            g.setAttribute('data-revealed', reduceMotion || i <= activeIdx ? 'true' : 'false');
          });

          controller?.setProgress(currentProgress);
        };

        const activateSvgFallback = () => {
          stageEl.setAttribute('data-stage-mode', 'svg');
          if (dragHint) dragHint.style.display = 'none';
          if (controller) {
            controller.destroy();
            controller = null;
          }
          updateUiForProgress(currentProgress);
        };

        // Initial state
        if (reduceMotion) {
          stageEl.setAttribute('data-stage-mode', 'svg');
          if (dragHint) dragHint.style.display = 'none';
          updateUiForProgress(1, 0);
        } else {
          updateUiForProgress(0.16, 0);
        }

        // Desktop: pinned ScrollTrigger + lazy Three.js module
        if (isDesktop && !reduceMotion) {
          pinnedTrigger = ScrollTrigger.create({
            trigger: budayaEl,
            start: 'top top',
            end: '+=240%',
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
            onUpdate: (self) => {
              updateUiForProgress(self.progress);
            },
          });

          if (webglMount && 'IntersectionObserver' in window) {
            const io = new IntersectionObserver(
              (entries) => {
                if (!entries.some((e) => e.isIntersecting) || loadingThree || controller || destroyed) return;
                loadingThree = true;
                io.disconnect();

                import('./structureScene')
                  .then(({ mountStructureScene }) => {
                    if (destroyed || !webglMount) return;
                    const mounted = mountStructureScene(webglMount, {
                      initialProgress: currentProgress,
                      onFallback: activateSvgFallback,
                    });
                    if (mounted) {
                      controller = mounted;
                      stageEl.setAttribute('data-stage-mode', 'webgl');
                      controller.setProgress(currentProgress);
                    } else {
                      activateSvgFallback();
                    }
                  })
                  .catch(() => {
                    activateSvgFallback();
                  });
              },
              { rootMargin: '400px 0px' }
            );
            io.observe(budayaEl);
            cleanups.push(() => io.disconnect());
          }
        } else if (!reduceMotion) {
          // Mobile / tablet (< 1024px): unpinned light scroll scrub for isometric SVG
          if (dragHint) dragHint.style.display = 'none';
          ScrollTrigger.create({
            trigger: budayaEl,
            start: 'top 75%',
            end: 'bottom 45%',
            scrub: 0.3,
            onUpdate: (self) => {
              updateUiForProgress(self.progress);
            },
          });
        }

        // Interactive stage buttons (01..04)
        stageBtns.forEach((btn, idx) => {
          const onClick = () => {
            const targetProgress = STAGE_TARGETS[idx] ?? 1;
            if (pinnedTrigger && isDesktop && !reduceMotion) {
              const targetY = pinnedTrigger.start + (pinnedTrigger.end - pinnedTrigger.start) * targetProgress;
              window.scrollTo({ top: targetY, behavior: 'smooth' });
            } else {
              updateUiForProgress(targetProgress, idx);
            }
          };
          btn.addEventListener('click', onClick);
          cleanups.push(() => btn.removeEventListener('click', onClick));
        });

        cleanups.push(() => {
          destroyed = true;
          controller?.destroy();
          controller = null;
        });
      }

      // 5. Subtle 3D CSS perspective tilt on JobCard & cursor-tracking liquid glare (desktop fine-pointer only)
      if (finePointer && !reduceMotion) {
        const cards = Array.from(document.querySelectorAll<HTMLElement>('.job-editorial-card'));
        cards.forEach((card) => {
          const onMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return;
            const rect = card.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width - 0.5;
            const py = (e.clientY - rect.top) / rect.height - 0.5;
            const rx = (-py * 4.5).toFixed(2);
            const ry = (px * 4.5).toFixed(2);
            card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-6px)`;
          };
          const onLeave = () => {
            card.style.transform = '';
          };
          card.addEventListener('pointermove', onMove);
          card.addEventListener('pointerleave', onLeave);
          cleanups.push(() => {
            card.removeEventListener('pointermove', onMove);
            card.removeEventListener('pointerleave', onLeave);
            card.style.transform = '';
          });
        });

        const glareEls = Array.from(document.querySelectorAll<HTMLElement>('.liquid-glare'));
        glareEls.forEach((el) => {
          const onGlareMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return;
            const rect = el.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
            const y = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
            el.style.setProperty('--gx', `${x.toFixed(1)}%`);
            el.style.setProperty('--gy', `${y.toFixed(1)}%`);
            el.style.setProperty('--glare-opacity', '1');
          };
          const onGlareLeave = () => {
            el.style.setProperty('--glare-opacity', '0');
          };
          el.addEventListener('pointermove', onGlareMove);
          el.addEventListener('pointerleave', onGlareLeave);
          cleanups.push(() => {
            el.removeEventListener('pointermove', onGlareMove);
            el.removeEventListener('pointerleave', onGlareLeave);
            el.style.removeProperty('--glare-opacity');
          });
        });
      }

      // 6. Subtle scroll parallax on ambient Bina Navy refraction meshes (zero idle loops)
      if (!reduceMotion) {
        const ambientSections = Array.from(
          document.querySelectorAll<HTMLElement>('.bina-ambient-light, .bina-ambient-dark')
        );
        ambientSections.forEach((section) => {
          gsap.fromTo(
            section,
            { '--mesh-y': '-26px' },
            {
              '--mesh-y': '26px',
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        });
      }

      return () => {
        cleanups.forEach((fn) => fn());
      };
    }
  );

  return () => mm.revert();
}
