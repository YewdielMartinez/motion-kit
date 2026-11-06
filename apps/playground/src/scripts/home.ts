import { blurIn, createGlowCard, EASE, gsap, press, registerMotion, rollDigits } from '@yewdiel21/motion-kit';
import { defineElements } from '@yewdiel21/motion-kit/elements';

/*
 * Landing choreography (reference: culturetrends.siriusxmmedia.com).
 * Intro (first visit of the session, no reduced motion): one word in the centre
 * of the dot grid cycles typefaces — script, fat, grotesk, wide — and lands on
 * the title's serif italic; it then glides into the title's "motion" while
 * "kit" comes out of the blur, the CLI and the pills rise, and the header drops in.
 * Any key, click, wheel or touch jumps to the end. Without the intro the hero
 * simply rises out of the blur.
 */

interface Face {
  family: string;
  weight?: number;
  style?: 'normal' | 'italic';
  tracking?: string;
}

const FACES: Face[] = [
  { family: "'Pinyon Script', cursive", tracking: '0em' },
  { family: "'Bagel Fat One', var(--mk-font)", tracking: '-0.03em' },
  { family: 'var(--mk-font)', weight: 800, tracking: '-0.075em' },
  { family: "'Unbounded', var(--mk-font)", weight: 800, tracking: '-0.06em' },
  { family: "'Instrument Serif', Georgia, serif", style: 'italic', weight: 400, tracking: '-0.035em' },
];

const applyFace = (el: HTMLElement, face: Face) => {
  el.style.fontFamily = face.family;
  el.style.fontWeight = String(face.weight ?? 400);
  el.style.fontStyle = face.style ?? 'normal';
  el.style.letterSpacing = face.tracking ?? '0em';
};

/** Wait for the intro faces, but never longer than `limit` ms. */
/*
 * Local font trial (dev only). Fonts dropped in src/local-fonts/ (git-ignored) can be
 * tried on the hero: the intro lands on them and the title uses them. The block is
 * dropped from production builds (import.meta.env.DEV is false there), so the files
 * never ship. Porky's is personal-use only: publishing it needs a commercial licence.
 * ?hero=serif shows the published title for comparison.
 */
const TRIAL = { family: `"Porky's"`, file: 'porkys.ttf', name: "Porky's" };
async function loadTrialFont(): Promise<Face | null> {
  if (!import.meta.env.DEV) return null;
  if (new URLSearchParams(location.search).get('hero') === 'serif') return null;
  const files = import.meta.glob<string>('../local-fonts/*.{ttf,otf,woff,woff2}', { query: '?url', import: 'default' });
  const load = files[`../local-fonts/${TRIAL.file}`];
  if (!load) return null;
  try {
    const face = new FontFace(TRIAL.name, `url(${await load()})`);
    document.fonts.add(await face.load());
    document.documentElement.dataset.heroFont = 'trial';
    return { family: `${TRIAL.family}, var(--mk-font)`, weight: 400, style: 'normal', tracking: '-0.01em' };
  } catch {
    return null;
  }
}

async function fontsReady(limit: number) {
  if (!('fonts' in document)) return;
  const loads = ['Pinyon Script', 'Bagel Fat One', 'Unbounded', 'Instrument Serif'].map((family) =>
    document.fonts.load(`${family === 'Instrument Serif' ? 'italic 400' : family === 'Unbounded' ? '800' : '400'} 64px "${family}"`, 'motion').catch(() => []),
  );
  await Promise.race([Promise.all(loads), new Promise((resolve) => setTimeout(resolve, limit))]);
}

export function initHome(): () => void {
  registerMotion();
  const root = document.documentElement;
  const abort = new AbortController();
  const listen = { signal: abort.signal };
  const tweens: Array<gsap.core.Animation> = [];

  const header = document.querySelector<HTMLElement>('.docs-header');
  const intro = document.querySelector<HTMLElement>('[data-home-intro]');
  const word = intro?.querySelector<HTMLElement>('[data-intro-word]');
  const motion = document.querySelector<HTMLElement>('[data-hero-motion]');
  const kit = document.querySelector<HTMLElement>('[data-hero-kit]');
  const enter = [...document.querySelectorAll<HTMLElement>('[data-hero-enter]')];
  const docs = document.querySelector<HTMLElement>('[data-home-docs]');
  const footer = document.querySelector<HTMLElement>('.site-footer');

  // The doors' entrance waits for the page: on a tall screen they are in view from
  // the start, and an observer running behind the intro would spend it unseen.
  const startDoors = () => defineElements(['mk-fade-content']);

  const finish = () => {
    delete root.dataset.homeIntro;
    gsap.set([header, motion, kit, ...enter, docs, footer].filter(Boolean), { clearProps: 'opacity,transform,filter,visibility' });
    if (word) gsap.set(word, { clearProps: 'all' });
    startDoors();
  };

  if (root.dataset.homeIntro === 'play' && intro && word && motion && kit) {
    try {
      sessionStorage.setItem('mk-home-intro', '1');
    } catch {}
    // The page under the intro: hidden by CSS until the timeline takes over.
    gsap.set([motion, kit, ...enter], { opacity: 0 });
    gsap.set([header, docs, footer].filter(Boolean), { opacity: 0 });
    root.dataset.homeIntro = 'running';

    const tl = gsap.timeline({ paused: true, onComplete: finish });
    tweens.push(tl);
    const hold = 0.27;

    applyFace(word, FACES[0]!);
    tl.fromTo(word, { opacity: 0, scale: 0.92, filter: 'blur(28px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.55, ease: EASE.signature });
    FACES.slice(1).forEach((face, index) => {
      tl.call(() => applyFace(word, face), [], index === 0 ? `+=${hold + 0.15}` : `+=${hold}`);
      tl.fromTo(word, { scale: 1.045 }, { scale: 1, duration: 0.3, ease: EASE.swatch }, '<');
    });

    // Glide into the title's "motion" (same face and size, so only a move).
    tl.addLabel('settle', `+=${hold + 0.1}`);
    tl.add(() => {
      const from = word.getBoundingClientRect();
      const to = motion.getBoundingClientRect();
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      const scale = to.width / Math.max(1, from.width);
      tweens.push(
        gsap.to(word, {
          x: dx,
          y: dy,
          scale,
          duration: 0.95,
          ease: 'expo.inOut',
          onComplete: () => {
            gsap.set(motion, { opacity: 1 });
            gsap.set(word, { opacity: 0 });
          },
        }),
      );
    }, 'settle');
    tl.to({}, { duration: 0.95 }, 'settle');
    tl.fromTo(kit, { opacity: 0, x: -28, filter: 'blur(18px)' }, { opacity: 1, x: 0, filter: 'blur(0px)', duration: 0.7, ease: EASE.signature }, 'settle+=0.6');
    tl.fromTo(enter, { opacity: 0, y: 18, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.6, stagger: 0.09, ease: EASE.signature }, 'settle+=0.75');
    if (header) tl.fromTo(header, { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.6, ease: EASE.signature }, 'settle+=0.9');
    if (docs) tl.fromTo(docs, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, ease: EASE.signature }, 'settle+=1');
    if (footer) tl.to(footer, { opacity: 1, duration: 0.3 }, 'settle+=1');

    const skip = () => {
      tl.progress(1, true).kill();
      gsap.killTweensOf(word);
      applyFace(word, FACES[FACES.length - 1]!);
      finish();
      stopSkip();
    };
    const events = ['keydown', 'pointerdown', 'wheel', 'touchstart'] as const;
    const stopSkip = () => events.forEach((type) => window.removeEventListener(type, skip));
    events.forEach((type) => window.addEventListener(type, skip, { passive: true, once: true, signal: abort.signal }));
    tl.eventCallback('onComplete', () => {
      finish();
      stopSkip();
    });

    void Promise.all([fontsReady(1400), loadTrialFont()]).then(([, trial]) => {
      // The intro lands on the trial face (the last face is shared by the timeline's calls).
      if (trial) Object.assign(FACES[FACES.length - 1]!, trial);
      if (!abort.signal.aborted) tl.play();
    });
  } else {
    void loadTrialFont();
    delete root.dataset.homeIntro;
    const hero = [motion, kit, ...enter].filter((el): el is HTMLElement => !!el);
    const anim = blurIn(hero, { from: 'rise', stagger: 0.07 });
    if (anim) tweens.push(anim);
    startDoors();
  }

  const glow = createGlowCard(document.querySelector<HTMLElement>('[data-home-bento]'), { selector: '[data-home-door]' });

  // Doors: count rolls up the first time the bento shows; press on activation.
  const count = document.querySelector<HTMLElement>('[data-home-count]');
  if (count) {
    const total = Number(count.dataset.homeCount) || 0;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      // A few decelerating steps, each one rolling its changed digits.
      const steps = [36, 24, 14, 7, 3, 0];
      count.textContent = String(Math.max(0, total - 48));
      const roll = gsap.timeline();
      steps.forEach((left, index) => roll.call(() => rollDigits(count, String(Math.max(0, total - left)), 1, 0.38), [], index * 0.11 + index * index * 0.012));
      tweens.push(roll);
    }, { threshold: 0.4 });
    observer.observe(count);
    abort.signal.addEventListener('abort', () => observer.disconnect());
  }
  for (const door of document.querySelectorAll<HTMLElement>('[data-home-door]')) {
    door.addEventListener('pointerdown', () => press(door.querySelector('.home-door__go')), listen);
  }

  return () => {
    abort.abort();
    tweens.forEach((tween) => tween.kill());
    glow.destroy();
    finish();
  };
}
