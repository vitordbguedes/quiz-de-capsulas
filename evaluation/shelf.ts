/**
 * Monta prateleiras para cada público simulado e grava data/shelf.json, usado na seção da loja.
 *
 * Metade das pessoas responde ao quiz e serve para planejar; a outra metade mede. Uma pessoa está
 * atendida quando encontra na prateleira pelo menos uma cápsula de que gosta.
 *
 * Uso: npm run shelf
 */
import { writeFileSync } from "node:fs";
import { chooseAssortment, searchAll, searchGreedy } from "../src/engine/assortment.ts";
import { capsules } from "../src/engine/catalog.ts";
import { engine } from "../src/engine/engine.ts";
import { drawTasters, likes, mixes } from "../src/population/tasters.ts";
import { collectAnswers, createWalker, everyCapsule } from "./simulate.ts";

const SEED = 20261228;
const PEOPLE = 4_000;
const LARGEST = 12;
/** Até onde ainda dá para testar todas as combinações e saber qual é a melhor prateleira. */
const PROVABLE = [3, 4, 5, 6];

const round = (value: number) => Number(value.toFixed(4));
const walk = createWalker(engine);

const audiences = mixes.map(({ id }) => {
  const planning = drawTasters(PEOPLE, SEED, id);
  const measuring = drawTasters(PEOPLE, SEED + 1, id);
  const served = (chosen: readonly number[]) =>
    round(measuring.filter((taster) => chosen.some((c) => likes(taster, c))).length / PEOPLE);

  const demand = new Float64Array(capsules.length);
  for (const answers of collectAnswers(planning, SEED)) {
    const { beliefs } = walk(answers, "adaptive", "stop");
    beliefs[beliefs.length - 1].forEach((chance, c) => {
      demand[c] += chance / PEOPLE;
    });
  }

  /** Quanto o atalho das trocas fica abaixo da melhor prateleira possível, em chance de agradar. */
  const everyIndex = capsules.map((_, c) => c);
  const shortfall = PROVABLE.map((size) => {
    const best = searchAll(demand, engine.affinity, everyIndex, [], size).coverage;
    return { size, gap: round(best - searchGreedy(demand, engine.affinity, everyIndex, [], size).coverage) };
  });

  const votes = capsules.map((_, c) => planning.filter((taster) => taster.ranking[c] === 0).length);
  const bestSellers = capsules.map((_, c) => c).sort((a, b) => votes[b] - votes[a]);

  return {
    id,
    demand: Array.from(demand, round),
    shortfall,
    bestSellers: bestSellers.slice(0, LARGEST).map((c) => capsules[c].id),
    sizes: Array.from({ length: LARGEST }, (_, index) => {
      const size = index + 1;
      const { chosen } = chooseAssortment(demand, engine.affinity, { size, allowed: everyCapsule });
      return {
        size,
        chosen: chosen.map((c) => capsules[c].id),
        complementary: served(chosen),
        popular: served(bestSellers.slice(0, size)),
      };
    }),
  };
});

const shelf = { seed: SEED, people: PEOPLE, audiences };
writeFileSync(new URL("../data/shelf.json", import.meta.url), `${JSON.stringify(shelf, null, 1)}\n`);
for (const { id, sizes, shortfall } of audiences) {
  console.log(id, "atalho abaixo do ótimo:", shortfall.map(({ size, gap }) => `${size}: ${gap}`).join(", "));
  console.table(sizes.map(({ size, complementary, popular }) => ({ size, complementary, popular })));
}
