import { approval } from "../src/engine/approval.ts";
import { type Belief, uniformBelief, update } from "../src/engine/belief.ts";
import { capsules } from "../src/engine/catalog.ts";
import { type Engine, highest, stopping } from "../src/engine/engine.ts";
import { type QuestionValue, valueQuestions } from "../src/engine/questioning.ts";
import { questions } from "../src/engine/questions.ts";
import { createRandom } from "../src/population/random.ts";
import { answerAll, type Behaviour, type Taster, typicalBehaviour } from "../src/population/tasters.ts";

const everyQuestion = questions.map((_, q) => q);
export const everyCapsule = capsules.map(() => true);

/** Respostas de cada pessoa a todo o banco: todas as estratégias são comparadas com as mesmas. */
export function collectAnswers(tasters: readonly Taster[], seed: number, behaviour: Behaviour = typicalBehaviour) {
  return tasters.map((taster, index) => answerAll(taster, createRandom(seed + index), behaviour));
}

/** `adaptive` é a do site: a pergunta que mais tira dúvida. `gain` escolhe a que mais melhora a indicação. */
export type Strategy = "adaptive" | "gain" | "fixed" | "random";

export interface Walk {
  /** Estado depois de n perguntas; o primeiro é o estado inicial. */
  readonly beliefs: readonly Belief[];
  readonly asked: readonly number[];
  /** Antes de cada pergunta, quanto a melhor delas renderia. Só nas estratégias que fazem essa conta. */
  readonly gains: readonly number[];
}

/**
 * Percorre o teste com as respostas de uma pessoa.
 *
 * Os estados se repetem muito entre pessoas, então o valor das perguntas fica guardado por caminho.
 */
export function createWalker(engine: Engine, allowed: readonly boolean[] = everyCapsule) {
  const known = new Map<string, readonly QuestionValue[]>();

  function valuesAt(path: string, belief: Belief, remaining: readonly number[]) {
    let values = known.get(path);
    if (!values) {
      values = valueQuestions(belief, remaining, engine.likelihoods, engine.affinity);
      known.set(path, values);
    }
    return values;
  }

  return function walk(answers: Uint8Array, strategy: Strategy, questionLimit: number | "stop", seed = 0): Walk {
    let belief = uniformBelief(allowed);
    let remaining = strategy === "random" ? shuffled(everyQuestion, seed) : everyQuestion;
    let path = "";
    const beliefs = [belief];
    const asked: number[] = [];
    const gains: number[] = [];
    const limit = questionLimit === "stop" ? stopping.maximum : questionLimit;

    while (asked.length < limit && remaining.length > 0) {
      let question = remaining[0];
      if (strategy === "adaptive" || strategy === "gain") {
        const criterion = strategy === "adaptive" ? "information" : "decision";
        const values = valuesAt(path, belief, remaining);
        const gain = Math.max(...values.map((value) => value.decision));
        if (questionLimit === "stop" && asked.length >= stopping.minimum && gain < stopping.worthwhileGain) break;
        gains.push(gain);
        question = values.reduce((a, b) => (b[criterion] > a[criterion] ? b : a)).question;
      }
      const answer = answers[question];
      belief = update(belief, engine.likelihoods[question][answer]).belief;
      remaining = remaining.filter((candidate) => candidate !== question);
      path += `${question}.${answer}|`;
      asked.push(question);
      beliefs.push(belief);
    }
    return { beliefs, asked, gains };
  };
}

export function bestCapsule(belief: Belief, engine: Engine, allowed: readonly boolean[] = everyCapsule): number {
  return highest(approval(belief, engine.affinity).map((chance, c) => (allowed[c] ? chance : 0)));
}

function shuffled(items: readonly number[], seed: number): number[] {
  const random = createRandom(seed);
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = random.integer(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
