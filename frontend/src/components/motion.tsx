/**
 * Ambient motion for the public pages: a field of noise-driven contour lines that bend away from the
 * pointer, a spring-loaded dot grid, and a count-up for figures. Adapted from the "Awwwards Pack"
 * background and hero studies (wave lines, dot grid, preloader counter), rewritten for React.
 *
 * Every effect here is decorative: it is aria-hidden, draws only while on screen and while the tab
 * is visible, and under prefers-reduced-motion it renders one still frame and listens to nothing.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Runs `frame` on every animation frame, but only while `el` is in the viewport and the document is
 * visible. Returns a stop function.
 */
function runWhileVisible(el: Element, frame: (t: number) => void) {
  let raf = 0;
  let onScreen = false;
  const loop = (t: number) => {
    frame(t);
    raf = requestAnimationFrame(loop);
  };
  const sync = () => {
    const shouldRun = onScreen && !document.hidden;
    if (shouldRun && !raf) raf = requestAnimationFrame(loop);
    if (!shouldRun && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const io = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    sync();
  });
  io.observe(el);
  document.addEventListener("visibilitychange", sync);
  return () => {
    io.disconnect();
    document.removeEventListener("visibilitychange", sync);
    cancelAnimationFrame(raf);
  };
}

/** Sizes a canvas to its own CSS box at device-pixel resolution and returns the CSS size. */
function fitCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w: rect.width, h: rect.height };
}

/* ------------------------------------------------------------------ noise */

/** Classic 2D Perlin noise (Ken Perlin's permutation), seeded. */
function makeNoise(seed: number) {
  const grad = [
    [1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0],
    [1, 0], [-1, 0], [0, 1], [0, -1], [0, 1], [0, -1],
  ];
  const p = [
    151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225, 140, 36, 103, 30, 69, 142, 8, 99, 37,
    240, 21, 10, 23, 190, 6, 148, 247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32, 57, 177,
    33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175, 74, 165, 71, 134, 139, 48, 27, 166, 77, 146,
    158, 231, 83, 111, 229, 122, 60, 211, 133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54, 65, 25,
    63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169, 200, 196, 135, 130, 116, 188, 159, 86, 164, 100,
    109, 198, 173, 186, 3, 64, 52, 217, 226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212, 207, 206,
    59, 227, 47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213, 119, 248, 152, 2, 44, 154, 163, 70, 221, 153,
    101, 155, 167, 43, 172, 9, 129, 22, 39, 253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104, 218, 246,
    97, 228, 251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241, 81, 51, 145, 235, 249, 14, 239, 107, 49,
    192, 214, 31, 181, 199, 106, 157, 184, 84, 204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93,
    222, 114, 67, 29, 24, 72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180,
  ];
  let s = Math.floor(seed * 65536);
  if (s < 256) s |= s << 8;
  const perm = new Array<number>(512);
  const gradP = new Array<number[]>(512);
  for (let i = 0; i < 256; i++) {
    const v = i & 1 ? p[i] ^ (s & 255) : p[i] ^ ((s >> 8) & 255);
    perm[i] = perm[i + 256] = v;
    gradP[i] = gradP[i + 256] = grad[v % 12];
  }
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => (1 - t) * a + t * b;
  const dot = (g: number[], x: number, y: number) => g[0] * x + g[1] * y;
  return (x: number, y: number) => {
    let X = Math.floor(x);
    let Y = Math.floor(y);
    x -= X;
    y -= Y;
    X &= 255;
    Y &= 255;
    const n00 = dot(gradP[X + perm[Y]], x, y);
    const n01 = dot(gradP[X + perm[Y + 1]], x, y - 1);
    const n10 = dot(gradP[X + 1 + perm[Y]], x - 1, y);
    const n11 = dot(gradP[X + 1 + perm[Y + 1]], x - 1, y - 1);
    const u = fade(x);
    return lerp(lerp(n00, n10, u), lerp(n01, n11, u), fade(y));
  };
}

/* ------------------------------------------------------------------ wave lines */

type WaveLinesProps = {
  /** Stroke colour; any canvas colour string. Keep it faint: this sits behind text. */
  color?: string;
  lineWidth?: number;
  /** Horizontal distance between lines, px. */
  xGap?: number;
  /** Vertical distance between points on a line, px. */
  yGap?: number;
  className?: string;
  style?: CSSProperties;
};

/**
 * Vertical contour lines displaced by Perlin noise, which bend away from the pointer and spring
 * back. Fills its positioned parent.
 */
export function WaveLines({
  color = "rgb(27 58 92 / 0.16)",
  lineWidth = 1,
  xGap = 12,
  yGap = 36,
  className,
  style,
}: WaveLinesProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const noise = makeNoise(Math.random());
    const cfg = { speedX: 0.0125, speedY: 0.01, ampX: 40, ampY: 20, friction: 0.9, tension: 0.01, maxMove: 100 };
    type Pt = { x: number; y: number; wx: number; wy: number; cx: number; cy: number; vx: number; vy: number };
    let lines: Pt[][] = [];
    let size = { w: 0, h: 0 };
    // Pointer, smoothed position, and smoothed speed; off-canvas until the first move.
    const m = { x: -9999, y: -9999, sx: -9999, sy: -9999, lx: 0, ly: 0, vs: 0, a: 0, set: false };

    const layout = () => {
      size = fitCanvas(canvas, ctx);
      lines = [];
      const cols = Math.ceil((size.w + 200) / xGap);
      const rows = Math.ceil((size.h + 30) / yGap);
      const x0 = (size.w - xGap * cols) / 2;
      const y0 = (size.h - yGap * rows) / 2;
      for (let i = 0; i <= cols; i++) {
        const pts: Pt[] = [];
        for (let j = 0; j <= rows; j++) {
          pts.push({ x: x0 + xGap * i, y: y0 + yGap * j, wx: 0, wy: 0, cx: 0, cy: 0, vx: 0, vy: 0 });
        }
        lines.push(pts);
      }
    };

    const step = (t: number) => {
      m.sx += (m.x - m.sx) * 0.1;
      m.sy += (m.y - m.sy) * 0.1;
      const dx = m.x - m.lx;
      const dy = m.y - m.ly;
      m.vs += (Math.hypot(dx, dy) - m.vs) * 0.1;
      m.vs = Math.min(100, m.vs);
      m.lx = m.x;
      m.ly = m.y;
      m.a = Math.atan2(dy, dx);

      const reach = Math.max(175, m.vs);
      for (const pts of lines) {
        for (const p of pts) {
          const move = noise((p.x + t * cfg.speedX) * 0.002, (p.y + t * cfg.speedY) * 0.0015) * 12;
          p.wx = Math.cos(move) * cfg.ampX;
          p.wy = Math.sin(move) * cfg.ampY;
          const dist = Math.hypot(p.x - m.sx, p.y - m.sy);
          if (dist < reach) {
            const f = Math.cos(dist * 0.001) * (1 - dist / reach);
            p.vx += Math.cos(m.a) * f * reach * m.vs * 0.00065;
            p.vy += Math.sin(m.a) * f * reach * m.vs * 0.00065;
          }
          p.vx = (p.vx + (0 - p.cx) * cfg.tension) * cfg.friction;
          p.vy = (p.vy + (0 - p.cy) * cfg.tension) * cfg.friction;
          p.cx = Math.max(-cfg.maxMove, Math.min(cfg.maxMove, p.cx + p.vx * 2));
          p.cy = Math.max(-cfg.maxMove, Math.min(cfg.maxMove, p.cy + p.vy * 2));
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, size.w, size.h);
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      for (const pts of lines) {
        ctx.moveTo(pts[0].x + pts[0].wx, pts[0].y + pts[0].wy);
        for (let i = 1; i < pts.length; i++) {
          const p = pts[i];
          const last = i === pts.length - 1;
          ctx.lineTo(p.x + p.wx + (last ? 0 : p.cx), p.y + p.wy + (last ? 0 : p.cy));
        }
      }
      ctx.stroke();
    };

    layout();
    if (prefersReducedMotion()) {
      step(0);
      draw();
      const ro = new ResizeObserver(() => {
        layout();
        step(0);
        draw();
      });
      ro.observe(canvas);
      return () => ro.disconnect();
    }

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      m.x = e.clientX - r.left;
      m.y = e.clientY - r.top;
      if (!m.set) {
        m.sx = m.lx = m.x;
        m.sy = m.ly = m.y;
        m.set = true;
      }
    };
    const ro = new ResizeObserver(layout);
    ro.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    const stop = runWhileVisible(canvas, (t) => {
      step(t);
      draw();
    });
    return () => {
      stop();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [color, lineWidth, xGap, yGap]);

  return <canvas ref={ref} className={className} style={style} aria-hidden />;
}

/* ------------------------------------------------------------------ dot grid */

type DotGridProps = {
  /** Resting dot colour, as #rrggbb. */
  base?: string;
  /** Colour near the pointer, as #rrggbb. */
  active?: string;
  /** Opacity of a resting dot; dots near the pointer rise to 1. */
  baseAlpha?: number;
  dotSize?: number;
  gap?: number;
  /** Radius around the pointer that lights up and gets pushed, px. */
  proximity?: number;
  className?: string;
  style?: CSSProperties;
};

const hexRgb = (hex: string) => {
  const m = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [0, 0, 0];
};

/**
 * A grid of dots that light up near the pointer, scatter when it moves fast or clicks, and spring
 * back into place. Fills its positioned parent.
 */
export function DotGrid({
  base = "#ffffff",
  active = "#ffffff",
  baseAlpha = 0.14,
  dotSize = 3,
  gap = 26,
  proximity = 140,
  className,
  style,
}: DotGridProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const [br, bg, bb] = hexRgb(base);
    const [ar, ag, ab] = hexRgb(active);
    type Dot = { cx: number; cy: number; ox: number; oy: number; vx: number; vy: number };
    const dots: Dot[] = [];
    let size = { w: 0, h: 0 };
    const ptr = { x: -9999, y: -9999, lastX: 0, lastY: 0, lastT: 0 };

    const layout = () => {
      size = fitCanvas(canvas, ctx);
      const cell = dotSize + gap;
      const cols = Math.floor((size.w + gap) / cell);
      const rows = Math.floor((size.h + gap) / cell);
      const x0 = (size.w - (cell * cols - gap)) / 2 + dotSize / 2;
      const y0 = (size.h - (cell * rows - gap)) / 2 + dotSize / 2;
      dots.length = 0;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) dots.push({ cx: x0 + x * cell, cy: y0 + y * cell, ox: 0, oy: 0, vx: 0, vy: 0 });
      }
    };

    const proxSq = proximity * proximity;
    const draw = () => {
      ctx.clearRect(0, 0, size.w, size.h);
      for (const d of dots) {
        const dx = d.cx - ptr.x;
        const dy = d.cy - ptr.y;
        const dsq = dx * dx + dy * dy;
        let t = 0;
        if (dsq <= proxSq) t = 1 - Math.sqrt(dsq) / proximity;
        const r = Math.round(br + (ar - br) * t);
        const g = Math.round(bg + (ag - bg) * t);
        const b = Math.round(bb + (ab - bb) * t);
        const a = baseAlpha + (1 - baseAlpha) * t * 0.6;
        ctx.fillStyle = `rgb(${r} ${g} ${b} / ${a})`;
        ctx.beginPath();
        ctx.arc(d.cx + d.ox, d.cy + d.oy, (dotSize / 2) * (1 + t * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    layout();
    if (prefersReducedMotion()) {
      draw();
      const ro = new ResizeObserver(() => {
        layout();
        draw();
      });
      ro.observe(canvas);
      return () => ro.disconnect();
    }

    // Critically damped spring back to rest after an impulse.
    const omega = 8 / 1.5;
    const k = omega * omega;
    const c = 2 * omega;
    let last = performance.now();
    const step = (now: number) => {
      const dtMs = Math.min(32, now - last);
      last = now;
      const dt = dtMs / 1000;
      const drag = Math.exp(-dtMs / 750);
      for (const d of dots) {
        d.vx = (d.vx + (-k * d.ox - c * d.vx) * dt) * drag;
        d.vy = (d.vy + (-k * d.oy - c * d.vy) * dt) * drag;
        d.ox += d.vx * dt;
        d.oy += d.vy * dt;
      }
    };

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      const dt = ptr.lastT ? Math.max(1, now - ptr.lastT) : 16;
      let vx = ((e.clientX - ptr.lastX) / dt) * 1000;
      let vy = ((e.clientY - ptr.lastY) / dt) * 1000;
      const sp = Math.hypot(vx, vy);
      if (sp > 5000) {
        vx *= 5000 / sp;
        vy *= 5000 / sp;
      }
      ptr.lastT = now;
      ptr.lastX = e.clientX;
      ptr.lastY = e.clientY;
      [ptr.x, ptr.y] = local(e);
      if (sp <= 100) return;
      for (const d of dots) {
        const dist = Math.hypot(d.cx - ptr.x, d.cy - ptr.y);
        if (dist < proximity) {
          const fall = 1 - dist / proximity;
          d.vx += (d.cx - ptr.x + vx * 0.01) * fall * 12;
          d.vy += (d.cy - ptr.y + vy * 0.01) * fall * 12;
        }
      }
    };
    const onDown = (e: PointerEvent) => {
      const [x, y] = local(e);
      if (x < 0 || y < 0 || x > size.w || y > size.h) return;
      for (const d of dots) {
        const dist = Math.hypot(d.cx - x, d.cy - y);
        if (dist < 240) {
          const fall = 1 - dist / 240;
          d.vx += (d.cx - x) * 4 * fall * 18;
          d.vy += (d.cy - y) * 4 * fall * 18;
        }
      }
    };

    const ro = new ResizeObserver(layout);
    ro.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    const stop = runWhileVisible(canvas, (t) => {
      step(t);
      draw();
    });
    return () => {
      stop();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [base, active, baseAlpha, dotSize, gap, proximity]);

  return <canvas ref={ref} className={className} style={style} aria-hidden />;
}

/* ------------------------------------------------------------------ count up */

/**
 * Counts from 0 to `to` with an ease-out once `start` turns true. Under reduced motion it returns
 * the final value at once.
 */
export function useCountUp(to: number, start: boolean, duration = 1400, delay = 0) {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? to : 0));
  useEffect(() => {
    if (!start || prefersReducedMotion()) {
      if (prefersReducedMotion()) setValue(to);
      return;
    }
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0) / duration));
      const eased = 1 - Math.pow(1 - p, 4);
      setValue(Math.round(to * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, start, duration, delay]);
  return value;
}

/** Counts up a number once it has been mounted; for figures visible on load. */
export function CountUp({ to, delay = 0, duration }: { to: number; delay?: number; duration?: number }) {
  const v = useCountUp(to, true, duration, delay);
  return <>{v}</>;
}
