import {
  blurIn,
  createCommandSearch,
  createDrawer,
  createLiquidGlass,
  createScrollArea,
  createStickyHeader,
  createTabs,
  EASE,
  gsap,
  press,
  registerMotion,
  slideIndicator,
  type CommandItem,
} from '@yewdiel21/motion-kit';
import { autoInit } from '@yewdiel21/motion-kit/auto';
import { defineElements } from '@yewdiel21/motion-kit/elements';
import { getTheme, initTheme, setMode, type ThemeMode } from '@yewdiel21/motion-kit/theme';
import { catalogueEntries, categories } from '../lib/catalogue';
import { PORTFOLIO_URL, releases } from '../lib/releases';

export type DocFramework = 'vanilla' | 'react';
const FW_STORAGE_KEY = 'mk-doc-framework';

export function getStoredFramework(): DocFramework {
  try {
    const raw = localStorage.getItem(FW_STORAGE_KEY);
    if (raw === 'react' || raw === 'vanilla') return raw;
  } catch {}
  return (document.documentElement.dataset.docFramework as DocFramework) || 'vanilla';
}

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

/**
 * Animated Dark <-> Light mode transition:
 * - Elastic press() on the trigger (the header's glass switch answers on its own)
 * - Circular clip-path reveal from the trigger coordinates via View Transitions API (with smooth CSS fade fallback)
 */
export function toggleColorModeWithTransition(
  origin?: HTMLElement | null,
  explicitMode?: ThemeMode,
): void {
  const modeBtn = document.querySelector<HTMLElement>('[data-mode-toggle]');
  const trigger = origin ?? modeBtn;
  if (trigger && trigger !== modeBtn) press(trigger);

  const currentResolved = getTheme().resolved;
  const nextMode: ThemeMode = explicitMode ?? (currentResolved === 'dark' ? 'light' : 'dark');
  const reduced =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as ViewTransitionDoc;
  const root = document.documentElement;

  if (!reduced && typeof doc.startViewTransition === 'function' && trigger) {
    const rect = trigger.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    root.dataset.mkThemeTransition = 'ripple';
    try {
      const vt = doc.startViewTransition(() => {
        setMode(nextMode);
      });
      vt.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${maxRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 520,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => {});
      vt.finished
        .finally(() => {
          delete root.dataset.mkThemeTransition;
        })
        .catch(() => {});
      return;
    } catch {
      delete root.dataset.mkThemeTransition;
    }
  }

  if (!reduced) {
    root.dataset.mkThemeTransition = 'fade';
    window.setTimeout(() => {
      delete root.dataset.mkThemeTransition;
    }, 360);
  }
  setMode(nextMode);
}

export function initDocsShell(): () => void {
  registerMotion();
  // The switch starts on the saved mode (the head script already applied it).
  const modeInput = document.querySelector<HTMLInputElement>('input[data-mode-toggle]');
  if (modeInput) modeInput.checked = document.documentElement.dataset.mkMode !== 'light';
  defineElements(['mk-select', 'mk-wheel-picker', 'mk-theme-picker']);
  initTheme({ default: 'oled', mode: 'dark' });

  const abort = new AbortController();
  const listen = { signal: abort.signal };
  const disposables: Array<{ destroy(): void }> = [];
  const disposeAuto = autoInit();
  disposables.push({ destroy: disposeAuto });

  // 0. Sticky Header -> Floating Pill on Scroll (Motion Kit createStickyHeader)
  const headerEl = document.querySelector<HTMLElement>('[data-docs-header]');
  if (headerEl) {
    const stickyHeader = createStickyHeader(headerEl, {
      expandedHeight: 60,
      compactHeight: 52,
      threshold: 8,
      range: 64,
      top: 0,
    });
    disposables.push(stickyHeader);
  }

  // 1. OS shortcut badge
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  for (const kbd of document.querySelectorAll<HTMLElement>('[data-shortcut-kbd]')) {
    if (isMac) kbd.textContent = '⌘K';
  }

  // 2. Version selector (<mk-select>)
  const versionSelect = document.querySelector<HTMLElement>('[data-version-select]');
  if (versionSelect) {
    versionSelect.addEventListener(
      'mk:change',
      event => {
        const value = (event as CustomEvent<{ value: string }>).detail?.value;
        if (!value) return;
        const slug = `v-${value.replace(/\./g, '-')}`;
        if (location.pathname.startsWith('/releases')) {
          const target = document.getElementById(slug);
          target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          history.replaceState(null, '', `#${slug}`);
        } else {
          location.href = `/releases/#${slug}`;
        }
      },
      listen,
    );
  }

  // 3. Color Mode Sync + Animated Toggle (dark <-> light)
  const syncColorScheme = () => {
    const state = getTheme();
    document.documentElement.style.colorScheme = state.resolved;
    for (const frame of document.querySelectorAll<HTMLIFrameElement>('iframe')) {
      try {
        frame.contentWindow?.postMessage({ type: 'mk-theme:sync', ...state }, '*');
      } catch {}
    }
  };
  syncColorScheme();
  document.addEventListener('mk:theme', syncColorScheme, listen);

  // A plain switch (native checkbox, on = dark): it flips at once and the page follows
  // with the circular reveal. It also follows changes from elsewhere (design page).
  if (modeInput) {
    modeInput.addEventListener(
      'change',
      () => toggleColorModeWithTransition(modeInput, modeInput.checked ? 'dark' : 'light'),
      listen,
    );
    document.addEventListener(
      'mk:theme',
      () => {
        const dark = getTheme().resolved === 'dark';
        if (modeInput.checked !== dark) modeInput.checked = dark;
      },
      listen,
    );
  }

  // 4. Gliding Hover Pill in Top Header Navigation ([data-docs-nav])
  const navEl = document.querySelector<HTMLElement>('[data-docs-nav]');
  const navPill = document.querySelector<HTMLElement>('[data-docs-nav-pill]');
  if (navEl && navPill) {
    const navLinks = [...navEl.querySelectorAll<HTMLElement>('[data-nav-link]')];
    const activeNavLink = () =>
      navLinks.find(link => link.getAttribute('aria-current') === 'page') ?? null;

    const moveNavPill = (target: HTMLElement | null, immediate = false) => {
      if (!target) {
        gsap.to(navPill, { opacity: 0, duration: immediate ? 0 : 0.2 });
        return;
      }
      gsap.to(navPill, { opacity: 1, duration: immediate ? 0 : 0.18 });
      slideIndicator(navPill, target, {
        duration: immediate ? 0 : 0.36,
        ease: EASE.swatch,
      });
    };

    moveNavPill(activeNavLink(), true);

    for (const link of navLinks) {
      link.addEventListener('pointerenter', () => moveNavPill(link, false), listen);
      link.addEventListener('focus', () => moveNavPill(link, false), listen);
      link.addEventListener('click', () => press(link), listen);
    }
    navEl.addEventListener('pointerleave', () => moveNavPill(activeNavLink(), false), listen);
    window.addEventListener('resize', () => moveNavPill(activeNavLink(), true), listen);
  }

  // 5. Framework switcher (Vanilla | React)
  const applyFramework = (fw: DocFramework, animate = false) => {
    document.documentElement.dataset.docFramework = fw;
    try {
      localStorage.setItem(FW_STORAGE_KEY, fw);
    } catch {}
    document.dispatchEvent(new CustomEvent('mk:doc-framework', { detail: { framework: fw } }));
    if (animate) {
      const targets = [...document.querySelectorAll<HTMLElement>(`[data-framework-only="${fw}"]`)].filter(
        el => el.offsetParent !== null,
      );
      if (targets.length) blurIn(targets.slice(0, 6), { stagger: 0.03 });
      window.dispatchEvent(new Event('resize'));
    }
  };

  const initialFw = getStoredFramework();
  applyFramework(initialFw, false);

  const fwHost = document.querySelector<HTMLElement>('[data-framework-switcher]');
  if (fwHost) {
    const fwButtons = [...fwHost.querySelectorAll<HTMLElement>('[data-framework-value]')];
    fwButtons.forEach(btn => {
      btn.setAttribute('aria-selected', String(btn.dataset.frameworkValue === initialFw));
    });
    const fwTabs = createTabs(fwHost, {
      onSelect: index => {
        const next = (fwButtons[index]?.dataset.frameworkValue as DocFramework) ?? 'vanilla';
        applyFramework(next, true);
      },
    });
    disposables.push(fwTabs);
    document.addEventListener(
      'mk:doc-framework',
      event => {
        const next = (event as CustomEvent<{ framework: DocFramework }>).detail.framework;
        const idx = fwButtons.findIndex(btn => btn.dataset.frameworkValue === next);
        if (idx >= 0 && fwTabs.index !== idx) fwTabs.select(idx);
      },
      listen,
    );
  }

  // 6. Left Sidebar ScrollArea + Gliding Hover Pill + active item centering
  const sidebarScroll = document.querySelector<HTMLElement>('[data-docs-sidebar-scroll]');
  if (sidebarScroll) {
    const scrollArea = createScrollArea(sidebarScroll, {
      axis: 'y',
      visibility: 'hover',
      fade: true,
      focusable: false,
    });
    disposables.push(scrollArea);
    // The sidebar keeps its place from page to page, and the current entry is always
    // in view: restore the last scroll, then centre the entry if it is off screen.
    // (Positions come from boxes: links sit in positioned groups, so offsetTop would be
    // relative to the group and the sidebar used to jump back to the top.)
    const viewport = sidebarScroll.querySelector<HTMLElement>('[data-mk-scroll-viewport]') ?? sidebarScroll;
    const SIDEBAR_KEY = 'mk-docs-sidebar-scroll';
    try {
      const saved = Number(sessionStorage.getItem(SIDEBAR_KEY));
      if (Number.isFinite(saved) && saved > 0) viewport.scrollTop = saved;
    } catch {}
    const activeLink = sidebarScroll.querySelector<HTMLElement>('.docs-sidebar__link[aria-current="page"]');
    if (activeLink) {
      const frame = viewport.getBoundingClientRect();
      const box = activeLink.getBoundingClientRect();
      if (box.top < frame.top + 24 || box.bottom > frame.bottom - 24) {
        viewport.scrollTop += box.top - frame.top - (frame.height - box.height) / 2;
      }
    }
    const saveSidebar = () => {
      try {
        sessionStorage.setItem(SIDEBAR_KEY, String(Math.round(viewport.scrollTop)));
      } catch {}
    };
    viewport.addEventListener('scroll', saveSidebar, { passive: true, signal: abort.signal });
    window.addEventListener('pagehide', saveSidebar, listen);

    const sidebarNav = sidebarScroll.querySelector<HTMLElement>('[data-sidebar-nav]');
    const sidebarPill = sidebarScroll.querySelector<HTMLElement>('[data-sidebar-hover-pill]');
    if (sidebarNav && sidebarPill) {
      // The hover pill follows the pointer with quickTo (retargets every event, no
      // restart lag). Its box is measured against the nav itself: links sit inside
      // positioned groups, so offsetTop would be relative to the group.
      // Hidden → it appears in place (no flight from the last row); visible → it glides.
      const glide = { duration: 0.2, ease: 'power3.out' };
      const to = {
        x: gsap.quickTo(sidebarPill, 'x', glide),
        y: gsap.quickTo(sidebarPill, 'y', glide),
        width: gsap.quickTo(sidebarPill, 'width', glide),
        height: gsap.quickTo(sidebarPill, 'height', glide),
      };
      let shown = false;
      const show = (link: HTMLElement) => {
        const nav = sidebarNav.getBoundingClientRect();
        const box = link.getBoundingClientRect();
        const target = { x: box.left - nav.left, y: box.top - nav.top, width: box.width, height: box.height };
        for (const key of Object.keys(to) as Array<keyof typeof to>) {
          if (shown) to[key](target[key]);
          else to[key](target[key], target[key]);
        }
        if (!shown) gsap.to(sidebarPill, { opacity: 1, duration: 0.12, ease: 'power2.out', overwrite: 'auto' });
        shown = true;
      };
      for (const link of sidebarNav.querySelectorAll<HTMLElement>('.docs-sidebar__link')) {
        link.addEventListener('pointerenter', () => show(link), listen);
        link.addEventListener('focus', () => show(link), listen);
        link.addEventListener('click', () => press(link), listen);
      }
      const hide = () => {
        shown = false;
        gsap.to(sidebarPill, { opacity: 0, duration: 0.18, ease: 'power2.out', overwrite: 'auto' });
      };
      sidebarNav.addEventListener('pointerleave', hide, listen);
      sidebarNav.addEventListener('focusout', (event) => {
        if (!sidebarNav.contains((event as FocusEvent).relatedTarget as Node | null)) hide();
      }, listen);
    }
  }

  // 7. Mobile Drawer
  const drawerEl = document.querySelector<HTMLDialogElement>('[data-docs-drawer]');
  const drawerBtn = document.querySelector<HTMLElement>('[data-docs-drawer-open]');
  if (drawerEl && drawerBtn) {
    const drawer = createDrawer(drawerEl, { side: 'left', triggers: false });
    disposables.push(drawer);
    drawerBtn.addEventListener(
      'click',
      () => {
        press(drawerBtn);
        drawer.open(drawerBtn);
      },
      listen,
    );
  }

  // 8. Global Command Search
  const paletteHost = document.querySelector<HTMLElement>('[data-global-palette-host]');
  const searchTrigger = document.querySelector<HTMLButtonElement>('[data-global-search-trigger]');
  const cataloguePaletteBtn = document.querySelector<HTMLButtonElement>('[data-catalogue] [data-palette]');

  if (paletteHost && searchTrigger) {
    // Small pill: a shallow, narrow rim. Its engine also gives the press.
    disposables.push(
      createLiquidGlass(searchTrigger, {
        thickness: 20,
        bezel: 12,
        ior: 1.7,
        blur: 0.4,
        specularOpacity: 0.75,
        specularSaturation: 3,
      }),
    );
    if (cataloguePaletteBtn) {
      searchTrigger.addEventListener(
        'click',
        event => {
          event.preventDefault();
          cataloguePaletteBtn.click();
        },
        listen,
      );
    } else {
      const catLabels = new Map(categories.map(cat => [cat.id, cat.label]));
      const items: CommandItem[] = [
        { id: 'page:home', label: 'Inicio · Presentación', group: 'Documentación', href: '/', keywords: ['home', 'landing', 'inicio'] },
        { id: 'page:all', label: `Todos los componentes (${catalogueEntries.length})`, group: 'Documentación', href: '/components/', keywords: ['catalogo', 'componentes'] },
        { id: 'page:guide', label: 'Guía Vanilla y React', group: 'Documentación', href: '/getting-started/', keywords: ['instalacion', 'cli', 'astro', 'nextjs'] },
        { id: 'page:design', label: 'Línea de diseño', group: 'Documentación', href: '/design/', keywords: ['tokens', 'oled', 'material', 'curvas'] },
        { id: 'page:releases', label: 'Versiones y Changelog', group: 'Documentación', href: '/releases/', keywords: ['version', 'notas', 'cambios'] },
        { id: 'page:portfolio', label: 'Portfolio de Yewdiel Medina ↗', group: 'Enlaces', href: PORTFOLIO_URL, keywords: ['autor', 'portfolio'] },
        ...catalogueEntries.map(entry => ({
          id: entry.name,
          label: entry.name,
          group: catLabels.get(entry.category) ?? 'Componentes',
          href: `/${entry.name}/`,
          keywords: [entry.description, entry.since],
        })),
        ...releases.slice(0, 6).map(rel => ({
          id: `rel:${rel.version}`,
          label: `v${rel.version} — ${rel.title}`,
          group: 'Versiones',
          href: `/releases/#v-${rel.version.replace(/\./g, '-')}`,
          keywords: [rel.summary],
        })),
      ];
      const palette = createCommandSearch(paletteHost, {
        items,
        shortcut: true,
        label: 'Buscar en Motion Kit',
        placeholder: 'Buscar componente, guía o versión…',
        emptyLabel: 'Sin resultados',
        onSelect: item => {
          if (item.href) location.href = item.href;
        },
      });
      disposables.push(palette);
      searchTrigger.addEventListener(
        'click',
        event => {
          event.preventDefault();
          palette.open(searchTrigger);
        },
        listen,
      );
    }
  }

  // 9. Right TOC Scroll-Spy + Animated Indicator Rail
  const tocLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')];
  const tocIndicator = document.querySelector<HTMLElement>('[data-toc-indicator]');
  if (tocLinks.length) {
    const syncTocIndicator = (activeLink: HTMLElement | undefined, immediate = false) => {
      if (!tocIndicator || !activeLink) return;
      gsap.to(tocIndicator, {
        y: activeLink.offsetTop,
        height: Math.max(16, activeLink.offsetHeight),
        opacity: 1,
        duration: immediate ? 0 : 0.32,
        ease: EASE.swatch,
        overwrite: true,
      });
    };

    const setActiveToc = (id: string, immediate = false) => {
      let current: HTMLAnchorElement | undefined;
      for (const link of tocLinks) {
        if (link.dataset.tocLink === id) {
          link.setAttribute('data-active', 'true');
          current = link;
        } else {
          link.removeAttribute('data-active');
        }
      }
      syncTocIndicator(current, immediate);
    };

    const firstActive = tocLinks.find(l => l.hasAttribute('data-active')) ?? tocLinks[0];
    if (firstActive?.dataset.tocLink) setActiveToc(firstActive.dataset.tocLink, true);

    for (const link of tocLinks) {
      link.addEventListener(
        'click',
        event => {
          press(link);
          const filter = link.dataset.tocFilter;
          if (filter) {
            const tabBtn = document.querySelector<HTMLButtonElement>(`[data-filters] [data-filter="${filter}"]`);
            if (tabBtn) {
              event.preventDefault();
              tabBtn.click();
              setActiveToc(link.dataset.tocLink!);
              document.getElementById('catalogue-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              return;
            }
          }
          if (link.dataset.tocLink) setActiveToc(link.dataset.tocLink);
        },
        listen,
      );
    }

    const targets = tocLinks
      .map(link => document.getElementById(link.dataset.tocLink!))
      .filter((el): el is HTMLElement => !!el);

    if (targets.length && typeof IntersectionObserver === 'function') {
      const spy = new IntersectionObserver(
        entries => {
          const visible = entries
            .filter(entry => entry.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible[0]?.target.id) setActiveToc(visible[0].target.id);
        },
        { rootMargin: '-80px 0px -65% 0px', threshold: [0, 1] },
      );
      targets.forEach(target => spy.observe(target));
      disposables.push({ destroy: () => spy.disconnect() });
    }
  }

  // 10. Home Presentation (Mouse-Reactive Dot Grid + Animate-UI Hero Choreography + Interactive Controls)
  const dotCanvas = document.querySelector<HTMLCanvasElement>('[data-dot-grid]');
  if (dotCanvas) {
    const ctx = dotCanvas.getContext('2d');
    const reduced =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (ctx) {
      interface DotPoint {
        hx: number;
        hy: number;
        ox: number;
        oy: number;
        vx: number;
        vy: number;
      }
      interface DotWave {
        x: number;
        y: number;
        r: number;
        strength: number;
      }

      const SPACING = 26;
      const BASE_RADIUS = 1.15;
      const HOVER_RADIUS = 165;
      let width = 0;
      let height = 0;
      let dpr = 1;
      let dots: DotPoint[] = [];
      let waves: DotWave[] = [];
      const pointer = { x: -9999, y: -9999, active: false };
      let dotRgb = '255, 255, 255';
      let rafId = 0;
      let time = 0;

      const parseColorToRgb = () => {
        const mode = getTheme().resolved;
        dotRgb = mode === 'light' ? '0, 0, 0' : '255, 255, 255';
      };

      const buildGrid = () => {
        const rect = dotCanvas.parentElement?.getBoundingClientRect();
        width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
        height = Math.max(480, Math.floor(rect?.height || window.innerHeight));
        dpr = Math.min(2, window.devicePixelRatio || 1);
        dotCanvas.width = Math.floor(width * dpr);
        dotCanvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const cols = Math.ceil(width / SPACING) + 1;
        const rows = Math.ceil(height / SPACING) + 1;
        const offsetX = (width - (cols - 1) * SPACING) / 2;
        const offsetY = (height - (rows - 1) * SPACING) / 2;

        dots = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            dots.push({
              hx: offsetX + c * SPACING,
              hy: offsetY + r * SPACING,
              ox: 0,
              oy: 0,
              vx: 0,
              vy: 0,
            });
          }
        }
      };

      const renderFrame = () => {
        time += 0.018;
        ctx.clearRect(0, 0, width, height);

        for (let i = waves.length - 1; i >= 0; i--) {
          const w = waves[i]!;
          w.r += 9.5;
          w.strength *= 0.965;
          if (w.strength < 0.03 || w.r > Math.max(width, height) * 1.1) {
            waves.splice(i, 1);
          }
        }

        const r2 = HOVER_RADIUS * HOVER_RADIUS;

        for (let i = 0; i < dots.length; i++) {
          const d = dots[i]!;
          let targetOx = 0;
          let targetOy = 0;
          let boost = 0;

          if (!reduced && pointer.active) {
            const dx = d.hx - pointer.x;
            const dy = d.hy - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < r2 && distSq > 0.001) {
              const dist = Math.sqrt(distSq);
              const t = 1 - dist / HOVER_RADIUS;
              const easeT = t * t * (3 - 2 * t);
              const push = easeT * 13.5;
              targetOx += (dx / dist) * push;
              targetOy += (dy / dist) * push;
              boost = Math.max(boost, easeT);
            }
          }

          if (!reduced && waves.length) {
            for (let wIdx = 0; wIdx < waves.length; wIdx++) {
              const w = waves[wIdx]!;
              const dx = d.hx - w.x;
              const dy = d.hy - w.y;
              const dist = Math.hypot(dx, dy) || 1;
              const band = Math.abs(dist - w.r);
              if (band < 56) {
                const k = (1 - band / 56) * w.strength;
                targetOx += (dx / dist) * k * 10;
                targetOy += (dy / dist) * k * 10;
                boost = Math.max(boost, k * 0.9);
              }
            }
          }

          d.vx = (d.vx + (targetOx - d.ox) * 0.16) * 0.76;
          d.vy = (d.vy + (targetOy - d.oy) * 0.16) * 0.76;
          d.ox += d.vx;
          d.oy += d.vy;

          const ambient = reduced ? 0 : (Math.sin(d.hx * 0.012 + d.hy * 0.01 + time) + 1) * 0.035;
          const alpha = Math.min(0.92, 0.14 + ambient + boost * 0.72);
          const radius = BASE_RADIUS + boost * 1.65;

          ctx.beginPath();
          ctx.arc(d.hx + d.ox, d.hy + d.oy, radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${dotRgb}, ${alpha.toFixed(3)})`;
          ctx.fill();
        }

        if (!reduced) {
          rafId = requestAnimationFrame(renderFrame);
        }
      };

      parseColorToRgb();
      buildGrid();
      renderFrame();

      window.addEventListener(
        'pointermove',
        event => {
          const rect = dotCanvas.getBoundingClientRect();
          pointer.x = event.clientX - rect.left;
          pointer.y = event.clientY - rect.top;
          pointer.active =
            pointer.x >= -60 &&
            pointer.x <= width + 60 &&
            pointer.y >= -60 &&
            pointer.y <= height + 60;
        },
        { passive: true, signal: abort.signal },
      );

      window.addEventListener(
        'pointerleave',
        () => {
          pointer.active = false;
        },
        { passive: true, signal: abort.signal },
      );

      window.addEventListener(
        'pointerdown',
        event => {
          if (reduced) return;
          const rect = dotCanvas.getBoundingClientRect();
          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;
          if (y >= 0 && y <= height) {
            waves.push({ x, y, r: 8, strength: 1 });
          }
        },
        { passive: true, signal: abort.signal },
      );

      window.addEventListener(
        'resize',
        () => {
          buildGrid();
          if (reduced) renderFrame();
        },
        { passive: true, signal: abort.signal },
      );

      document.addEventListener(
        'mk:theme',
        () => {
          parseColorToRgb();
          if (reduced) renderFrame();
        },
        listen,
      );

      disposables.push({
        destroy() {
          cancelAnimationFrame(rafId);
        },
      });
    }
  }

  // Landing CLI: package manager tabs (the intro and hero live in scripts/home.ts)
  const pmTabsHost = document.querySelector<HTMLElement>('[data-hero-pm-tabs]');
  const pmCodeEl = document.querySelector<HTMLElement>('[data-hero-pm-code]');
  const pmCopyBtn = document.querySelector<HTMLButtonElement>('[data-hero-pm-copy]');
  if (pmTabsHost && pmCodeEl) {
    const pmBtns = [...pmTabsHost.querySelectorAll<HTMLElement>('[data-pm-cmd]')];
    const pmTabs = createTabs(pmTabsHost, {
      onSelect: idx => {
        const cmd = pmBtns[idx]?.dataset.pmCmd;
        if (!cmd) return;
        pmCodeEl.textContent = cmd;
        if (pmCopyBtn) pmCopyBtn.dataset.copyInline = cmd;
        gsap.fromTo(
          pmCodeEl,
          { opacity: 0, x: 10, filter: 'blur(4px)' },
          { opacity: 1, x: 0, filter: 'blur(0px)', duration: 0.28, ease: EASE.swatch, clearProps: 'filter' },
        );
      },
    });
    disposables.push(pmTabs);
  }

  // 11. Page Entrance Choreography & Tactile Microinteractions
  const stageBlocks = [
    ...document.querySelectorAll<HTMLElement>(
      '[data-page-stage] > .doc-entry > *, [data-page-stage] > .catalogue-page .catalogue-hero, [data-page-stage] > .catalogue-page .toolbar',
    ),
  ];
  if (stageBlocks.length) {
    blurIn(stageBlocks.slice(0, 5), { stagger: 0.04, y: 10, blur: 6, duration: 0.42 });
  }

  for (const interactive of document.querySelectorAll<HTMLElement>(
    '.doc-pill, .doc-pager__link, .docs-brand, [data-press-link], .site-footer a',
  )) {
    interactive.addEventListener('click', () => press(interactive), listen);
  }

  // 12. Inline Copy Buttons ([data-copy-inline])
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-copy-inline]')) {
    const labelEl = btn.querySelector<HTMLElement>('[data-copy-label]');
    const initialText = labelEl?.textContent ?? 'Copiar';
    let timer: number | undefined;
    btn.addEventListener(
      'click',
      async () => {
        press(btn);
        const text = btn.dataset.copyInline ?? '';
        let ok = false;
        try {
          await navigator.clipboard.writeText(text);
          ok = true;
        } catch {}
        btn.dataset.copied = ok ? 'true' : 'error';
        if (labelEl) labelEl.textContent = ok ? 'Copiado' : 'Listo';
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          delete btn.dataset.copied;
          if (labelEl) labelEl.textContent = initialText;
        }, 1800);
      },
      listen,
    );
  }

  return () => {
    abort.abort();
    for (const part of disposables) part.destroy();
  };
}
