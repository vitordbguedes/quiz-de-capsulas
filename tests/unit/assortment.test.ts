import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { chooseAssortment, coverage } from "../../src/engine/assortment.ts";
import { capsules } from "../../src/engine/catalog.ts";
import { engine } from "../../src/engine/engine.ts";

const everything = capsules.map(() => true);
const demands = fc
  .array(fc.integer({ min: 0, max: 100 }), { minLength: capsules.length, maxLength: capsules.length })
  .filter((weights) => weights.some((weight) => weight > 0))
  .map((weights) => {
    const total = weights.reduce((a, b) => a + b, 0);
    return weights.map((weight) => weight / total);
  });

/** A melhor prateleira de três lugares, olhando as 2.300 possíveis. */
function exhaustive(demand: readonly number[]): number {
  let best = 0;
  for (let a = 0; a < capsules.length; a++)
    for (let b = a + 1; b < capsules.length; b++)
      for (let c = b + 1; c < capsules.length; c++) best = Math.max(best, coverage([a, b, c], demand, engine.affinity));
  return best;
}

describe("a escolha da prateleira", () => {
  it("fica a menos de 1 ponto da busca exaustiva", async () => {
    await fc.assert(
      fc.property(demands, (demand) => {
        const { coverage: found } = chooseAssortment(demand, engine.affinity, { size: 3, allowed: everything });
        expect(exhaustive(demand) - found).toBeLessThan(0.01);
      }),
      { numRuns: 60 },
    );
  });

  it("nunca perde cobertura quando ganha um lugar", async () => {
    await fc.assert(
      fc.property(demands, (demand) => {
        const sizes = [1, 2, 3, 4, 5, 6].map(
          (size) => chooseAssortment(demand, engine.affinity, { size, allowed: everything }).coverage,
        );
        sizes.slice(1).forEach((value, index) => {
          expect(value).toBeGreaterThanOrEqual(sizes[index] - 1e-9);
        });
      }),
      { numRuns: 40 },
    );
  });

  it("respeita as cápsulas travadas e as proibidas", () => {
    const demand = capsules.map(() => 1 / capsules.length);
    const allowed = capsules.map((_, c) => c % 2 === 0);
    const { chosen } = chooseAssortment(demand, engine.affinity, { size: 4, allowed, locked: [2] });
    expect(chosen[0]).toBe(2);
    expect(chosen).toHaveLength(4);
    expect(chosen.every((c) => allowed[c])).toBe(true);
  });
});
