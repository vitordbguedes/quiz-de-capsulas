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

/** Acima deste número de combinações, a busca completa deixa de ser instantânea no navegador. */
const EXHAUSTIVE_LIMIT = 15_000;

/**
 * Escolhe o conjunto que mais cobre a demanda.
 *
 * A mesma função monta o trio de prova de uma pessoa e a prateleira de uma loja: muda a demanda,
 * que num caso é a dúvida sobre uma pessoa e no outro é a soma de muitas.
 *
 * Quando as combinações são poucas (até quatro lugares), testa todas. Acima disso, põe sempre a
 * cápsula que mais acrescenta e depois faz trocas enquanto houver ganho. docs/avaliacao.md mede a
 * distância entre os dois jeitos.
 */
export function chooseAssortment(
  demand: ArrayLike<number>,
  affinity: AffinityMatrix,
  { size, allowed, locked = [] }: AssortmentRequest,
): Assortment {
  const candidates = affinity.map((_, c) => c).filter((c) => allowed[c] && !locked.includes(c));
  const fixed = locked.slice(0, size);
  const free = Math.min(size - fixed.length, candidates.length);
  return combinations(candidates.length, free) <= EXHAUSTIVE_LIMIT
    ? searchAll(demand, affinity, candidates, fixed, free)
    : searchGreedy(demand, affinity, candidates, fixed, free);
}

function combinations(total: number, picked: number): number {
  let count = 1;
  for (let i = 1; i <= picked; i++) count = (count * (total - picked + i)) / i;
  return count;
}

export function searchAll(
  demand: ArrayLike<number>,
  affinity: AffinityMatrix,
  candidates: readonly number[],
  fixed: readonly number[],
  free: number,
): Assortment {
  let best: Assortment = { chosen: fixed, coverage: coverage(fixed, demand, affinity) };
  const start = new Float64Array(demand.length);
  for (const c of fixed) absorb(start, affinity[c]);

  const extend = (chosen: readonly number[], covered: Float64Array, from: number) => {
    const missing = free - (chosen.length - fixed.length);
    if (missing === 0) {
      let total = 0;
      for (let f = 0; f < demand.length; f++) total += demand[f] * covered[f];
      if (total > best.coverage + 1e-12 || best.chosen.length < chosen.length) best = { chosen, coverage: total };
      return;
    }
    for (let i = from; i <= candidates.length - missing; i++) {
      const next = covered.slice();
      absorb(next, affinity[candidates[i]]);
      extend([...chosen, candidates[i]], next, i + 1);
    }
  };
  extend(fixed, start, 0);
  return { ...best, chosen: [...fixed, ...byContribution(best.chosen.slice(fixed.length), start, demand, affinity)] };
}

/** Ordena as escolhidas por quanto cada uma acrescenta: a lista começa pela que mais importa. */
function byContribution(
  chosen: readonly number[],
  start: Float64Array,
  demand: ArrayLike<number>,
  affinity: AffinityMatrix,
): number[] {
  const covered = start.slice();
  const waiting = [...chosen];
  const ordered: number[] = [];
  while (waiting.length > 0) {
    const gains = waiting.map((c) => marginalGain(affinity[c], covered, demand));
    const [next] = waiting.splice(gains.indexOf(Math.max(...gains)), 1);
    absorb(covered, affinity[next]);
    ordered.push(next);
  }
  return ordered;
}

export function searchGreedy(
  demand: ArrayLike<number>,
  affinity: AffinityMatrix,
  candidates: readonly number[],
  fixed: readonly number[],
  free: number,
): Assortment {
  const chosen = [...fixed];
  const covered = new Float64Array(demand.length);
  for (const c of fixed) absorb(covered, affinity[c]);
  while (chosen.length < fixed.length + free) {
    const waiting = candidates.filter((c) => !chosen.includes(c));
    const gains = waiting.map((c) => marginalGain(affinity[c], covered, demand));
    const next = waiting[gains.indexOf(Math.max(...gains))];
    chosen.push(next);
    absorb(covered, affinity[next]);
  }
  return improveBySwaps(chosen, fixed.length, candidates, demand, affinity);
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
