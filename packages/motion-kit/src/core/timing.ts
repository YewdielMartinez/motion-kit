/**
 * Every Stepbro duration in one place (seconds, like GSAP, unless the name says
 * ms). Recipes and components take their defaults from here, so a timing is
 * changed once. Sources: Stepbro replication kit, tasks/especificacion-replicacion.json
 * and money/replication-catalog.json.
 */
export const TIMING = Object.freeze({
  flow: 0.5,
  flowStagger: 0.05,
  stepChange: 0.5,
  reveal: Object.freeze({
    fast: [0.5, 0.25],
    normal: [0.7, 0.35],
    slow: [1.05, 0.5],
    slower: [1.6, 0.75],
  } as const),
  details: 0.32,
  chevron: 0.25,
  indicator: 0.45,
  number: 0.6,
  numberPricing: 0.7,
  revealCounter: 0.9,
  layoutTravel: 0.62,
  /** New items in a reflow enter in this share of the travel time. */
  layoutEnterFactor: 0.6,
  menu: Object.freeze({ duration: 0.35, stagger: 0.04, delay: 0.1 }),
  palette: Object.freeze({ duration: 0.1, stagger: 0.01 }),
  form: Object.freeze({ duration: 0.35, stagger: 0.04 }),
  landing: Object.freeze({ duration: 0.4, stagger: 0.05, delay: 0.15 }),
  content: Object.freeze({ duration: 0.6, stagger: 0.06 }),
  bubble: 0.7,
  bubbleStagger: 0.06,
  word: 0.25,
  wordStagger: 0.05,
  chatScroll: 0.35,
  composer: 0.18,
  slot: Object.freeze({ durationMs: 300, staggerMs: 45, exitOffsetMs: 50, colorFadeMs: 280, maxTilt: 5, minResizeMs: 140 }),
  swatch: 0.5,
  swatchLight: 3.5,
  swatchBackground: 4.5,
  /** ModalHost (modal-origin, modal-close-origin, modal-fallback, modal-auto-resize). */
  dialog: Object.freeze({
    /** The surface travels from its opener. */
    open: 0.7,
    /** The opener's colour hands over to the surface's. */
    surfaceColor: 0.3,
    /** Back into the opener. */
    close: 0.5,
    /** While closing, the content heads for the opener on a 2 s path cut at `close`. */
    contentReturn: 2,
    originHide: 0.08,
    originShow: 0.3,
    originShowDelay: 0.2,
    /** No opener on screen: scale .92 → 1. */
    fallback: 0.35,
    autoResize: 0.45,
    /** Backdrop tint on the signature curve. */
    backdrop: 0.5,
    /** Items of a list that opens from its control. */
    list: 0.25,
  }),
  /** modal-liquid (spring channels; springs are stiffness/damping, not times). */
  liquid: Object.freeze({
    size: 0.3,
    radius: 0.7,
    content: 0.3,
    color: 0.4,
    colorDelay: 0.15,
    ghost: 0.25,
    ghostDelay: 0.05,
    closeSize: 0.25,
    closeContent: 0.3,
    originRestore: 0.3,
    originRestoreDelay: 0.2,
    safetyMs: 1100,
  }),
  /** modal-drag: the spring back when a drag is not far enough. */
  drag: Object.freeze({ restore: 0.5, radiusRestore: 0.3 }),
  /** modal-float. */
  float: Object.freeze({ shadow: 0.45, glideDecay: 0.18, sizeSmoothing: 0.08 }),
  /** chat-loader-delay, chat-confirmation-bar. */
  chat: Object.freeze({ pendingDelayMs: 500, confirmWordStagger: 0.1 }),
  /** onboarding-busy-background, step-change, onboarding-reveal-counter. */
  onboarding: Object.freeze({ busy: 0.8, idle: 0.6, step: 0.5, counter: 0.9 }),
  /** task-drag: lift, land (FA .62), crossfade (66 % of the land), neighbours shifting (FA .52). */
  sortable: Object.freeze({ lift: 0.18, land: 0.42, landFade: 0.42 * 0.66, shift: 0.62 }),
  /** toast-deck, toast-morph, toast-character-reveal. */
  toast: Object.freeze({
    relayout: 0.6,
    expand: 0.55,
    expandStagger: 0.06,
    enter: 0.5,
    exit: 0.3,
    collapseDelayMs: 150,
    morphSize: 0.32,
    morphRadius: 0.7,
    morphContent: 0.32,
    morphColor: 0.4,
    morphColorDelay: 0.15,
    morphShadow: 0.6,
    morphShadowDelay: 0.05,
    safetyMs: 1100,
    chars: 0.4,
    charsDelay: 0.225,
    charsStagger: 0.02,
  }),
  /** Dousan's glass (CSS): surface/shadow transitions, ring and shine. */
  glass: Object.freeze({ hover: 0.4, ring: 0.5 }),
  /** Stepbro's utility animations (css/effects/anim.css), by name. */
  effects: Object.freeze({
    out: 0.5,
    'out-left': 0.5,
    'out-bottom': 0.5,
    collapse: 0.25,
    highlight: 1,
    shake: 0.5,
    'shake-strong': 0.4,
    fade: 0.3,
    wipe: 0.7,
    'progress-in': 1,
  }),
  /** Dousan's success confetti, per 60 fps frame. */
  confetti: Object.freeze({
    count: 45,
    speed: [2, 8] as const,
    lift: 2,
    radius: [3, 7] as const,
    decay: [0.015, 0.03] as const,
    gravity: 0.15,
    drag: 0.98,
    spin: 2.5,
  }),
  /** Dousan's project sheet. */
  sheet: Object.freeze({ open: 0.72, close: 0.72, underlayScale: 0.98, underlayOpacity: 0.4 }),
  /** Dousan's springs as Motion declares them: [stiffness, damping]. */
  springs: Object.freeze({
    press: [400, 10] as const,
    success: [260, 18] as const,
    underlay: [300, 30] as const,
    letters: [300, 10] as const,
    cursorFollow: [800, 35] as const,
    cursorAppear: [500, 30] as const,
    bentoEnter: [60, 15] as const,
    bentoRepel: [300, 25] as const,
    dockPill: [380, 30] as const,
  }),
  /** OFFFICE's masked type (Siena's case titles start at 120 %). */
  maskText: Object.freeze({ duration: 1.2, delay: 0.1, stagger: 0.02, exitStagger: 0.002, y: 100, threshold: 0.8 }),
  /** Siena's reveal group (rules, fades, rises). */
  cascade: Object.freeze({ duration: 1.2, step: 0.03, rise: 200, threshold: 0.3 }),
  /** Siena's slot title: each letter turns 8–14 times inside a 2 s expo.out envelope. */
  textRoll: Object.freeze({ duration: 2, stagger: 0.04, turns: [8, 14] as const, interval: 6000, quietMs: 1000 }),
  /** Dousan's hero letters: scale on hover, pastel blink. */
  letters: Object.freeze({
    scale: 1.3,
    y: -5,
    step: 0.03,
    blink: 0.6,
    blinkStart: 0.6,
    blinkRepeatDelay: 0.1,
    blinkDelays: [0.1, 0.6, 0.2, 1, 0.4, 1.2, 0.15, 0.8, 0.3] as const,
  }),
  /** Siena's image parallax. */
  parallax: Object.freeze({ travel: 10, scale: 1.2, strongScale: 1.3, lerp: 1 }),
  /** Siena's About grid gathering from depth. */
  depthGrid: Object.freeze({
    perspective: 600,
    distance: 900,
    depth: -3000,
    rotate: -160,
    opacity: 0.05,
    scale: 0.4,
    stagger: 0.15,
    lerp: 1,
  }),
  /** Siena's video mask: the frame and the picture inside scale in opposite directions. */
  frameZoom: Object.freeze({
    outer: [80, 20] as const,
    inner: [130, 20] as const,
    phoneOuter: [95, 5] as const,
    phoneInner: [105, 5] as const,
    open: 1,
    lerp: 1,
  }),
  /** Siena's marquee: seconds per item, at most 14 counted. */
  marquee: Object.freeze({ perItem: 2, maxItems: 14 }),
  /** Dousan's glass chip and Siena's dot cursor. */
  cursor: Object.freeze({ gutter: 10, circle: 96, dotLerp: 0.2, light: 180 }),
  /** iyo.ai's floating navbar: enters from −300 % over 1.8 s; rows follow 0.15 s + 0.025 s each. */
  island: Object.freeze({ entrance: 1.8, offset: -300, delay: 0.15, step: 0.025, focus: 150 }),
  /** iyo.ai's product dock: spread for 1.6 s on load; tablet range re-checked 250 ms after a resize. */
  cardDock: Object.freeze({ intro: 1600, resizeDebounce: 250 }),
  /** iyo.ai's phone cards: 5 s a card, 2 s wait after a touch, 0.5 s after it shows. */
  snapStrip: Object.freeze({ interval: 5000, resume: 2000, delay: 500 }),
  /** iyo.ai's fill-text: letters from .2, 0.5 s each, 0.1 s apart, top 90 % → centre 40 %. */
  fillText: Object.freeze({ from: 0.2, duration: 0.5, stagger: 0.1, start: 'top 90%', end: 'center 40%' }),
  /** iyo.ai's particle hero (adapted): fade in 1 s after 0.3 s, morph cycles, pointer push. */
  particleHero: Object.freeze({ fadeIn: 1, fadeDelay: 0.3, size: 128, pointSize: 1.7, maxDpr: 1.5, stillSteps: 110 }),
  ticketMenu: Object.freeze({ open: 0.9, content: 1.1, stagger: 0.02, from: 150 }),
  infiniteReel: Object.freeze({ friction: 0.95, wheel: 0.05, dragThreshold: 5 }),
  repelBento: Object.freeze({ offset: 0.6, stagger: 0.006, strength: 5000, distance: 30, breakpoint: 1024 }),
  rotator: Object.freeze({ interval: 8000, duration: 0.25, y: 5 }),
  dragRuler: Object.freeze({ min: 0, max: 8, step: 0.1, pixelsPerUnit: 60 }),
});
