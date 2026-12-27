/**
 * Desenha o mapa: acha, para as cápsulas, posições num plano cujas distâncias imitem as distâncias
 * entre os perfis (escalonamento multidimensional), e mede para que lado cada atributo cresce.
 *
 * Uso: npm run map
 */
import { writeFileSync } from "node:fs";
import { attributeIndex, attributes, capsules, distance } from "../src/engine/catalog.ts";
import { createRandom } from "../src/population/random.ts";

type Point = [number, number];

const count = capsules.length;
const target = capsules.map((a) => capsules.map((b) => distance(a.profile, b.profile)));

/** Quanto o plano distorce as distâncias: 0 é perfeito (stress-1 de Kruskal). */
function stress(points: readonly Point[]): number {
  let error = 0;
  let total = 0;
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < i; j++) {
      const drawn = Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
      error += (target[i][j] - drawn) ** 2;
      total += target[i][j] ** 2;
    }
  }
  return Math.sqrt(error / total);
}

/** Leva cada ponto à média das posições que as outras cápsulas pedem para ele, até estabilizar. */
function relax(points: Point[]): number {
  let previous = Number.POSITIVE_INFINITY;
  for (let round = 0; round < 5000; round++) {
    for (let i = 0; i < count; i++) {
      let x = 0;
      let y = 0;
      for (let j = 0; j < count; j++) {
        if (i === j) continue;
        const dx = points[i][0] - points[j][0];
        const dy = points[i][1] - points[j][1];
        const pull = target[i][j] / (Math.hypot(dx, dy) || 1e-9);
        x += points[j][0] + dx * pull;
        y += points[j][1] + dy * pull;
      }
      points[i] = [x / (count - 1), y / (count - 1)];
    }
    const current = stress(points);
    if (previous - current < 1e-10) return current;
    previous = current;
  }
  return previous;
}

/** Regressão de um atributo sobre o plano: para que lado ele cresce e quanto disso o plano explica. */
function direction(points: readonly Point[], attribute: number) {
  const values = capsules.map((capsule) => capsule.profile[attribute]);
  const average = values.reduce((a, b) => a + b, 0) / count;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  let sxz = 0;
  let syz = 0;
  let szz = 0;
  points.forEach(([x, y], i) => {
    const z = values[i] - average;
    sxx += x * x;
    sxy += x * y;
    syy += y * y;
    sxz += x * z;
    syz += y * z;
    szz += z * z;
  });
  const determinant = sxx * syy - sxy * sxy;
  const dx = (sxz * syy - syz * sxy) / determinant;
  const dy = (syz * sxx - sxz * sxy) / determinant;
  return { angle: Math.atan2(dy, dx), explained: (dx * sxz + dy * syz) / szz };
}

const random = createRandom(7);
let best: { points: Point[]; stress: number } | undefined;
for (let start = 0; start < 80; start++) {
  const points = capsules.map((): Point => [20 * (random.next() - 0.5), 20 * (random.next() - 0.5)]);
  const result = relax(points);
  if (!best || result < best.stress) best = { points, stress: result };
}
if (!best) throw new Error("Nenhuma solução encontrada");

const center: Point = [0, 1].map((axis) => best.points.reduce((sum, p) => sum + p[axis], 0) / count) as Point;
let points = best.points.map(([x, y]): Point => [x - center[0], y - center[1]]);

/** O plano não tem norte: por convenção, leite cresce para a direita e intensidade para cima. */
const turn = -direction(points, attributeIndex("milk")).angle;
points = points.map(([x, y]) => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)]);
if (Math.sin(direction(points, attributeIndex("intensity")).angle) < 0) points = points.map(([x, y]) => [x, -y]);

const round = (value: number, digits = 3) => Number(value.toFixed(digits));
const map = {
  stress: round(best.stress),
  positions: capsules.map((capsule, i) => ({ id: capsule.id, x: round(points[i][0]), y: round(points[i][1]) })),
  directions: attributes.map((attribute, d) => {
    const { angle, explained } = direction(points, d);
    return { id: attribute.id, degrees: round((angle * 180) / Math.PI, 1), explained: round(explained, 2) };
  }),
};
const rows = (items: readonly object[]) => items.map((item) => `    ${JSON.stringify(item)}`).join(",\n");
writeFileSync(
  new URL("../data/map.json", import.meta.url),
  `{\n  "stress": ${map.stress},\n  "positions": [\n${rows(map.positions)}\n  ],\n  "directions": [\n${rows(map.directions)}\n  ]\n}\n`,
);
console.log(`Distorção do plano: ${map.stress}`);
