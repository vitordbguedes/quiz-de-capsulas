import { contours } from "d3-contour";
import { tolerance } from "../engine/approval.ts";
import type { Belief } from "../engine/belief.ts";
import { capsules } from "../engine/catalog.ts";
import { engine } from "../engine/engine.ts";
import { type Point, positions, sheet, sheetHeight, sheetWidth } from "./layout.ts";

const CELLS_PER_UNIT = 4;
export const columns = Math.round(sheetWidth * CELLS_PER_UNIT);
export const rows = Math.round(sheetHeight * CELLS_PER_UNIT);

/** Distância entre curvas de nível, em chance de agradar. */
export const CONTOUR_INTERVAL = 0.05;
/** Abaixo desta chance é chão: o relevo só começa um degrau acima. */
export const GROUND = 0.05;
export const levels = Array.from({ length: 18 }, (_, index) => GROUND + (index + 1) * CONTOUR_INTERVAL);

/** Alcance e folga do ajuste que aproxima o relevo da altura calculada para cada cápsula. */
const ANCHOR_REACH = 3;
const ANCHOR_SLACK = 0.35;
const anchor = (gap: number) => Math.exp(-((gap / ANCHOR_REACH) ** 2));

/** O relevo desce até o chão antes da borda, no trecho da folha em que não há cápsulas. */
const EDGE = { ground: 0.6, untouched: 4.2 };

function nearEdge({ x, y }: Point): number {
  const margin = Math.min(x - sheet.left, sheet.right - x, y - sheet.bottom, sheet.top - y);
  const share = Math.min(1, Math.max(0, (margin - EDGE.ground) / (EDGE.untouched - EDGE.ground)));
  return share * share * (3 - 2 * share);
}

const gapBetween = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Uma superfície para cada favorita possível. O relevo de uma pessoa é a média delas, com o peso
 * da chance de cada favorita.
 *
 * Em qualquer ponto, a altura é a chance de agradar de uma cápsula que ficasse ali. Como o plano
 * distorce um pouco as distâncias, cada superfície recebe uma correção suave que a aproxima do que
 * o motor calculou para as cápsulas de verdade. Como em qualquer carta, a cota é exata e a curva
 * de nível é interpolada.
 */
const surfaces = buildSurfaces();

function buildSurfaces(): readonly Float32Array[] {
  const inverse = invert(
    positions.map((a) => positions.map((b) => anchor(gapBetween(a, b)) + (a === b ? ANCHOR_SLACK : 0))),
  );
  return capsules.map((_, favorite) => {
    const flat = (point: Point) => tolerance(gapBetween(point, positions[favorite]));
    const missing = positions.map((point, c) => engine.affinity[c][favorite] - flat(point));
    const correction = inverse.map((row) => row.reduce((sum, value, c) => sum + value * missing[c], 0));
    const surface = new Float32Array(columns * rows);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const point = cellCenter(column, row);
        let height = flat(point);
        for (let c = 0; c < positions.length; c++) height += correction[c] * anchor(gapBetween(point, positions[c]));
        surface[row * columns + column] = height * nearEdge(point);
      }
    }
    return surface;
  });
}

function cellCenter(column: number, row: number): Point {
  return {
    x: sheet.left + ((column + 0.5) / columns) * sheetWidth,
    y: sheet.top - ((row + 0.5) / rows) * sheetHeight,
  };
}

/** Altura do relevo em cada célula da folha. */
export function terrain(belief: Belief, into: Float32Array = new Float32Array(columns * rows)): Float32Array {
  into.fill(0);
  belief.forEach((chance, favorite) => {
    if (chance < 1e-5) return;
    const surface = surfaces[favorite];
    for (let cell = 0; cell < into.length; cell++) into[cell] += chance * surface[cell];
  });
  return into;
}

export type Ring = readonly (readonly number[])[];

/** Área fechada por uma curva de nível: o contorno e, depois dele, os buracos. */
export type Plate = readonly Ring[];

/** O que fica acima de cada nível, em células da folha. */
export function contourPlates(heights: Float32Array): readonly (readonly Plate[])[] {
  return contours()
    .size([columns, rows])
    .thresholds(levels)(heights as unknown as number[])
    .map((level) => level.coordinates);
}

/** Curvas de nível do relevo, sem separar contorno de buraco. */
export function contourLines(heights: Float32Array): readonly (readonly Ring[])[] {
  return contourPlates(heights).map((plates) => plates.flat());
}

/** Altura do relevo num ponto qualquer, por interpolação entre as células vizinhas. */
export function heightAt(heights: Float32Array, point: Point): number {
  const cell = toCells(point);
  const x = Math.min(columns - 1.001, Math.max(0, cell.x - 0.5));
  const y = Math.min(rows - 1.001, Math.max(0, cell.y - 0.5));
  const column = Math.floor(x);
  const row = Math.floor(y);
  const dx = x - column;
  const dy = y - row;
  const read = (c: number, r: number) => heights[r * columns + c];
  const top = read(column, row) * (1 - dx) + read(column + 1, row) * dx;
  const bottom = read(column, row + 1) * (1 - dx) + read(column + 1, row + 1) * dx;
  return top * (1 - dy) + bottom * dy;
}

/** Converte um ponto do mapa em células da folha. */
export function toCells(point: Point): Point {
  return {
    x: ((point.x - sheet.left) / sheetWidth) * columns,
    y: ((sheet.top - point.y) / sheetHeight) * rows,
  };
}

function invert(matrix: readonly (readonly number[])[]): number[][] {
  const size = matrix.length;
  const work = matrix.map((row, i) => [...row, ...row.map((_, j) => (i === j ? 1 : 0))]);
  for (let pivot = 0; pivot < size; pivot++) {
    let strongest = pivot;
    for (let row = pivot + 1; row < size; row++) {
      if (Math.abs(work[row][pivot]) > Math.abs(work[strongest][pivot])) strongest = row;
    }
    [work[pivot], work[strongest]] = [work[strongest], work[pivot]];
    const scale = work[pivot][pivot];
    work[pivot] = work[pivot].map((value) => value / scale);
    for (let row = 0; row < size; row++) {
      if (row === pivot) continue;
      const factor = work[row][pivot];
      work[row] = work[row].map((value, column) => value - factor * work[pivot][column]);
    }
  }
  return work.map((row) => row.slice(size));
}
