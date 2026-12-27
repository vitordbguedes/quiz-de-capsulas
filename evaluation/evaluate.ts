/**
 * Avalia o motor em pessoas simuladas e grava data/evaluation.json, de onde saem os números do
 * site e da documentação. Mesma semente, mesmo arquivo.
 *
 * Uso: npm run evaluate
 */
import { writeFileSync } from "node:fs";
import { approval } from "../src/engine/approval.ts";
import { chooseAssortment } from "../src/engine/assortment.ts";
import { update } from "../src/engine/belief.ts";
import { capsuleIndex, capsules } from "../src/engine/catalog.ts";
import { engine, highest, stopping, tastingLikelihood } from "../src/engine/engine.ts";
import { questions } from "../src/engine/questions.ts";
import { createRandom } from "../src/population/random.ts";
import {
  answerQuestion,
  type Behaviour,
  drawTasters,
  LIKED,
  likes,
  type Taster,
  typicalBehaviour,
} from "../src/population/tasters.ts";
import { capsulesV1, questionsV1, recommendV1 } from "./baseline-v1.ts";
import { bestCapsule, collectAnswers, createWalker, everyCapsule, type Strategy } from "./simulate.ts";

const SEED = 20261227;
const PEOPLE = 20_000;
const CURVE_PEOPLE = 6_000;
const SWEEP_PEOPLE = 4_000;
const SHELF_PEOPLE = 4_000;

const round = (value: number, digits = 4) => Number(value.toFixed(digits));
const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const share = (tasters: readonly Taster[], test: (taster: Taster, index: number) => boolean) =>
  tasters.filter(test).length / tasters.length;

const tasters = drawTasters(PEOPLE, SEED);
const answers = collectAnswers(tasters, SEED);
const walk = createWalker(engine);

/** O resultado que a pessoa vê, no ponto em que o teste decide parar. */
const outcomes = tasters.map((_, index) => {
  const { beliefs, asked } = walk(answers[index], "adaptive", "stop");
  const belief = beliefs[beliefs.length - 1];
  const chances = approval(belief, engine.affinity);
  const best = bestCapsule(belief, engine);
  const trio = chooseAssortment(belief, engine.affinity, { size: 3, allowed: everyCapsule, locked: [best] });
  return { asked: asked.length, belief, best, chance: chances[best], trio };
});

/** A melhor escolha para quem não pergunta nada: a cápsula que agrada a mais gente. */
const crowdPleaser = capsules
  .map((_, capsule) => ({ capsule, liked: share(tasters, (taster) => likes(taster, capsule)) }))
  .reduce((a, b) => (b.liked > a.liked ? b : a));

const headline = {
  liked: round(share(tasters, (taster, i) => likes(taster, outcomes[i].best))),
  trioLiked: round(share(tasters, (taster, i) => outcomes[i].trio.chosen.some((c) => likes(taster, c)))),
  favorite: round(share(tasters, (taster, i) => taster.ranking[outcomes[i].best] === 0)),
  randomLiked: LIKED / capsules.length,
  crowdPleaser: { capsule: capsules[crowdPleaser.capsule].id, liked: round(crowdPleaser.liked) },
};

const lengths = Array.from({ length: stopping.maximum + 1 }, (_, n) => outcomes.filter((o) => o.asked === n).length);
const length = {
  mean: round(mean(outcomes.map((outcome) => outcome.asked)), 2),
  shares: lengths.map((count) => round(count / PEOPLE)),
};

/** Chance de agradar depois de n perguntas, para cada jeito de escolher a próxima. */
const curveTasters = tasters.slice(0, CURVE_PEOPLE);
const curve = Object.fromEntries(
  (["adaptive", "gain", "fixed", "random"] satisfies Strategy[]).map((strategy) => {
    const hits = new Array(questions.length + 1).fill(0);
    curveTasters.forEach((taster, index) => {
      walk(answers[index], strategy, questions.length, index + 1).beliefs.forEach((belief, n) => {
        if (likes(taster, bestCapsule(belief, engine))) hits[n]++;
      });
    });
    return [strategy, hits.map((count) => round(count / CURVE_PEOPLE))];
  }),
);

/** O que cada limite de parada custa em perguntas e rende em acerto. */
const stoppingSweep = [0.005, 0.01, 0.02, 0.03, 0.05].map((limit) => {
  const results = curveTasters.map((taster, index) => {
    const { beliefs, gains } = walk(answers[index], "adaptive", stopping.maximum);
    let asked: number = stopping.minimum;
    while (asked < stopping.maximum && gains[asked] >= limit) asked++;
    return { asked, liked: likes(taster, bestCapsule(beliefs[asked], engine)) };
  });
  return {
    limit,
    questions: round(mean(results.map((result) => result.asked)), 2),
    liked: round(results.filter((result) => result.liked).length / results.length),
  };
});

/**
 * A segunda chance: quem não gostou da indicada conta, e o motor indica outra. A comparação é com
 * entregar a segunda colocada da lista original, sem ouvir a pessoa.
 */
const secondTry = (() => {
  const missed = tasters.flatMap((taster, i) =>
    likes(taster, outcomes[i].best) ? [] : [{ taster, outcome: outcomes[i] }],
  );
  const runnerUp = (belief: Float64Array, rejected: number) =>
    highest(approval(belief, engine.affinity).map((chance, c) => (c === rejected ? 0 : chance)));
  const hits = (pick: (outcome: (typeof outcomes)[number]) => number) =>
    round(missed.filter(({ taster, outcome }) => likes(taster, pick(outcome))).length / missed.length);
  return {
    people: missed.length,
    listening: hits(({ belief, best }) => {
      const verdict = tastingLikelihood(engine.affinity[best], false, engine.calibration);
      return runnerUp(update(belief, verdict).belief, best);
    }),
    ignoring: hits(({ belief, best }) => runnerUp(belief, best)),
  };
})();

/** O número mostrado contra a frequência observada. */
const reliability = Array.from({ length: 10 }, (_, band) => {
  const inBand = outcomes
    .map((outcome, index) => ({ outcome, liked: likes(tasters[index], outcome.best) }))
    .filter(({ outcome }) => Math.min(9, Math.floor(outcome.chance * 10)) === band);
  return {
    people: inBand.length,
    shown: inBand.length ? round(mean(inBand.map(({ outcome }) => outcome.chance))) : 0,
    observed: inBand.length ? round(inBand.filter(({ liked }) => liked).length / inBand.length) : 0,
  };
}).filter(({ people }) => people >= 100);

/** Com que frequência cada cápsula é indicada e com que frequência ela é a favorita. */
const exposure = capsules.map((capsule, c) => ({
  capsule: capsule.id,
  recommended: round(outcomes.filter((outcome) => outcome.best === c).length / PEOPLE),
  favorite: round(share(tasters, (taster) => taster.ranking[c] === 0)),
}));

/** O que acontece quando as pessoas respondem com menos atenção. */
const distraction = [0, 0.1, 0.2, 0.3, 0.4, 0.5].map((lapse) => {
  const behaviour: Behaviour = { ...typicalBehaviour, lapse };
  const group = drawTasters(SWEEP_PEOPLE, SEED + 1, "market", behaviour);
  const replies = collectAnswers(group, SEED + 1, behaviour);
  const results = replies.map((reply) => {
    const { beliefs, asked } = walk(reply, "adaptive", "stop");
    return { best: bestCapsule(beliefs[beliefs.length - 1], engine), asked: asked.length };
  });
  return {
    lapse,
    liked: round(share(group, (taster, i) => likes(taster, results[i].best))),
    questions: round(mean(results.map((result) => result.asked)), 2),
  };
});

/** A versão anterior e a atual nas mesmas 12 cápsulas e nas mesmas pessoas. */
const previous = (() => {
  const shared = capsulesV1.map((capsule) => capsuleIndex(capsule.id));
  const allowed = capsules.map((_, c) => shared.includes(c));
  const sharedWalk = createWalker(engine, allowed);
  const amongShared = (taster: Taster, capsule: number) =>
    shared.filter((other) => taster.ranking[other] < taster.ranking[capsule]).length < 3;
  const old = curveTasters.map((taster, index) => {
    const random = createRandom(SEED * 3 + index);
    return shared[recommendV1(questionsV1.map((question) => answerQuestion(taster, question, random)))];
  });
  const now = curveTasters.map((_, index) => {
    const { beliefs, asked } = sharedWalk(answers[index], "adaptive", "stop");
    return { best: bestCapsule(beliefs[beliefs.length - 1], engine, allowed), asked: asked.length };
  });
  return {
    capsules: shared.length,
    before: { liked: round(share(curveTasters, (taster, i) => amongShared(taster, old[i]))), questions: 7 },
    after: {
      liked: round(share(curveTasters, (taster, i) => amongShared(taster, now[i].best))),
      questions: round(mean(now.map((result) => result.asked)), 2),
    },
    random: round(3 / shared.length),
  };
})();

/**
 * Prateleiras montadas com metade das pessoas e medidas na outra metade: conta quem encontra pelo
 * menos uma cápsula de que gosta.
 */
const shelf = (() => {
  const planning = tasters.slice(0, SHELF_PEOPLE);
  const measuring = tasters.slice(SHELF_PEOPLE, SHELF_PEOPLE * 2);
  const served = (chosen: readonly number[]) => round(share(measuring, (t) => chosen.some((c) => likes(t, c))));

  const fromQuiz = new Float64Array(capsules.length);
  planning.forEach((_, index) => {
    outcomes[index].belief.forEach((chance, c) => {
      fromQuiz[c] += chance / planning.length;
    });
  });
  const byPopularity = capsules
    .map((_, c) => ({ c, favorites: share(planning, (taster) => taster.ranking[c] === 0) }))
    .sort((a, b) => b.favorites - a.favorites)
    .map(({ c }) => c);
  const random = createRandom(SEED);

  return capsules.map((_, index) => {
    const size = index + 1;
    const draws = Array.from({ length: 200 }, () => {
      const pool = capsules.map((_, c) => c);
      return served(Array.from({ length: size }, () => pool.splice(random.integer(pool.length), 1)[0]));
    });
    const complementary = chooseAssortment(fromQuiz, engine.affinity, { size, allowed: everyCapsule });
    return {
      size,
      complementary: served(complementary.chosen),
      bestSellers: served(byPopularity.slice(0, size)),
      random: round(mean(draws)),
    };
  });
})();

const evaluation = {
  seed: SEED,
  people: PEOPLE,
  curvePeople: CURVE_PEOPLE,
  shelfPeople: SHELF_PEOPLE,
  liked: LIKED,
  headline,
  length,
  curve,
  stoppingSweep,
  secondTry,
  reliability,
  exposure,
  distraction,
  previous,
  shelf,
};

writeFileSync(new URL("../data/evaluation.json", import.meta.url), `${JSON.stringify(evaluation, null, 1)}\n`);
console.log(
  JSON.stringify({ headline, length, curve, stoppingSweep, secondTry, reliability, distraction, previous }, null, 1),
);
console.table(shelf);
console.table(exposure);
