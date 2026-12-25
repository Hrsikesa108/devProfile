import { DIVE_CLIP } from "./assets";

/**
 * Drives the laptop-dive scene. React renders the markup once; everything that
 * moves is animated here, straight on the DOM.
 *
 * Every animation follows one rule: the element's inline style is set to the
 * END state immediately, and a `fill: "backwards"` animation plays on top of it.
 * Nothing stays pinned by a finished animation, so CSS hover styles keep working.
 */

type Mode = "hero" | "case";

interface Options {
  caseCount: number;
  /** Must render case `index` synchronously: its size is measured right after. */
  showCase: (index: number) => void;
}

export interface Engine {
  toHero: () => void;
  toCase: () => void;
  next: () => void;
  prev: () => void;
  swingBadge: () => void;
  /** Ignore input while a panel is open. */
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

const EASE_OUT = "cubic-bezier(.2,.8,.2,1)";
const EASE_IN = "cubic-bezier(.5,0,.75,0)";
const EASE_IN_OUT = "cubic-bezier(.65,0,.35,1)";

const FRAME_W = 1440;
const FRAME_H = 810;
/** Top and bottom of the whole laptop in frame units. */
const LAPTOP_TOP = 79;
const LAPTOP_BOTTOM = 762;
/** Half the width of the laptop lid in frame units. */
const LID_HALF = 467;
const MOBILE_MAX = 820;

const WHEEL_MIN = 18;
const WHEEL_LOCK = 900;
const SWIPE_MIN = 40;
/** Give up on the clip if it stalls, and cut to the case plate. */
const CLIP_TIMEOUT = 5000;

export function createEngine(root: HTMLElement, { caseCount, showCase }: Options): Engine {
  const one = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const all = <T extends Element = HTMLElement>(selector: string) => [...root.querySelectorAll<T>(selector)];

  const stage = one(".stage");
  const frame = one(".frame");
  const plate = one<HTMLImageElement>(".plate");
  const cut = one(".cut");
  const clip = one<HTMLVideoElement>(".trans");
  const casePlate = one<HTMLImageElement>(".caseplate");
  const screen = one(".screen");
  const flash = one(".flash");
  const shots = all(".shot");
  const ticket = one(".ticket");
  const desc = one(".desc");
  const hint = one(".hint");
  const mobileBadge = one(".m-badge");
  // Each of these exists twice: inside the frame (desktop) and in the UI layer (phones).
  const wordmarks = all<SVGElement>(".wm");
  const scripts = all(".script");
  const badges = all(".badge");

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const abort = new AbortController();
  const { signal } = abort;
  const timers = new Set<number>();

  let mode: Mode = "hero";
  let index = 0;
  let busy = true;
  let paused = false;
  let entered = false;
  let clipReady = false;
  let clipUrl = "";
  let lastWheel = 0;

  // ---------------------------------------------------------------- helpers

  const after = (ms: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };
  // After destroy() these simply never resolve, which abandons any running sequence.
  const wait = (ms: number) => new Promise<void>((resolve) => after(reduced ? 0 : ms, resolve));
  const nextFrame = () =>
    new Promise<void>((resolve) => requestAnimationFrame(() => !signal.aborted && resolve()));

  const stop = (el: Element) => el.getAnimations().forEach((a) => a.cancel());

  /** Resolves true when the animation ran to its end, false when it was cancelled. */
  const play = (
    el: HTMLElement | SVGElement,
    keyframes: Keyframe[],
    timing: { duration: number; delay?: number; easing?: string },
    end: Partial<CSSStyleDeclaration> = {},
  ): Promise<boolean> => {
    stop(el);
    Object.assign(el.style, end);
    if (reduced) return Promise.resolve(true);
    return el
      .animate(keyframes, { easing: EASE_OUT, fill: "backwards", ...timing })
      .finished.then(() => true, () => false);
  };

  const fade = (el: HTMLElement | SVGElement, from: number, to: number, duration: number, delay = 0, easing = EASE_OUT) =>
    play(el, [{ opacity: from }, { opacity: to }], { duration, delay, easing }, { opacity: String(to) });

  /** Current on-screen state, so an exit can start mid-entrance without a jump. */
  const snapshot = (el: Element): Keyframe => {
    const { opacity, transform, clipPath } = getComputedStyle(el);
    return clipPath === "none" ? { opacity, transform } : { opacity, transform, clipPath };
  };

  const setBusy = (value: boolean) => {
    busy = value;
    root.classList.toggle("busy", value);
  };

  // ------------------------------------------------------------- frame pose

  const isMobile = () => window.innerWidth <= MOBILE_MAX;

  const pose = (m: Mode) => {
    const W = window.innerWidth;
    const H = window.innerHeight;

    if (isMobile()) {
      if (m === "hero") {
        const s = Math.min(W / 650, (0.62 * H) / FRAME_H);
        return { s, x: W / 2 - 805 * s, y: H - 790 * s };
      }
      const navH = 0.022 * H + 42 + 22;
      const uiBottom = 62 + ticket.offsetHeight + 18 + Math.max(60, desc.offsetHeight) + 14;
      const s = Math.min((W - 28) / 905, Math.max(0.2, (H - navH - uiBottom) / (LAPTOP_BOTTOM - 95)));
      return { s, x: W / 2 - 720 * s, y: H - navH - LAPTOP_BOTTOM * s };
    }

    const cover = Math.max(W / FRAME_W, H / FRAME_H);
    if (m === "hero") return { s: cover, x: (W - FRAME_W * cover) / 2, y: 0 };

    const u = Math.min(W / 1440, H / 900);
    const top = 66 * u;
    const fit = (H - top - 28 * u) / (LAPTOP_BOTTOM - LAPTOP_TOP);
    // On squarish windows the lid would slide under the description (200 units wide).
    const clear = (W / 2 - 200 * u) / LID_HALF;
    const s = Math.min(cover, fit, clear);
    const y =
      s === cover
        ? Math.min(0, Math.max(H - FRAME_H * s, top - LAPTOP_TOP * s))
        : top - LAPTOP_TOP * s;
    return { s, x: (W - FRAME_W * s) / 2, y };
  };

  /** Desktop hero: keep the wordmark, script and badge inside the visible part of the frame. */
  const fitHero = ({ s, x, y }: { s: number; x: number; y: number }) => {
    const left = Math.max(0, -x / s);
    const right = Math.min(FRAME_W, (window.innerWidth - x) / s);
    const bottom = Math.min(FRAME_H, (window.innerHeight - y) / s);
    const pad = 18 / s;

    const wordmark = one<SVGElement>(".frame .wm");
    wordmark.style.left = `${left + 0.6 * pad}px`;
    wordmark.style.width = `${right - left - 1.2 * pad}px`;

    const badge = one(".frame .badge");
    badge.style.left = `${Math.min(986, right - pad - 417)}px`;
    badge.style.top = `${Math.min(-165, bottom - 56 / s - 935)}px`;

    one(".frame .script").style.left = `${left + pad + 70}px`;
  };

  const place = (m: Mode) => {
    const mobile = isMobile();
    if (mobile) {
      root.style.setProperty("--mbs", String(mobileBadge.offsetWidth / 582));
      root.style.setProperty("--th", `${ticket.offsetHeight}px`);
    }
    const p = pose(m);
    frame.style.transform = `translate(${p.x}px, ${p.y}px) scale(${p.s})`;
    frame.classList.toggle("m-fade", mobile);
    frame.classList.toggle("d-fade", !mobile);
    frame.classList.toggle("m-case", m === "case");
    stage.classList.toggle("m-case", m === "case");
    if (!mobile && m === "hero") fitHero(p);
  };

  const glideTo = (m: Mode, duration: string) => {
    root.style.setProperty("--glide", duration);
    frame.classList.add("glide");
    place(m);
  };
  const endGlide = () => frame.classList.remove("glide");

  // --------------------------------------------------------- entrance, badge

  const sway = () => {
    if (reduced) return;
    badges.forEach((badge) =>
      badge.animate([{ transform: "rotate(-1.1deg)" }, { transform: "rotate(1.1deg)" }], {
        duration: 3200,
        iterations: Infinity,
        // Halfway through is rotate(0), which is where every drop leaves the badge.
        iterationStart: 0.5,
        direction: "alternate",
        easing: "ease-in-out",
      }),
    );
  };

  const dropBadges = (keyframes: Keyframe[], timing: { duration: number; delay?: number }) =>
    Promise.all(badges.map((badge) => play(badge, keyframes, timing, { opacity: "1" }))).then((done) => {
      if (done.every(Boolean)) sway();
    });

  const swingBadge = () => {
    if (reduced || busy || mode !== "hero") return;
    badges.forEach((badge) =>
      badge.animate(
        ["rotate(0deg)", "rotate(-6deg)", "rotate(4deg)", "rotate(-2deg)", "rotate(0deg)"].map(
          (transform) => ({ transform }),
        ),
        { duration: 1400, easing: "ease-out", composite: "add" },
      ),
    );
  };

  const enter = () => {
    if (entered || signal.aborted) return;
    entered = true;
    root.dataset.in = "";

    all(".tag").forEach((tag, i) =>
      play(
        tag,
        [{ opacity: 0, transform: "translateY(-40px) rotate(-4deg)" }, { opacity: 1, transform: "none" }],
        { duration: 700, delay: 120 + i * 80, easing: "cubic-bezier(.3,1.5,.5,1)" },
      ),
    );
    wordmarks.forEach((el) =>
      play(
        el,
        [
          { opacity: 0, transform: "translateY(60px)", clipPath: "inset(100% 0 0 0)" },
          { opacity: 1, transform: "none", clipPath: "inset(0 0 0 0)" },
        ],
        { duration: 1100, delay: 260 },
      ),
    );
    writeScripts(900, 1050);
    dropBadges(
      [
        { opacity: 0, transform: "translateY(-120%) rotate(8deg)" },
        { opacity: 1, transform: "translateY(0) rotate(-3deg)", offset: 0.6 },
        { transform: "translateY(0) rotate(1.6deg)", offset: 0.8 },
        { opacity: 1, transform: "translateY(0) rotate(0deg)" },
      ],
      { duration: 1500, delay: 700 },
    );
    play(hint, [{ opacity: 0 }, { opacity: 0.85 }], { duration: 600, delay: 1800 });
    setBusy(false);
  };

  // The box is wider than the text on purpose: brush strokes overhang it.
  const writeScripts = (duration: number, delay: number) =>
    scripts.forEach((el) =>
      play(
        el,
        [
          { opacity: 0, clipPath: "inset(-20% 100% -20% -10%)" },
          { opacity: 1, clipPath: "inset(-20% -10% -20% -10%)" },
        ],
        { duration, delay, easing: "cubic-bezier(.5,0,.3,1)" },
        { opacity: "1" },
      ),
    );

  const heroOut = () => {
    const leave = (el: HTMLElement | SVGElement, to: Keyframe) =>
      play(el, [snapshot(el), { opacity: 0, ...to }], { duration: 380, easing: EASE_IN }, { opacity: "0" });

    wordmarks.forEach((el) => leave(el, { transform: "translateY(-40px)" }));
    scripts.forEach((el) => leave(el, {}));
    badges.forEach((el) => leave(el, { transform: "translateY(-110%) rotate(-6deg)" }));
  };

  const heroIn = () => {
    wordmarks.forEach((el) =>
      play(
        el,
        [{ opacity: 0, transform: "translateY(40px)" }, { opacity: 1, transform: "none" }],
        { duration: 700 },
        { opacity: "1" },
      ),
    );
    writeScripts(700, 250);
    dropBadges(
      [
        { opacity: 0, transform: "translateY(-110%) rotate(6deg)" },
        { opacity: 1, transform: "translateY(0) rotate(-2deg)", offset: 0.7 },
        { opacity: 1, transform: "translateY(0) rotate(0deg)" },
      ],
      { duration: 1100 },
    );
  };

  // ------------------------------------------------------------------ cases

  const caseIn = (first: boolean) => {
    play(
      ticket,
      [
        { opacity: 0, transform: "translateY(-60px) rotate(-6deg)" },
        { opacity: 1, transform: "translateY(6px) rotate(1.2deg)", offset: 0.7 },
        { opacity: 1, transform: "none" },
      ],
      { duration: 800, delay: first ? 150 : 0 },
      { opacity: "1" },
    );
    [...desc.children].forEach((child, k) =>
      play(
        child as HTMLElement,
        [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
        { duration: 600, delay: (first ? 250 : 80) + k * 70 },
        { opacity: "1" },
      ),
    );
  };

  const caseOut = () =>
    Promise.all([
      play(
        ticket,
        [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-40px) rotate(4deg)" }],
        { duration: 380, easing: EASE_IN },
        { opacity: "0" },
      ),
      ...[...desc.children].map((child, k) =>
        play(
          child as HTMLElement,
          [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-10px)" }],
          { duration: 300, delay: k * 40, easing: EASE_IN },
          { opacity: "0" },
        ),
      ),
    ]);

  /** Only the shot on display ever moves. `null` stops them all. */
  const tourOnly = (active: number | null) =>
    shots.forEach((shot, i) => shot.classList.toggle("on", i === active));

  const showShot = (i: number, fromScale: number, duration: number) => {
    tourOnly(i);
    play(
      shots[i],
      [{ opacity: 0, transform: `scale(${fromScale})` }, { opacity: 1, transform: "scale(1)" }],
      { duration },
      { opacity: "1" },
    );
  };

  const flashScreen = (peak: number, duration: number) =>
    play(flash, [{ opacity: 0 }, { opacity: peak }, { opacity: 0 }], { duration, easing: "ease-out" });

  const arriveCase = async () => {
    mode = "case";
    root.classList.add("is-case");
    plate.style.visibility = "hidden";
    cut.style.opacity = "0";
    screen.style.opacity = "1";
    flashScreen(0.55, 600);
    showShot(index, 1.06, 700);
    caseIn(true);
    await wait(700);
    endGlide();
    setBusy(false);
  };

  const swapTo = async (n: number) => {
    if (busy) return;
    setBusy(true);
    const old = index;
    await Promise.all([caseOut(), fade(shots[old], 1, 0, 350)]);
    index = n;
    showCase(n);
    // Descriptions differ in height, and on phones the laptop is sized around them.
    if (isMobile()) glideTo("case", ".5s");
    flashScreen(0.35, 420);
    showShot(n, 1.04, 500);
    caseIn(false);
    await wait(520);
    endGlide();
    setBusy(false);
  };

  // ------------------------------------------------------------- hero ⇄ case

  /** Plays the clip on an eased speed curve: 5.04 s of footage in about 1.7 s. */
  const playClip = async () => {
    await clip.play();
    const started = performance.now();
    while (!clip.ended) {
      const p = clip.currentTime / clip.duration;
      if (p >= 0.995 || performance.now() - started > CLIP_TIMEOUT) break;
      clip.playbackRate = Math.max(1.2, 1.8 + 2.4 * Math.sin(Math.PI * Math.min(p * 1.08, 1)));
      await nextFrame();
    }
    clip.pause();
  };

  const revealCasePlate = () => {
    stop(casePlate);
    // Same frame for both: overlapping them would brighten their faded edges.
    casePlate.style.opacity = "1";
    clip.style.opacity = "0";
    // Rewind while hidden, so the next dive starts on the first frame.
    clip.currentTime = 0;
  };

  const fadeToCasePlate = async () => {
    if (reduced) place("case");
    else glideTo("case", ".5s");
    fade(cut, 1, 0, 260, 0, "ease-out");
    await fade(casePlate, 0, 1, 500);
  };

  const toCase = async () => {
    if (busy || paused || mode !== "hero") return;
    setBusy(true);
    index = 0;
    showCase(0);
    heroOut();
    await wait(330);

    if (reduced || !clipReady) {
      await fadeToCasePlate();
      return arriveCase();
    }

    clip.style.opacity = "1";
    // Barely there, so it is already painted when it has to replace the clip.
    casePlate.style.opacity = ".001";
    await nextFrame();
    await nextFrame();
    // Hidden, not just covered: it would ghost through the clip's faded edges.
    plate.style.visibility = "hidden";
    fade(cut, 1, 0, 260, 0, "ease-out");
    glideTo("case", "1.6s");
    try {
      await playClip();
    } catch {
      // Autoplay refused (e.g. low-power mode): land on the case plate anyway.
    }
    revealCasePlate();
    arriveCase();
  };

  const toHero = async () => {
    if (busy || paused || mode !== "case") return;
    setBusy(true);
    await Promise.all([caseOut(), fade(screen, 1, 0, 300)]);
    tourOnly(null);
    shots.forEach((shot) => {
      stop(shot);
      shot.style.opacity = "0";
    });
    mode = "hero";
    root.classList.remove("is-case");
    glideTo("hero", ".9s");

    fade(cut, 0, 1, 700, 150);
    play(
      casePlate,
      [{ opacity: 1, filter: "blur(0px)" }, { opacity: 0, filter: "blur(12px)" }],
      { duration: 800, easing: EASE_IN_OUT },
      { opacity: "0" },
    );
    play(
      plate,
      [{ transform: "scale(1.12)", filter: "blur(8px)" }, { transform: "scale(1)", filter: "blur(0px)" }],
      { duration: 900 },
      { visibility: "visible" },
    );
    await wait(250);
    heroIn();
    await wait(1000);
    endGlide();
    setBusy(false);
  };

  const next = () => {
    if (paused) return;
    if (mode === "hero") toCase();
    else swapTo((index + 1) % caseCount);
  };

  const prev = () => {
    if (paused || mode !== "case") return;
    if (index === 0) toHero();
    else swapTo(index - 1);
  };

  // ------------------------------------------------------------------ input

  root.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey) return; // browser zoom
      e.preventDefault();
      const dy = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaY;
      const now = performance.now();
      if (busy || Math.abs(dy) < WHEEL_MIN || now - lastWheel < WHEEL_LOCK) return;
      lastWheel = now;
      if (dy > 0) next();
      else prev();
    },
    { passive: false, signal },
  );

  let touch: { x: number; y: number } | null = null;
  root.addEventListener(
    "touchstart",
    (e) => {
      touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    },
    { passive: true, signal },
  );
  root.addEventListener(
    "touchend",
    (e) => {
      if (!touch) return;
      const dx = e.changedTouches[0].clientX - touch.x;
      const dy = e.changedTouches[0].clientY - touch.y;
      touch = null;
      const vertical = Math.abs(dy) >= Math.abs(dx);
      const travel = vertical ? dy : dx;
      if (Math.abs(travel) < SWIPE_MIN || (mode === "hero" && !vertical)) return;
      if (travel < 0) next();
      else prev();
    },
    { passive: true, signal },
  );

  window.addEventListener(
    "keydown",
    (e) => {
      if (paused || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      // Space on a focused control must press that control.
      if (e.key === " " && (e.target as Element).closest?.("a, button, input, textarea")) return;

      const forward = ["ArrowDown", "PageDown", " "].includes(e.key) || (mode === "case" && e.key === "ArrowRight");
      const back = ["ArrowUp", "PageUp", "ArrowLeft"].includes(e.key);
      if (!forward && !back) return;
      e.preventDefault();
      if (forward) next();
      else prev();
    },
    { signal },
  );

  window.addEventListener(
    "resize",
    () => {
      endGlide();
      place(mode);
    },
    { signal },
  );

  // ------------------------------------------------------------------- load

  const loadClip = async () => {
    clip.muted = true;
    clip.addEventListener("loadeddata", () => (clipReady = true), { signal });
    try {
      // Fetched whole: the clip has a single keyframe, so streamed seeks stall.
      const response = await fetch(DIVE_CLIP, { signal });
      if (!response.ok) throw new Error(`Clip responded ${response.status}`);
      const blob = await response.blob();
      if (signal.aborted) return;
      clipUrl = URL.createObjectURL(blob);
      clip.src = clipUrl;
    } catch {
      if (!signal.aborted) clip.src = DIVE_CLIP;
    }
  };

  const settled = (img: HTMLImageElement) => img.decode().catch(() => undefined);

  const fontsLoaded = () =>
    Promise.all(
      ["900 268px 'Inter Tight'", "650 16px 'Inter Tight'", "82px 'Caveat Brush'", "50px 'Anton'"].map((font) =>
        document.fonts.load(font),
      ),
    ).catch(() => undefined);

  setBusy(true);
  place("hero");
  if (!reduced) loadClip();
  settled(casePlate);
  Promise.all([fontsLoaded(), settled(plate)]).then(() => requestAnimationFrame(enter));
  after(2500, () => requestAnimationFrame(enter));
  after(4000, enter); // rAF never fires in a background tab

  return {
    toHero,
    toCase,
    next,
    prev,
    swingBadge,
    setPaused: (value) => (paused = value),
    destroy: () => {
      abort.abort();
      timers.forEach(clearTimeout);
      root.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      if (clipUrl) URL.revokeObjectURL(clipUrl);
    },
  };
}
