import {
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { Belief } from "../../engine/belief.ts";
import { capsules } from "../../engine/catalog.ts";
import { type Point, positions } from "../../map/layout.ts";
import { drawRelief, toScreen } from "../../map/relief.ts";
import { heightAt, terrain } from "../../map/terrain.ts";
import type { Locate, ReliefScene } from "../../scene/relief-scene.ts";
import { supports3d } from "../../scene/support.ts";
import { nameOf, useCopy } from "../copy.ts";
import { drawMarkers, drawSheetWords, drawStems, drawTrail, type Palette, printSheet, readPalette } from "./drawing.ts";
import { drawHeat } from "./heat.ts";
import { placeLabels } from "./labels.ts";
import { Motion } from "./motion.ts";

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
  /** Onde pintar o mesmo relevo como calor, atrás do mapa. */
  readonly heat?: RefObject<HTMLCanvasElement | null>;
  readonly label: string;
  /** Segunda linha da etiqueta. */
  readonly detail: (capsule: number) => ReactNode;
}

const TIME = { reshape: 1100, tilt: 1100, build: 2600, land: 1300, settle: 500 };
/** Num mapa estreito, mais etiquetas do que isto cobririam o relevo. */
const NARROW = { width: 480, extraLabels: 2 };
/** Quantos radianos a maquete gira a cada pixel arrastado. */
const SPIN = 0.008;
const none: readonly number[] = [];
const noTrail: readonly Point[] = [];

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
  heat,
  label,
  detail,
}: Props) {
  const copy = useCopy();
  const frame = useRef<HTMLDivElement>(null);
  const model = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const tags = useRef<(HTMLSpanElement | null)[]>([]);
  const anchors = useRef<Point[]>([]);
  const palette = useRef<Palette | null>(null);
  const scene = useRef<ReliefScene | null>(null);
  /** O relevo de onde a animação saiu, para onde vai e o que está na tela agora. */
  const reshaping = useRef({ from: belief, to: belief, ground: terrain(belief), share: 1 });
  const [focused, setFocused] = useState<number | null>(null);
  /** Quem desenha: a cena 3D, o canvas ou, antes de saber, ninguém. */
  const [renderer, setRenderer] = useState<"scene" | "canvas" | null>(null);
  const drag = useRef<{ x: number; turn: number } | null>(null);
  const [turning, setTurning] = useState(false);

  /** Desenha o que os valores de agora mandam. Refeita a cada render para enxergar as propriedades atuais. */
  const paint = useRef<() => void>(() => {});
  const [motion] = useState(
    () =>
      new Motion({ share: 1, tilt: view === "relief" ? 1 : 0, turn: 0, built: 0, landed: 0 }, () => paint.current()),
  );
  const choice = decided.join();

  useLayoutEffect(() => {
    paint.current = () => {
      const box = frame.current;
      const surface = overlay.current;
      const context = surface?.getContext("2d");
      if (!box || !surface || !context || box.clientWidth === 0 || renderer === null) return;
      palette.current ??= readPalette(box);
      const colors = palette.current;
      const { clientWidth: width, clientHeight: height } = box;
      const { share, tilt, turn, built, landed } = motion.values;
      const shape = reshaping.current;
      if (shape.share !== share) {
        shape.ground = terrain(share === 1 ? shape.to : between(shape.from, shape.to, share));
        shape.share = share;
      }
      const { ground } = shape;
      if (heat?.current) drawHeat(heat.current, ground);
      fitCanvas(surface, context, width, height);

      let locate: Locate;
      if (scene.current) {
        locate = scene.current.draw(
          { ground, tilt, turn, built, landed, allowed, decided, focused },
          width,
          height,
        );
      } else {
        const projection = drawRelief(context, ground, { tilt, width, height }, colors, (sheet) =>
          drawSheetWords(context, sheet, colors, copy.map),
        );
        locate = (point) => toScreen(point, heightAt(ground, point), projection);
      }
      const settled = scene.current ? built > 0.98 : true;
      anchors.current = positions.map((point) => locate(point, 0.5));
      if (trail.length > 1 && settled) drawTrail(context, trail, (point) => locate(point), colors);

      const byHeight = capsules.map((_, c) => c).filter((c) => allowed[c]);
      byHeight.sort((a, b) => heights[b] - heights[a]);
      const guaranteed = focused === null ? featured : [focused, ...featured];
      const extra = width < NARROW.width ? Math.min(extraLabels, NARROW.extraLabels) : extraLabels;
      const stems = placeLabels({
        tags: tags.current,
        anchors: positions.map((point, c) => locate(point, decided.includes(c) ? 1.5 : 1)),
        priority: extra === 0 ? guaranteed : [...new Set([...guaranteed, ...byHeight])],
        limit: settled ? new Set(guaranteed).size + extra : 0,
        width,
        height,
        gap: 10 + 14 * tilt,
      });
      drawStems(context, stems, colors);
      if (!scene.current) drawMarkers(context, { points: anchors.current, allowed, decided, heights, colors });
    };
    motion.refresh();
  });

  useEffect(() => {
    const shape = reshaping.current;
    if (shape.to === belief) return;
    shape.from = shape.share === 1 ? shape.to : between(shape.from, shape.to, Math.max(0, shape.share));
    shape.to = belief;
    shape.share = -1;
    motion.values.share = 0;
    motion.to("share", 1, TIME.reshape);
  }, [belief, motion]);

  useEffect(() => {
    motion.to("tilt", view === "relief" ? 1 : 0, TIME.tilt);
  }, [view, motion]);

  // A cápsula indicada chega ao cume depois que ele termina de subir.
  useEffect(() => {
    motion.values.landed = 0;
    if (choice) motion.to("landed", 1, TIME.land);
  }, [choice, motion]);

  const print = useEffectEvent((context: CanvasRenderingContext2D, pixelsPerCell: number) => {
    if (palette.current) printSheet(context, pixelsPerCell, palette.current, copy.map);
  });

  useEffect(() => {
    const box = frame.current;
    const canvas = model.current;
    if (!box || !canvas) return;
    let gone = false;

    async function start(box: HTMLDivElement, canvas: HTMLCanvasElement) {
      palette.current ??= readPalette(box);
      if (supports3d()) {
        try {
          const [{ createReliefScene }] = await Promise.all([
            import("../../scene/relief-scene.ts"),
            document.fonts.load("600 40px 'Bitter Variable'"),
          ]);
          if (gone) return;
          scene.current = createReliefScene(canvas, palette.current, print);
          canvas.addEventListener("webglcontextlost", () => {
            scene.current = null;
            setRenderer("canvas");
          });
          setRenderer("scene");
          motion.to("built", 1, TIME.build);
          return;
        } catch (error) {
          console.warn("Sem a cena 3D, o relevo segue em canvas.", error);
        }
      }
      if (!gone) setRenderer("canvas");
    }

    // A cena só é montada quando o mapa está para aparecer.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        start(box, canvas);
      },
      { rootMargin: "120px" },
    );
    near.observe(box);
    const observer = new ResizeObserver(() => motion.refresh());
    observer.observe(box);
    document.fonts.ready.then(() => motion.refresh());
    return () => {
      gone = true;
      near.disconnect();
      observer.disconnect();
      motion.stop();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [motion]);

  function focusNearest(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    if (drag.current) {
      motion.to("turn", drag.current.turn - (event.clientX - drag.current.x) * SPIN, 0);
      return;
    }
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

  function grab(event: PointerEvent<HTMLDivElement>) {
    focusNearest(event);
    if (renderer !== "scene" || view === "plan") return;
    drag.current = { x: event.clientX, turn: motion.values.turn };
    setTurning(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function release() {
    drag.current = null;
    setTurning(false);
  }

  return (
    <div
      ref={frame}
      className="map"
      role="img"
      aria-label={label}
      data-renderer={renderer}
      data-turning={turning}
      onPointerMove={focusNearest}
      onPointerDown={grab}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={() => setFocused(null)}
    >
      <canvas ref={model} className="map-model" />
      <canvas ref={overlay} />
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
