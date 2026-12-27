/**
 * Percorre todas as sequências de respostas que o teste permite, em todas as restrições, e grava
 * data/paths.json. O que ele confere está em `inspect`; qualquer falha interrompe o script.
 *
 * Uso: npm run paths
 */
import { writeFileSync } from "node:fs";
import { approval } from "../src/engine/approval.ts";
import { type Belief, uniformBelief, update } from "../src/engine/belief.ts";
import { capsules } from "../src/engine/catalog.ts";
import { allowedCapsules, engine, highest, stopping } from "../src/engine/engine.ts";
import { valueQuestions } from "../src/engine/questioning.ts";
import { questions } from "../src/engine/questions.ts";

const restrictions = [
  { noMilk: false, noCaffeine: false },
  { noMilk: true, noCaffeine: false },
  { noMilk: false, noCaffeine: true },
  { noMilk: true, noCaffeine: true },
];

let paths = 0;
let longest = 0;
let shortest = Number.POSITIVE_INFINITY;
const reached = new Set<number>();
const lengths = new Array(stopping.maximum + 1).fill(0);

function inspect(belief: Belief, allowed: readonly boolean[], asked: number): void {
  const total = belief.reduce((a, b) => a + b, 0);
  if (Math.abs(total - 1) > 1e-9) throw new Error(`As chances somam ${total}`);
  const chances = approval(belief, engine.affinity).map((chance, c) => (allowed[c] ? chance : 0));
  const best = highest(chances);
  if (!allowed[best]) throw new Error(`${capsules[best].id} viola a restrição`);
  if (!(chances[best] > 0 && chances[best] <= 1)) throw new Error(`Chance inválida: ${chances[best]}`);
  paths++;
  lengths[asked]++;
  longest = Math.max(longest, asked);
  shortest = Math.min(shortest, asked);
  reached.add(best);
}

function explore(belief: Belief, remaining: readonly number[], allowed: readonly boolean[], asked: number): void {
  const values = asked < stopping.maximum ? valueQuestions(belief, remaining, engine.likelihoods, engine.affinity) : [];
  const worthwhile = values.some((value) => value.decision >= stopping.worthwhileGain);
  if (values.length === 0 || (asked >= stopping.minimum && !worthwhile)) {
    inspect(belief, allowed, asked);
    return;
  }
  const { question } = values.reduce((a, b) => (b.information > a.information ? b : a));
  const rest = remaining.filter((candidate) => candidate !== question);
  for (const likelihood of engine.likelihoods[question]) {
    explore(update(belief, likelihood).belief, rest, allowed, asked + 1);
  }
}

const every = questions.map((_, q) => q);
for (const restriction of restrictions) {
  const allowed = allowedCapsules(restriction);
  explore(uniformBelief(allowed), every, allowed, 0);
}

const unreachable = capsules.filter((_, c) => !reached.has(c)).map((capsule) => capsule.id);
if (unreachable.length > 0) throw new Error(`Cápsulas que nenhuma resposta alcança: ${unreachable.join(", ")}`);

const result = { paths, shortest, longest, lengths, reached: reached.size };
writeFileSync(new URL("../data/paths.json", import.meta.url), `${JSON.stringify(result)}\n`);
console.log(result);
