import type { AffinityMatrix } from "./approval.ts";

export interface Assortment {
  /** Índices das cápsulas, na ordem em que entraram. */
  readonly chosen: readonly number[];
  /** Chance de pelo menos uma delas agradar. */
  readonly coverage: number;
}

export interface AssortmentRequest {
  readonly size: number;
  readonly allowed: readonly boolean[];
  /** Cápsulas que entram de qualquer jeito, antes da escolha. */
  readonly locked?: readonly number[];
}

/**
 * Cobertura de um conjunto: para cada favorita possível, conta a melhor cápsula do conjunto,
 * com o peso da chance daquela favorita.
 */
export function coverage(chosen: readonly number[], demand: ArrayLike<number>, affinity: AffinityMatrix): number {
  let total = 0;
  for (let f = 0; f < demand.length; f++) {
    let best = 0;
    for (const c of chosen) best = Math.max(best, affinity[c][f]);
    total += demand[f] * best;
  }
  return total;
}

/**
 * Escolhe o conjunto que mais cobre a demanda.
 *
 * A mesma função monta o trio de prova de uma pessoa e a prateleira de uma loja: muda a demanda,
 * que num caso é a dúvida sobre uma pessoa e no outro é a soma de muitas.
 *
 * Primeiro entra sempre a cápsula que mais acrescenta; depois, trocas uma a uma enquanto houver
 * ganho. docs/avaliacao.md compara o resultado com a busca exaustiva.
 */
export function chooseAssortment(
  demand: ArrayLike<number>,
  affinity: AffinityMatrix,
  { size, allowed, locked = [] }: AssortmentRequest,
): Assortment {
  const candidates = affinity.map((_, c) => c).filter((c) => allowed[c]);
  const target = Math.min(size, candidates.length);
  const chosen = locked.slice(0, target);
  const covered = new Float64Array(demand.length);
  for (const c of chosen) absorb(covered, affinity[c]);

  while (chosen.length < target) {
    let best = -1;
    let bestGain = -1;
    for (const c of candidates) {
      if (chosen.includes(c)) continue;
      const gain = marginalGain(affinity[c], covered, demand);
      if (gain > bestGain) {
        best = c;
        bestGain = gain;
      }
    }
    chosen.push(best);
    absorb(covered, affinity[best]);
  }

  return improveBySwaps(chosen, locked.length, candidates, demand, affinity);
}

/** Quanto a cápsula acrescenta ao que já está coberto. */
export function marginalGain(row: Float64Array, covered: ArrayLike<number>, demand: ArrayLike<number>): number {
  let gain = 0;
  for (let f = 0; f < demand.length; f++) gain += demand[f] * Math.max(0, row[f] - covered[f]);
  return gain;
}

function absorb(covered: Float64Array, row: Float64Array): void {
  for (let f = 0; f < covered.length; f++) covered[f] = Math.max(covered[f], row[f]);
}

function improveBySwaps(
  start: readonly number[],
  lockedCount: number,
  candidates: readonly number[],
  demand: ArrayLike<number>,
  affinity: AffinityMatrix,
): Assortment {
  const chosen = [...start];
  let current = coverage(chosen, demand, affinity);
  let improved = true;
  while (improved) {
    improved = false;
    for (let slot = lockedCount; slot < chosen.length; slot++) {
      for (const candidate of candidates) {
        if (chosen.includes(candidate)) continue;
        const previous = chosen[slot];
        chosen[slot] = candidate;
        const next = coverage(chosen, demand, affinity);
        if (next > current + 1e-12) {
          current = next;
          improved = true;
        } else {
          chosen[slot] = previous;
        }
      }
    }
  }
  return { chosen, coverage: current };
}
