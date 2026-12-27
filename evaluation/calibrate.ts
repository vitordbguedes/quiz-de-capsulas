/**
 * Escolhe os quatro parâmetros do motor.
 *
 * Testa uma grade de valores em pessoas simuladas que não entram na avaliação e fica com a que
 * melhor prevê, para cada par pessoa e cápsula, se a cápsula agrada (menor perda logarítmica).
 * Com dados de uma prova real, só a origem das pessoas muda.
 *
 * Uso: npm run calibrate
 */
import { writeFileSync } from "node:fs";
import { approval } from "../src/engine/approval.ts";
import type { Calibration } from "../src/engine/calibration.ts";
import { createEngine } from "../src/engine/engine.ts";
import { drawTasters, likes } from "../src/population/tasters.ts";
import { collectAnswers, createWalker } from "./simulate.ts";

const TRAINING_SEED = 101;
const PEOPLE = 3000;

const grid = {
  answerNoise: [1.8, 2.2, 2.6],
  lapse: [0.04, 0.08, 0.12],
  tolerance: [7, 7.5, 8, 8.5],
  toleranceShape: [2, 3, 4, 5],
};

const tasters = drawTasters(PEOPLE, TRAINING_SEED);
const answers = collectAnswers(tasters, TRAINING_SEED * 1000);

function predictionLoss(calibration: Calibration): number {
  const engine = createEngine(calibration);
  const walk = createWalker(engine);
  let loss = 0;
  let pairs = 0;
  tasters.forEach((taster, index) => {
    const { beliefs } = walk(answers[index], "adaptive", "stop");
    approval(beliefs[beliefs.length - 1], engine.affinity).forEach((chance, capsule) => {
      const hit = likes(taster, capsule) ? chance : 1 - chance;
      loss -= Math.log(Math.max(1e-6, hit));
      pairs++;
    });
  });
  return loss / pairs;
}

const results: { calibration: Calibration; loss: number }[] = [];
for (const answerNoise of grid.answerNoise)
  for (const lapse of grid.lapse)
    for (const tolerance of grid.tolerance)
      for (const toleranceShape of grid.toleranceShape) {
        const calibration = { answerNoise, lapse, tolerance, toleranceShape };
        results.push({ calibration, loss: predictionLoss(calibration) });
      }

results.sort((a, b) => a.loss - b.loss);
for (const { calibration, loss } of results.slice(0, 5)) console.log(loss.toFixed(4), JSON.stringify(calibration));

const file = new URL("../data/calibration.json", import.meta.url);
writeFileSync(file, `${JSON.stringify(results[0].calibration, null, 2)}\n`);
console.log(`Gravado em data/calibration.json, entre ${results.length} combinações.`);
