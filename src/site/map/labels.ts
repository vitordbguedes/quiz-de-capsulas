import type { Point } from "../../map/layout.ts";

interface LabelRequest {
  readonly tags: readonly (HTMLElement | null)[];
  readonly anchors: readonly Point[];
  /** Quem escolhe lugar primeiro. */
  readonly priority: readonly number[];
  readonly limit: number;
  readonly width: number;
  readonly height: number;
  /** Altura da haste entre o ponto e a etiqueta. */
  readonly gap: number;
  /** O que nenhuma etiqueta pode cobrir: as cápsulas indicadas. */
  readonly keepClear?: readonly Box[];
}

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Haste entre a etiqueta e o ponto dela. */
export interface Stem {
  readonly x: number;
  readonly top: number;
  readonly bottom: number;
}

/**
 * Espeta as etiquetas no mapa sem que uma cubra a outra: cada cápsula, por ordem de importância,
 * tenta uma haste curta e depois uma mais alta. Se não couber, fica só o ponto.
 */
export function placeLabels({
  tags,
  anchors,
  priority,
  limit,
  width,
  height,
  gap,
  keepClear = [],
}: LabelRequest): Stem[] {
  const taken: Box[] = [...keepClear];
  const placed = new Set<number>();
  const stemsDrawn: Stem[] = [];
  for (const c of priority) {
    const tag = tags[c];
    if (!tag || placed.size >= limit) continue;
    const { x, y } = anchors[c];
    const w = tag.offsetWidth;
    const h = tag.offsetHeight;
    const left = Math.min(width - w - 4, Math.max(4, x - w / 2));
    const stems = [gap, gap + h + 6, gap + 2 * h + 12, gap + 3 * h + 18];
    // A primeira nunca some: num mapa baixo demais, ela encosta no topo e chega perto da cápsula.
    const first = c === priority[0];
    for (const stem of stems) {
      const top = Math.max(2, y - stem - h);
      const box = { left, top, right: left + w, bottom: top + h };
      const blocked = box.bottom > height || taken.some((other) => overlaps(box, other));
      if (blocked && !(first && stem === stems[stems.length - 1])) continue;
      taken.push({ left: box.left - 3, top: box.top - 3, right: box.right + 3, bottom: box.bottom + 3 });
      placed.add(c);
      tag.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      stemsDrawn.push({ x, top: top + h, bottom: y });
      break;
    }
  }
  tags.forEach((tag, c) => {
    if (tag) tag.dataset.visible = String(placed.has(c));
  });
  return stemsDrawn;
}
