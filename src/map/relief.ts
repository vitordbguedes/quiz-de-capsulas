import type { Point } from "./layout.ts";
import { css, heightColor, shade } from "./roast.ts";
import { CONTOUR_INTERVAL, columns, contourLines, GROUND, levels, type Ring, rows, toCells } from "./terrain.ts";

/** De onde se olha a folha: 0 é a planta, vista de cima; 1 é a maquete, vista de lado. */
export interface Camera {
  readonly tilt: number;
  /** Área livre para o desenho, em pixels CSS. */
  readonly width: number;
  readonly height: number;
}

export interface Projection {
  /** Transformação do plano, na ordem do canvas: a, b, c, d, e, f. */
  readonly plane: readonly [number, number, number, number, number, number];
  /** Quantos pixels sobe a altura 1. */
  readonly rise: number;
}

const TURN = (-24 * Math.PI) / 180;
const FLATTEN = 0.6;
const RISE = 0.44;
const SLAB = 0.03;
const LIGHT = { x: -0.8, y: -0.6 };

const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/** Encaixa a folha, já girada e inclinada, na área disponível. */
export function project({ tilt, width, height }: Camera): Projection {
  const angle = TURN * tilt;
  const squash = mix(1, FLATTEN, tilt);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const corners = [
    [0, 0],
    [columns, 0],
    [columns, rows],
    [0, rows],
  ].map(([x, y]) => [x * cos - y * sin, (x * sin + y * cos) * squash]);
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const spanX = Math.max(...xs) - left;
  const spanY = Math.max(...ys) - top;
  const headroom = mix(0, RISE * columns * 0.58, tilt);
  const slab = mix(0, SLAB * columns, tilt);
  const scale = Math.min(width / spanX, height / (spanY + headroom + slab));
  const offsetX = (width - spanX * scale) / 2 - left * scale;
  const offsetY = (height - (spanY + headroom + slab) * scale) / 2 + (headroom - top) * scale;
  return {
    plane: [cos * scale, sin * squash * scale, -sin * scale, cos * squash * scale, offsetX, offsetY],
    rise: RISE * columns * scale * tilt,
  };
}

/** Leva um ponto do mapa, a uma altura, para a tela. */
export function toScreen(point: Point, height: number, { plane, rise }: Projection): Point {
  const cell = toCells(point);
  return {
    x: plane[0] * cell.x + plane[2] * cell.y + plane[4],
    y: plane[1] * cell.x + plane[3] * cell.y + plane[5] - lift(height) * rise,
  };
}

/** Quanto um ponto fica acima da folha. */
const lift = (height: number) => Math.max(0, height - GROUND);

export interface ReliefColors {
  readonly ground: string;
  readonly groundSide: string;
  readonly grid: string;
}

export function drawRelief(
  context: CanvasRenderingContext2D,
  heights: Float32Array,
  camera: Camera,
  colors: ReliefColors,
  /** O que vai impresso na folha, por baixo do relevo. */
  print?: (projection: Projection) => void,
): Projection {
  const projection = project(camera);
  const { plane, rise } = projection;
  const at = (x: number, y: number): [number, number] => [
    plane[0] * x + plane[2] * y + plane[4],
    plane[1] * x + plane[3] * y + plane[5],
  ];

  drawSlab(context, at, camera, colors);
  drawGraticule(context, at, colors);
  print?.(projection);

  const step = CONTOUR_INTERVAL * rise;
  contourLines(heights).forEach((rings, index) => {
    if (rings.length === 0) return;
    const level = levels[index];
    const color = heightColor(level);
    const outline = rings.map((ring) => ring.map(([x, y]) => at(x, y)));
    const top = lift(level) * rise;
    if (step > 0.5) {
      drawShadow(context, outline, top - step, step);
      drawWalls(context, outline, rings, top - step, step, color);
    }
    context.beginPath();
    for (const ring of outline) trace(context, ring, -top);
    context.fillStyle = css(color);
    context.fill();
    const indexLine = Math.round(level * 100) % 25 === 0;
    context.strokeStyle = css(shade(color, level < 0.45 ? -0.34 : 0.26));
    context.lineWidth = indexLine ? 1.6 : 0.7;
    context.stroke();
  });
  return projection;
}

type Place = (x: number, y: number) => [number, number];

function trace(context: CanvasRenderingContext2D, ring: readonly (readonly [number, number])[], shift: number): void {
  ring.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y + shift);
    else context.lineTo(x, y + shift);
  });
  context.closePath();
}

function drawSlab(context: CanvasRenderingContext2D, at: Place, camera: Camera, colors: ReliefColors): void {
  const corners = [at(0, 0), at(columns, 0), at(columns, rows), at(0, rows)];
  const thickness =
    SLAB * columns * Math.hypot(...(at(1, 0).map((v, i) => v - at(0, 0)[i]) as [number, number])) * camera.tilt;
  if (thickness > 0.5) {
    context.beginPath();
    const [, right, bottom, left] = corners;
    context.moveTo(...left);
    context.lineTo(...bottom);
    context.lineTo(...right);
    context.lineTo(right[0], right[1] + thickness);
    context.lineTo(bottom[0], bottom[1] + thickness);
    context.lineTo(left[0], left[1] + thickness);
    context.closePath();
    context.fillStyle = colors.groundSide;
    context.fill();
  }
  context.beginPath();
  trace(context, corners, 0);
  context.fillStyle = colors.ground;
  context.fill();
}

/** Malha de referência: uma linha a cada quatro unidades de distância entre perfis. */
function drawGraticule(context: CanvasRenderingContext2D, at: Place, colors: ReliefColors): void {
  const spacing = 16;
  context.beginPath();
  for (let x = spacing; x < columns; x += spacing) {
    context.moveTo(...at(x, 0));
    context.lineTo(...at(x, rows));
  }
  for (let y = spacing; y < rows; y += spacing) {
    context.moveTo(...at(0, y));
    context.lineTo(...at(columns, y));
  }
  context.strokeStyle = colors.grid;
  context.lineWidth = 0.8;
  context.stroke();
}

/** Sombra curta de cada degrau sobre o de baixo. */
function drawShadow(
  context: CanvasRenderingContext2D,
  outline: readonly (readonly [number, number])[][],
  floor: number,
  step: number,
): void {
  context.beginPath();
  for (const ring of outline) {
    trace(
      context,
      ring.map(([x, y]) => [x + step * 0.7, y + step * 0.35] as const),
      -floor,
    );
  }
  context.fillStyle = "rgb(20 10 5 / 0.16)";
  context.fill();
}

const FACES = 10;

/** Laterais do degrau, separadas em faixas pela direção em que cada trecho recebe luz. */
function drawWalls(
  context: CanvasRenderingContext2D,
  outline: readonly (readonly [number, number])[][],
  rings: readonly Ring[],
  floor: number,
  step: number,
  color: readonly [number, number, number],
): void {
  const faces = Array.from({ length: FACES }, () => new Path2D());
  const used = new Array(FACES).fill(false);
  outline.forEach((points, r) => {
    const turn = Math.sign(area(rings[r])) || 1;
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[i + 1];
      const length = Math.hypot(x2 - x1, y2 - y1);
      if (length < 1e-6) continue;
      const nx = (turn * (y2 - y1)) / length;
      const ny = (-turn * (x2 - x1)) / length;
      if (ny < -0.05) continue;
      const lit = (nx * LIGHT.x + ny * LIGHT.y + 1) / 2;
      const face = Math.min(FACES - 1, Math.max(0, Math.floor(lit * FACES)));
      const [ax, ay, bx, by] = x1 < x2 ? [x1, y1, x2, y2] : [x2, y2, x1, y1];
      const path = faces[face];
      path.moveTo(ax, ay - floor + 0.4);
      path.lineTo(bx + 0.4, by - floor + 0.4);
      path.lineTo(bx + 0.4, by - floor - step - 0.4);
      path.lineTo(ax, ay - floor - step - 0.4);
      path.closePath();
      used[face] = true;
    }
  });
  faces.forEach((path, face) => {
    if (!used[face]) return;
    context.fillStyle = css(shade(color, -0.42 + (face / (FACES - 1)) * 0.4));
    context.fill(path);
  });
}

function area(ring: Ring): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return sum;
}
