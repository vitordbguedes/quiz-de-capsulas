import map from "../../data/map.json" with { type: "json" };
import { capsules } from "../engine/catalog.ts";

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Posição de cada cápsula no plano, na ordem do catálogo. Vizinhas no mapa têm perfis parecidos. */
export const positions: readonly Point[] = capsules.map((capsule) => {
  const found = map.positions.find((position) => position.id === capsule.id);
  if (!found) throw new Error(`Cápsula fora do mapa: ${capsule.id}. Rode npm run map.`);
  return found;
});

/** Quanto o plano distorce as distâncias reais entre os perfis (0 seria um mapa perfeito). */
export const distortion = map.stress;

/** Limites da folha, na unidade de distância entre perfis. */
export const sheet = { left: -15.5, right: 16, bottom: -13.5, top: 13.5 } as const;
export const sheetWidth = sheet.right - sheet.left;
export const sheetHeight = sheet.top - sheet.bottom;
