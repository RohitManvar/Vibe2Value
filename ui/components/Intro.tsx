"use client";

import { useEffect, useRef, useState } from "react";
import { INTRO_REPLAY, INTRO_SCRIPT, INTRO_SEEN } from "@/lib/intro";

const BRIEF = "calm, minimal home creator";
const CAPTIONS = ["Describe the creator you want.", "We find the ones who fit.", "The best sellers rise to the top."];

/** Playback speed. Lower is slower: 0.75 makes the intro about 9 seconds long. */
const SPEED = 0.75;

/** Seconds at which each beat starts, at speed 1. */
const FIND = 2.1;
const RANK = 3.7;
const SORT = 4.5;
const LEAVE = 6.1;
const END = 6.9;

/** Illustration only: five creators in order of fit, then re-ranked at 40/60. */
const ROWS = [
  { fit: 0.95, sales: 0.35 },
  { fit: 0.85, sales: 0.9 },
  { fit: 0.75, sales: 0.6 },
  { fit: 0.62, sales: 0.95 },
  { fit: 0.55, sales: 0.45 },
].map((r, i, all) => {
  const score = (x: { fit: number; sales: number }) => 0.4 * x.fit + 0.6 * x.sales;
  return { ...r, from: i, to: all.filter((o) => score(o) > score(r)).length };
});

const DOTS = 150;
const MATCHES = 22;

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => 1 - Math.pow(1 - clamp(n), 3);
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Repeatable noise, so every visitor sees the same composed scene. */
const noise = (i: number, seed: number) => {
  const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export default function Intro() {
  const [run, setRun] = useState(0);
  const [beat, setBeat] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const typed = useRef<HTMLSpanElement>(null);
  const leave = useRef<() => void>(() => {});

  useEffect(() => {
    const replay = () => {
      document.documentElement.dataset.intro = "on";
      window.scrollTo({ top: 0, behavior: "instant" });
      setRun((n) => n + 1);
    };
    window.addEventListener(INTRO_REPLAY, replay);
    return () => window.removeEventListener(INTRO_REPLAY, replay);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const box = root.current;
    const ctx = canvas.current?.getContext("2d");
    if (html.dataset.intro !== "on" || !box || !ctx) return;

    const css = getComputedStyle(html);
    const color = (name: string) => css.getPropertyValue(name).trim();
    const [ink, muted, fit, sales] = [color("--ink"), color("--muted"), color("--fit"), color("--sales")];
    const font = `600 16px ${getComputedStyle(box).fontFamily}`;

    let width = 0;
    let height = 0;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = box.clientWidth;
      height = box.clientHeight;
      ctx.canvas.width = width * ratio;
      ctx.canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();

    let frame = 0;
    let start = 0;
    let shown = -1;
    let skippedAt: number | null = null;

    const finish = () => {
      html.dataset.intro = "off";
      try {
        sessionStorage.setItem(INTRO_SEEN, "1");
      } catch {
        // Storage blocked: the intro plays again next time.
      }
    };

    const draw = (now: number) => {
      start ||= now;
      const t = ((now - start) / 1000) * SPEED;
      const exit = skippedAt === null ? (t - LEAVE) / (END - LEAVE) : (now - skippedAt) / 400;
      if (exit >= 1) return finish();

      const nextBeat = t < FIND ? 0 : t < RANK ? 1 : 2;
      if (nextBeat !== shown) setBeat((shown = nextBeat));
      // The scene clears first, then the page shows, so the two never overlap.
      if (scene.current) scene.current.style.opacity = String(1 - smooth(exit / 0.45));
      box.style.opacity = String(1 - smooth((exit - 0.4) / 0.6));

      const letters = Math.floor(clamp((t - 0.45) / 1.15) * BRIEF.length);
      if (typed.current) typed.current.textContent = BRIEF.slice(0, letters);
      if (field.current) {
        const gone = smooth((t - RANK + 0.25) / 0.4);
        field.current.style.opacity = String(ease(t / 0.4) * (1 - gone));
        field.current.style.transform = `translate(-50%, -50%) scale(${1 - 0.06 * gone})`;
      }

      const cx = width / 2;
      const cy = height * 0.56;
      const stage = Math.min(560, width - 56);
      const gap = Math.min(54, height * 0.075);
      const rowY = (i: number) => cy + (i - 2) * gap;
      const left = cx - stage / 2;

      ctx.clearRect(0, 0, width, height);
      const found = smooth((t - FIND) / 0.9);

      for (let i = DOTS - 1; i >= 0; i--) {
        const row = ROWS[i];
        const match = i < MATCHES;
        const drift = 7;
        const hx = noise(i, 1) * width + Math.sin(t * 0.8 + i) * drift;
        const hy = noise(i, 2) * height + Math.cos(t * 0.7 + i * 1.7) * drift;
        let x = hx;
        let y = hy;
        let radius = 3 + noise(i, 3) * 2.5;
        let alpha = 0.3 * ease((t - noise(i, 4) * 0.6) / 0.5);

        if (match) {
          // Matches circle the brief before five of them become the list.
          const angle = (i / MATCHES) * Math.PI * 2 + t * 0.25;
          x = mix(hx, cx + Math.cos(angle) * Math.min(stage * 0.56, 330), found);
          y = mix(hy, cy + Math.sin(angle) * Math.min(height * 0.2, 150), found);
          radius = mix(radius, 7, found);
          alpha = mix(alpha, 1, found);
        } else {
          x += (hx - cx) * 0.25 * found;
          y += (hy - cy) * 0.25 * found;
          alpha *= 1 - found;
        }

        const listed = smooth((t - RANK) / 0.6);
        if (row) {
          const sorted = smooth((t - SORT - 0.25) / 0.75);
          const at = rowY(mix(row.from, row.to, sorted));
          x = mix(x, left + 12, listed);
          y = mix(y, at, listed);
          radius = mix(radius, 11, listed);

          const full = stage - 44;
          const bar = 14;
          const fitWidth = full * 0.4 * row.fit * ease((t - RANK - 0.4) / 0.5);
          const salesWidth = full * 0.6 * row.sales * ease((t - SORT) / 0.6);
          ctx.globalAlpha = 1;
          if (fitWidth > 1) {
            ctx.fillStyle = fit;
            ctx.beginPath();
            ctx.roundRect(left + 40, at - bar / 2, fitWidth, bar, 4);
            ctx.fill();
          }
          if (salesWidth > 1) {
            ctx.fillStyle = sales;
            ctx.beginPath();
            ctx.roundRect(left + 40 + fitWidth + 3, at - bar / 2, salesWidth, bar, 4);
            ctx.fill();
          }
        } else if (match) {
          alpha *= 1 - listed;
        }

        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = match && found > 0.15 ? fit : muted;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Names for the two colours, each arriving with its bars.
      ctx.font = font;
      ctx.textBaseline = "middle";
      let labelX = left + 40;
      for (const [text, swatch, at] of [["Content fit", fit, RANK + 0.4], ["Sales", sales, SORT]] as const) {
        ctx.globalAlpha = ease((t - at) / 0.4);
        ctx.fillStyle = swatch;
        ctx.beginPath();
        ctx.roundRect(labelX, rowY(-1) - 6, 12, 12, 3);
        ctx.fill();
        ctx.fillStyle = ink;
        ctx.fillText(text, labelX + 20, rowY(-1) + 1);
        labelX += 20 + ctx.measureText(text).width + 24;
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    leave.current = () => {
      skippedAt ??= performance.now();
    };
    // Anyone who starts to use the page wants the page.
    const skip = () => leave.current();
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", skip);
    window.addEventListener("wheel", skip, { passive: true });
    window.addEventListener("touchmove", skip, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("wheel", skip);
      window.removeEventListener("touchmove", skip);
    };
  }, [run]);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <div ref={root} className="intro" onClick={() => leave.current()}>
        <div ref={scene} className="absolute inset-0">
          <canvas ref={canvas} className="absolute inset-0 size-full" aria-hidden />
          <p key={`${run}-${beat}`} className="intro-caption absolute inset-x-6 top-[17%] text-balance text-center text-[min(3.5rem,8.2vw)] font-semibold leading-[1.08] tracking-[-0.03em]">
            {CAPTIONS[beat]}
          </p>
          <div ref={field} aria-hidden style={{ opacity: 0, transform: "translate(-50%, -50%)" }} className="absolute left-1/2 top-[56%] flex h-16 w-[min(30rem,calc(100vw-5.5rem))] items-center rounded-2xl border border-line bg-surface px-5 text-[min(1.25rem,4.4vw)]">
            <span ref={typed} className="whitespace-pre" />
            <span className="intro-caret ml-0.5 h-6 w-0.5 bg-fit" />
          </div>
          <button className="absolute bottom-6 left-1/2 h-11 -translate-x-1/2 rounded-lg px-5 text-[15px] text-muted hover:text-ink">Skip intro</button>
        </div>
      </div>
    </>
  );
}
