/** Gerador pseudoaleatório com semente (mulberry32): a mesma semente dá sempre a mesma sequência. */
export interface Random {
  /** Uniforme em [0, 1). */
  next(): number;
  /** Normal padrão. */
  normal(): number;
  /** Inteiro em [0, limit). */
  integer(limit: number): number;
}

export function createRandom(seed: number): Random {
  let state = seed | 0;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    normal: () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()),
    integer: (limit) => Math.floor(next() * limit),
  };
}
