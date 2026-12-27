import { describe, expect, it } from "vitest";
import { compare, readParticipant, summarize } from "../../evaluation/pilot.ts";
import { capsules } from "../../src/engine/catalog.ts";
import { runSurvey } from "../../src/engine/engine.ts";
import { createRandom } from "../../src/population/random.ts";
import { decodeAddress } from "../../src/site/session-url.ts";

const page = "https://exemplo.org/quiz/#";
const answers = "milk.half_dessert.none_foam.thin_sugar.touch";
const recommended = capsules[runSurvey(decodeAddress(`#${answers}`).session).current.best].id;
const link = (first: "sim" | "nao", second: "sim" | "nao") =>
  `${page}controle.lungo_${answers}_prova.${recommended}.${first}_prova.lungo.${second}`;

describe("o leitor do piloto", () => {
  it("lê a indicada e a de comparação em cada link", () => {
    expect(readParticipant(link("sim", "nao"))).toMatchObject({
      recommended,
      likedRecommended: true,
      likedControl: false,
    });
  });

  it("descarta quem não fez as duas provas", () => {
    expect(readParticipant(`${page}controle.lungo_${answers}`)).toBeNull();
    expect(readParticipant(`${page}controle.lungo_${answers}_prova.${recommended}.sim`)).toBeNull();
    expect(readParticipant(`${page}${answers}_prova.${recommended}.sim_prova.lungo.nao`)).toBeNull();
  });

  it("descarta quem recebeu como indicada a própria cápsula de comparação", () => {
    expect(readParticipant(`${page}controle.${recommended}_${answers}_prova.${recommended}.sim`)).toBeNull();
  });

  it("aprova quando a diferença fica acima de zero no intervalo inteiro", () => {
    const links = [
      ...Array.from({ length: 45 }, () => link("sim", "nao")),
      ...Array.from({ length: 35 }, () => link("sim", "sim")),
      ...Array.from({ length: 12 }, () => link("nao", "sim")),
      ...Array.from({ length: 8 }, () => link("nao", "nao")),
    ];
    const report = summarize(links);
    expect(report.people).toBe(100);
    expect(report.recommended).toBeCloseTo(0.8);
    expect(report.control).toBeCloseTo(0.47);
    expect(report.difference).toBeCloseTo(0.33);
    // Conta à mão: raiz(45 + 12 - 33² / 100) / 100 = 0,0679; vezes 1,96 = 0,133.
    expect(report.interval[0]).toBeCloseTo(0.197, 2);
    expect(report.passed).toBe(true);
  });

  it("reprova um empate e uma lista vazia", () => {
    const tie = Array.from({ length: 40 }, (_, index) => (index % 2 ? link("sim", "nao") : link("nao", "sim")));
    expect(summarize(tie).passed).toBe(false);
    expect(summarize([]).passed).toBe(false);
  });

  /** Repete o piloto muitas vezes com gosto sorteado e conta quantos passam na regra. */
  function shareThatPasses(recommended: number, control: number, people: number, pilots = 4000): number {
    const random = createRandom(11);
    let passed = 0;
    for (let pilot = 0; pilot < pilots; pilot++) {
      const participants = Array.from({ length: people }, () => ({
        recommended: "espresso",
        shown: recommended,
        likedRecommended: random.next() < recommended,
        likedControl: random.next() < control,
      }));
      if (compare(participants).passed) passed++;
    }
    return passed / pilots;
  }

  it("com cem pessoas, enxerga 20 pontos de diferença em pelo menos 80% dos pilotos", () => {
    expect(shareThatPasses(0.62, 0.42, 100)).toBeGreaterThan(0.8);
  });

  it("aprova por sorte no máximo 3% dos pilotos em que as duas agradam igual", () => {
    expect(shareThatPasses(0.42, 0.42, 100)).toBeLessThan(0.03);
  });
});
