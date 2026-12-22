"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { caseInfo, MovieSpine, type SpineDesign, type SpineFilm } from "./movie-spine";

// Taking a case off the shelf (12.44). A box with a printed spine, a cover, a
// plastic edge and a lid: it starts exactly over the spine it belongs to,
// slides straight out towards you, then turns to show its cover. Putting it
// back plays the same move in reverse, into wherever the spine is by then.

type Box = { x: number; y: number; w: number; h: number };
export type Placement = (home: Box, size: { w: number; h: number }, layer: DOMRect) => { left: number; top: number };

const PULL_MS = 920;
const REST_TURN = 15; // degrees: held at a slight angle, so the spine still shows
const COVER_RATIO = 1.5;

/** Which cases are off the shelf. The last one asked for is open; any others
 * are on their way back. */
export function usePulled() {
  const [out, setOut] = useState<{ key: string; closing: boolean }[]>([]);
  return {
    out,
    openKey: out.find((entry) => !entry.closing)?.key ?? null,
    toggle: (key: string) => setOut((current) => {
      const known = current.find((entry) => entry.key === key);
      const next = current.map((entry) => ({ ...entry, closing: entry.key !== key || !entry.closing }));
      return known ? next : [...next, { key, closing: false }];
    }),
    putBack: () => setOut((current) => current.map((entry) => ({ ...entry, closing: true }))),
    settled: (key: string) => setOut((current) => current.filter((entry) => entry.key !== key || !entry.closing)),
  };
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
// Slow away, slow to rest, and no jolt between: the speed itself changes smoothly.
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

function frames(home: Box, rest: { left: number; top: number; w: number; h: number }): Keyframe[] {
  const size = home.h / rest.h;
  const dx = home.x + home.w / 2 - (rest.left + rest.w / 2);
  const dy = home.y + home.h / 2 - (rest.top + rest.h / 2);
  return Array.from({ length: 37 }, (_, index) => {
    const t = index / 36;
    const pull = ease(clamp(t / 0.62));
    const turn = ease(clamp((t - 0.24) / 0.76));
    const scale = size + (1 - size) * pull;
    // The spine is the front of the box until it turns, so the box sits half
    // a cover's width behind it.
    const depth = (-(rest.w / 2) * scale + 70 * pull) * (1 - turn);
    const tip = -7 * Math.sin(Math.PI * clamp(t / 0.85)); // a finger on the top edge
    return {
      transform: `translate(${(dx * (1 - turn)).toFixed(2)}px, ${(dy * (1 - pull)).toFixed(2)}px) perspective(1500px) translateZ(${depth.toFixed(2)}px) rotateX(${tip.toFixed(2)}deg) rotateY(${(90 + (REST_TURN - 90) * turn).toFixed(2)}deg) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, ${scale.toFixed(4)})`,
    };
  });
}

export function CasePull({ film, design, cover, from, width, place, closing, onPutBack, onSettled }: {
  film: SpineFilm;
  design: SpineDesign;
  cover: ReactNode;
  /** The spine's own button; the case comes out of the case drawn inside it. */
  from: () => Element | null | undefined;
  /** The cover's width, given the width of the layer it opens over. */
  width: (layer: number) => number;
  place: Placement;
  closing: boolean;
  onPutBack: () => void;
  onSettled: () => void;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const caseRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLSpanElement>(null);
  const motion = useRef<Animation[]>([]);
  const [geometry, setGeometry] = useState<{ left: number; top: number; w: number; h: number; thick: number; slot: { w: number; h: number }; zoom: number } | null>(null);
  const latest = useRef({ from, width, place, onSettled });
  useEffect(() => { latest.current = { from, width, place, onSettled }; });

  const measure = () => {
    const layer = layerRef.current?.getBoundingClientRect();
    const slot = latest.current.from();
    const shell = slot?.querySelector(".ms-case");
    if (!layer || !slot || !shell) return null;
    const box = shell.getBoundingClientRect();
    if (!box.width || !box.height) return null;
    return { layer, slot: slot.getBoundingClientRect(), home: { x: box.left - layer.left, y: box.top - layer.top, w: box.width, h: box.height } };
  };

  useLayoutEffect(() => {
    const layOut = () => {
      const found = measure();
      if (!found) { latest.current.onSettled(); return; }
      const { layer, home, slot } = found;
      const w = Math.round(latest.current.width(layer.width));
      const h = Math.round(w * COVER_RATIO);
      const zoom = h / home.h;
      setGeometry({ ...latest.current.place(home, { w, h }, layer), w, h, thick: home.w * zoom, slot: { w: slot.width, h: slot.height }, zoom });
    };
    layOut();
    window.addEventListener("resize", layOut);
    return () => window.removeEventListener("resize", layOut);
  }, []);

  const ready = Boolean(geometry);
  useLayoutEffect(() => {
    const node = caseRef.current;
    if (!node || !geometry) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof node.animate !== "function";
    if (still) { if (closing) latest.current.onSettled(); return; }
    if (!motion.current.length) {
      const found = measure();
      if (!found) return;
      const timing = { duration: PULL_MS, fill: "both", easing: "linear" } as const;
      motion.current = [node.animate(frames(found.home, geometry), timing)];
      if (shadowRef.current) motion.current.push(shadowRef.current.animate([{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 }], timing));
      motion.current[0].onfinish = () => { if (motion.current[0]?.playbackRate < 0) latest.current.onSettled(); };
    }
    if (closing) {
      // Films may have been moved along the shelf since it came out.
      const found = measure();
      if (found) (motion.current[0].effect as KeyframeEffect).setKeyframes(frames(found.home, geometry));
    }
    for (const animation of motion.current) {
      animation.playbackRate = closing ? -1.2 : 1;
      if (closing || animation.playState !== "finished") animation.play();
    }
  }, [closing, ready]); // eslint-disable-line react-hooks/exhaustive-deps -- a resize moves the case without replaying it
  useEffect(() => () => { for (const animation of motion.current) animation.cancel(); motion.current = []; }, []);

  const info = caseInfo(film);
  return (
    <div ref={layerRef} className="case-layer" style={closing ? undefined : { zIndex: 7 }}>
      {geometry && <>
        <span ref={shadowRef} className="case-shadow" aria-hidden="true" style={{ left: geometry.left, top: geometry.top + geometry.h - 14, width: geometry.w }} />
        <div ref={caseRef} className={`case-box shell-${info.shell}`} style={{ left: geometry.left, top: geometry.top, width: geometry.w, height: geometry.h, "--t": `${geometry.thick}px`, "--half": `${geometry.w / 2}px`, "--tall": `${geometry.h / 2}px`, transform: `perspective(1500px) rotateY(${REST_TURN}deg)` } as CSSProperties}>
          <span className="case-face case-back" />
          <span className="case-face case-edge" />
          <span className="case-face case-lid" />
          <span className="case-face case-foot" />
          <span className="case-face case-spine">
            {/* Drawn at the size it has on the shelf, then enlarged, so nothing
                on it shifts as it leaves its slot. */}
            <span className="case-spine-print" style={{ width: geometry.slot.w, height: geometry.slot.h, transform: `scale(${geometry.zoom})` }}><MovieSpine film={film} design={design} eager /></span>
          </span>
          <span className="case-face case-front"><span className="case-sleeve">{cover}</span><span className="case-gloss" /></span>
        </div>
        {!closing && <button type="button" className="case-hit" style={{ left: geometry.left, top: geometry.top, width: geometry.w, height: geometry.h }} onClick={onPutBack} aria-label={`Put ${film.title} back`} />}
      </>}
    </div>
  );
}
