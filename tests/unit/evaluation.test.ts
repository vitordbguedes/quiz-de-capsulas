import { describe, expect, it } from "vitest";
import results from "../../data/evaluation.json" with { type: "json" };
import { bestCapsule, collectAnswers, createWalker } from "../../evaluation/simulate.ts";
import { capsules } from "../../src/engine/catalog.ts";
import { engine } from "../../src/engine/engine.ts";
import { drawTasters, likes, mixes } from "../../src/population/tasters.ts";

const PEOPLE = 3000;

describe("as pessoas simuladas", () => {
  it("são as mesmas para a mesma semente", () => {
    expect(drawTasters(20, 7)).toEqual(drawTasters(20, 7));
    expect(drawTasters(20, 7)).not.toEqual(drawTasters(20, 8));
  });

  it("vêm de públicos cujas fatias somam 1", () => {
    for (const { shares } of mixes) expect(shares.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
  });

  it("têm um ranking completo das cápsulas", () => {
    const [taster] = drawTasters(1, 3);
    expect([...taster.ranking].sort((a, b) => a - b)).toEqual(capsules.map((_, c) => c));
  });
});

describe("a qualidade do motor", () => {
  // Uma mudança no catálogo ou nas perguntas que piore a indicação derruba este teste.
  const tasters = drawTasters(PEOPLE, 5);
  const answers = collectAnswers(tasters, 5);
  const walk = createWalker(engine);
  const run = (strategy: "adaptive" | "fixed", until: "stop" | number) => {
    let hits = 0;
    let asked = 0;
    tasters.forEach((taster, index) => {
      const path = walk(answers[index], strategy, until);
      asked += path.asked.length;
      if (likes(taster, bestCapsule(path.beliefs[path.beliefs.length - 1], engine))) hits++;
    });
    return { liked: hits / PEOPLE, asked: asked / PEOPLE };
  };

  it("fica perto do resultado publicado, em pessoas que ele nunca viu", () => {
    const { liked, asked } = run("adaptive", "stop");
    expect(Math.abs(liked - results.headline.liked)).toBeLessThan(0.02);
    expect(Math.abs(asked - results.length.mean)).toBeLessThan(0.15);
  });

  it("acerta mais com 4 perguntas escolhidas do que com 4 em ordem fixa", () => {
    expect(run("adaptive", 4).liked).toBeGreaterThan(run("fixed", 4).liked + 0.04);
  });
});
