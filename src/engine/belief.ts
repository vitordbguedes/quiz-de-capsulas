import { capsules } from "./catalog.ts";

/** Chance de cada cápsula ser a favorita da pessoa. Soma 1. */
export type Belief = Float64Array;

/** Ponto de partida: nenhuma cápsula permitida tem vantagem sobre outra. */
export function uniformBelief(allowed: readonly boolean[]): Belief {
  const count = allowed.filter(Boolean).length;
  if (count === 0) throw new Error("Nenhuma cápsula atende às restrições");
  return Float64Array.from(capsules, (_, c) => (allowed[c] ? 1 / count : 0));
}

/** Regra de Bayes: multiplica pela chance de cada cápsula gerar a resposta e renormaliza. */
export function update(belief: Belief, likelihood: ArrayLike<number>): { belief: Belief; evidence: number } {
  const next = new Float64Array(belief.length);
  let evidence = 0;
  for (let c = 0; c < belief.length; c++) {
    next[c] = belief[c] * likelihood[c];
    evidence += next[c];
  }
  for (let c = 0; c < next.length; c++) next[c] /= evidence;
  return { belief: next, evidence };
}

/** Entropia em bits. */
export function entropy(belief: Belief): number {
  let bits = 0;
  for (const p of belief) if (p > 0) bits -= p * Math.log2(p);
  return bits;
}

/** Quantas cápsulas ainda disputam, na prática: 25 no começo, perto de 1 na certeza. */
export function contenders(belief: Belief): number {
  return 2 ** entropy(belief);
}
