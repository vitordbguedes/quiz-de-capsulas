import type { Point } from "../../map/layout.ts";
import type { Projection, ReliefColors } from "../../map/relief.ts";
import { columns, rows } from "../../map/terrain.ts";
import type { Stem } from "./labels.ts";

export interface Palette extends ReliefColors {
  readonly paper: string;
  readonly ink: string;
  readonly ripe: string;
  readonly words: string;
  /** Fundo das etiquetas, e do caminho por cima do relevo. */
  readonly tag: string;
  /** Texto das etiquetas, hastes e contornos em cima da folha, que é clara nos dois temas. */
  readonly tagInk: string;
  readonly stem: string;
}

/** As cores moram na folha de estilo. O canvas as lê de lá para não haver duas versões. */
export function readPalette(element: Element): Palette {
  const style = getComputedStyle(element);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return {
    ground: read("--sheet"),
    groundSide: read("--sheet-side"),
    grid: read("--sheet-grid"),
    paper: read("--paper"),
    ink: read("--ink"),
    ripe: read("--ripe"),
    words: read("--sheet-words"),
    tag: read("--tag"),
    tagInk: read("--tag-ink"),
    stem: read("--stem"),
  };
}

interface Markers {
  readonly points: readonly Point[];
  readonly allowed: readonly boolean[];
  readonly decided: readonly number[];
  readonly heights: ArrayLike<number>;
  readonly colors: Palette;
}

/** Malha de referência e nome dos lados, impressos na folha da maquete 3D. */
export function printSheet(
  context: CanvasRenderingContext2D,
  pixelsPerCell: number,
  colors: Palette,
  words: SheetWords,
): void {
  const SPACING = 16;
  context.save();
  context.scale(pixelsPerCell, pixelsPerCell);
  context.beginPath();
  for (let x = SPACING; x < columns; x += SPACING) {
    context.moveTo(x, 0);
    context.lineTo(x, rows);
  }
  for (let y = SPACING; y < rows; y += SPACING) {
    context.moveTo(0, y);
    context.lineTo(columns, y);
  }
  context.lineWidth = 0.16;
  context.strokeStyle = colors.grid;
  context.stroke();
  context.restore();
  const plane = [pixelsPerCell, 0, 0, pixelsPerCell, 0, 0] as const;
  drawSheetWords(context, { plane, rise: 0 }, colors, words);
}

export function drawStems(context: CanvasRenderingContext2D, stems: readonly Stem[], colors: Palette): void {
  context.beginPath();
  for (const { x, top, bottom } of stems) {
    const crisp = Math.round(x) + 0.5;
    context.moveTo(crisp, top);
    context.lineTo(crisp, bottom);
  }
  context.lineWidth = 1;
  context.strokeStyle = colors.stem;
  context.stroke();
}

/** Um ponto por cápsula; um x nas que as restrições eliminam; amarelo nas decididas. */
export function drawMarkers(context: CanvasRenderingContext2D, markers: Markers): void {
  const { points, allowed, decided, heights, colors } = markers;
  points.forEach(({ x, y }, c) => {
    context.beginPath();
    if (!allowed[c]) {
      context.moveTo(x - 3.2, y - 3.2);
      context.lineTo(x + 3.2, y + 3.2);
      context.moveTo(x + 3.2, y - 3.2);
      context.lineTo(x - 3.2, y + 3.2);
      context.lineWidth = 1.5;
      context.strokeStyle = colors.words;
      context.stroke();
      return;
    }
    const chosen = decided.includes(c);
    context.arc(x, y, chosen ? 6.5 : 3, 0, 2 * Math.PI);
    // Acima de 30% o relevo já é escuro e o ponto precisa ser claro.
    context.fillStyle = chosen ? colors.ripe : heights[c] > 0.3 ? colors.tag : colors.tagInk;
    context.fill();
    if (!chosen) return;
    context.lineWidth = 2;
    context.strokeStyle = colors.tagInk;
    context.stroke();
  });
}

/** Caminho da dúvida por cima do relevo, com o número da resposta em cada parada. */
export function drawTrail(
  context: CanvasRenderingContext2D,
  trail: readonly Point[],
  onTerrain: (point: Point) => Point,
  colors: Palette,
): void {
  const PIECES = 14;
  context.beginPath();
  trail.forEach((point, index) => {
    const previous = trail[Math.max(0, index - 1)];
    for (let piece = index === 0 ? PIECES : 1; piece <= PIECES; piece++) {
      const share = piece / PIECES;
      const spot = onTerrain({
        x: previous.x + (point.x - previous.x) * share,
        y: previous.y + (point.y - previous.y) * share,
      });
      if (index === 0) context.moveTo(spot.x, spot.y);
      else context.lineTo(spot.x, spot.y);
    }
  });
  context.setLineDash([5, 4]);
  context.lineWidth = 2;
  context.strokeStyle = colors.tag;
  context.stroke();
  context.setLineDash([]);

  let last: Point | null = null;
  trail.slice(1, -1).forEach((point, index) => {
    const spot = onTerrain(point);
    if (last && Math.hypot(spot.x - last.x, spot.y - last.y) < 19) return;
    last = spot;
    context.beginPath();
    context.arc(spot.x, spot.y, 8.5, 0, 2 * Math.PI);
    context.fillStyle = colors.tag;
    context.fill();
    context.fillStyle = colors.tagInk;
    context.font = "700 11px 'Bitter Variable', serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(`${index + 1}`, spot.x, spot.y + 0.5);
  });
}

export interface SheetWords {
  readonly west: string;
  readonly east: string;
  readonly north: string;
  readonly south: string;
}

/**
 * O que cresce para cada lado, impresso na própria folha: acompanha a inclinação dela. Fica nos
 * trechos da borda que o relevo não cobre quando a folha é vista de lado.
 */
export function drawSheetWords(
  context: CanvasRenderingContext2D,
  { plane }: Projection,
  colors: Palette,
  words: SheetWords,
): void {
  const MARGIN = 3;
  const CORNER = 5;
  context.save();
  context.transform(...plane);
  context.fillStyle = colors.words;
  context.font = "600 3.4px 'Bitter Variable', serif";
  context.textBaseline = "middle";
  context.textAlign = "center";
  context.fillText(words.south, columns / 2, rows - MARGIN);
  context.textAlign = "right";
  context.fillText(words.north, columns - CORNER, MARGIN);
  context.textAlign = "left";
  context.translate(MARGIN, rows - CORNER);
  context.rotate(-Math.PI / 2);
  context.fillText(words.west, 0, 0);
  context.fillText(words.east, 0, columns - 2 * MARGIN);
  context.restore();
}

/** Apaga o que passa na frente de uma cápsula em pé, dado o ponto do chão e o do topo dela. */
export function clearCapsule(context: CanvasRenderingContext2D, foot: Point, top: Point): void {
  const height = Math.hypot(top.x - foot.x, top.y - foot.y);
  context.save();
  context.globalCompositeOperation = "destination-out";
  context.beginPath();
  context.ellipse((foot.x + top.x) / 2, (foot.y + top.y) / 2, height * 0.52, height * 0.62, 0, 0, 2 * Math.PI);
  context.fill();
  context.restore();
}
