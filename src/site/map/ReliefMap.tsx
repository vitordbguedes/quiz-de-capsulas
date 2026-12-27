import { type PointerEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Belief } from "../../engine/belief.ts";
import { capsules } from "../../engine/catalog.ts";
import { type Point, positions } from "../../map/layout.ts";
import { drawRelief, toScreen } from "../../map/relief.ts";
import { heightAt, terrain } from "../../map/terrain.ts";
import { nameOf, useCopy } from "../copy.ts";
import { drawMarkers, drawSheetWords, drawStems, drawTrail, type Palette, readPalette } from "./drawing.ts";
import { placeLabels } from "./labels.ts";

export type View = "relief" | "plan";

interface Props {
  /** De quem é o relevo: a dúvida sobre uma pessoa ou a demanda de um público. */
  readonly belief: Belief;
  readonly allowed: readonly boolean[];
  readonly view: View;
  /** Altura de cada cápsula, para decidir quem ganha etiqueta quando falta espaço. */
  readonly heights: ArrayLike<number>;
  /** Etiquetas garantidas, da mais importante para a menos. */
  readonly featured: readonly number[];
  /** Cápsulas decididas: ganham a bandeira amarela. */
  readonly decided?: readonly number[] | undefined;
  /** Quantas etiquetas além das garantidas. */
  readonly extraLabels?: number;
  /** Caminho a desenhar por cima do relevo. */
  readonly trail?: readonly Point[] | undefined;
  readonly label: string;
  /** Segunda linha da etiqueta. */
  readonly detail: (capsule: number) => ReactNode;
}

const TRANSITION = 950;
/** Num mapa estreito, mais etiquetas do que isto cobririam o relevo. */
const NARROW = { width: 480, extraLabels: 2 };
const none: readonly number[] = [];
const noTrail: readonly Point[] = [];

const ease = (share: number) => 1 - (1 - share) ** 4;
const between = (from: Belief, to: Belief, share: number): Belief =>
  from.map((value, c) => value + (to[c] - value) * share);

export function ReliefMap({
  belief,
  allowed,
  view,
  heights,
  featured,
  decided = none,
  extraLabels = 4,
  trail = noTrail,
  label,
  detail,
}: Props) {
  const copy = useCopy();
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef<(HTMLSpanElement | null)[]>([]);
  const anchors = useRef<Point[]>([]);
  const palette = useRef<Palette | null>(null);
  const tilt = view === "relief" ? 1 : 0;
  const shown = useRef({ belief, tilt });
  const [focused, setFocused] = useState<number | null>(null);

  /** Desenha o que está em `shown`. Refeita a cada render para enxergar as propriedades atuais. */
  const paint = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    paint.current = () => {
      const box = frame.current;
      const surface = canvas.current;
      const context = surface?.getContext("2d");
      if (!box || !surface || !context || box.clientWidth === 0) return;
      palette.current ??= readPalette(box);
      const colors = palette.current;
      const { clientWidth: width, clientHeight: height } = box;
      fitCanvas(surface, context, width, height);

      const ground = terrain(shown.current.belief);
      const camera = { tilt: shown.current.tilt, width, height };
      const projection = drawRelief(context, ground, camera, colors, (sheet) =>
        drawSheetWords(context, sheet, colors, copy.map),
      );
      const onTerrain = (point: Point) => toScreen(point, heightAt(ground, point), projection);
      anchors.current = positions.map(onTerrain);
      if (trail.length > 1) drawTrail(context, trail, onTerrain, colors);
      const byHeight = capsules.map((_, c) => c).filter((c) => allowed[c]);
      byHeight.sort((a, b) => heights[b] - heights[a]);
      const guaranteed = focused === null ? featured : [focused, ...featured];
      const extra = width < NARROW.width ? Math.min(extraLabels, NARROW.extraLabels) : extraLabels;
      const stems = placeLabels({
        tags: tags.current,
        anchors: anchors.current,
        priority: extra === 0 ? guaranteed : [...new Set([...guaranteed, ...byHeight])],
        limit: new Set(guaranteed).size + extra,
        width,
        height,
        gap: 10 + 14 * shown.current.tilt,
      });
      drawStems(context, stems, colors);
      drawMarkers(context, { points: anchors.current, allowed, decided, heights, colors });
    };
    paint.current();
  });

  useEffect(() => {
    const from = shown.current;
    if (from.belief === belief && from.tilt === tilt) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = { belief, tilt };
      paint.current();
      return;
    }
    const start = performance.now();
    let request = requestAnimationFrame(function step(now) {
      const share = ease(Math.min(1, Math.max(0, now - start) / TRANSITION));
      shown.current =
        share === 1
          ? { belief, tilt }
          : { belief: between(from.belief, belief, share), tilt: from.tilt + (tilt - from.tilt) * share };
      paint.current();
      if (share < 1) request = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(request);
  }, [belief, tilt]);

  useEffect(() => {
    if (!frame.current) return;
    const observer = new ResizeObserver(() => paint.current());
    observer.observe(frame.current);
    document.fonts.ready.then(() => paint.current());
    return () => observer.disconnect();
  }, []);

  function focusNearest(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const reach = event.pointerType === "touch" ? 34 : 22;
    let nearest: number | null = null;
    let smallest = reach;
    anchors.current.forEach(({ x, y }, c) => {
      const gap = Math.hypot(x - (event.clientX - box.left), y - (event.clientY - box.top));
      if (gap < smallest) {
        nearest = c;
        smallest = gap;
      }
    });
    setFocused(nearest);
  }

  return (
    <div
      ref={frame}
      className="map"
      role="img"
      aria-label={label}
      onPointerMove={focusNearest}
      onPointerDown={focusNearest}
      onPointerLeave={() => setFocused(null)}
    >
      <canvas ref={canvas} />
      {capsules.map((capsule, c) => (
        <span
          key={capsule.id}
          ref={(element) => {
            tags.current[c] = element;
          }}
          className="tag"
          data-decided={decided.includes(c)}
          data-focused={c === focused}
          aria-hidden="true"
        >
          <b>{nameOf(copy, capsule)}</b>
          {(featured.includes(c) || c === focused) && <span>{detail(c)}</span>}
        </span>
      ))}
    </div>
  );
}

function fitCanvas(surface: HTMLCanvasElement, context: CanvasRenderingContext2D, width: number, height: number): void {
  const density = Math.min(2, window.devicePixelRatio || 1);
  const pixelWidth = Math.round(width * density);
  const pixelHeight = Math.round(height * density);
  if (surface.width !== pixelWidth || surface.height !== pixelHeight) {
    surface.width = pixelWidth;
    surface.height = pixelHeight;
  }
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, width, height);
}
