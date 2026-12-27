import { type AffinityMatrix, approval, buildAffinity } from "./approval.ts";
import { type Assortment, chooseAssortment } from "./assortment.ts";
import { type Belief, uniformBelief, update } from "./belief.ts";
import { type Calibration, defaultCalibration } from "./calibration.ts";
import { attributeIndex, capsules, profileValue } from "./catalog.ts";
import { type QuestionValue, valueQuestions } from "./questioning.ts";
import { buildLikelihoods, type LikelihoodTable, questionIndex, questions } from "./questions.ts";

export interface Engine {
  readonly calibration: Calibration;
  readonly likelihoods: LikelihoodTable;
  readonly affinity: AffinityMatrix;
}

export function createEngine(calibration: Calibration = defaultCalibration): Engine {
  return {
    calibration,
    likelihoods: buildLikelihoods(calibration),
    affinity: buildAffinity(calibration),
  };
}

export const engine = createEngine();

/** O que a pessoa não quer ou não pode tomar. É regra, não preferência: elimina a cápsula. */
export interface Restrictions {
  readonly noMilk: boolean;
  readonly noCaffeine: boolean;
}

export const noRestrictions: Restrictions = { noMilk: false, noCaffeine: false };

/** Descafeinado ainda tem traços de cafeína; até este valor, conta como sem. */
const CAFFEINE_TRACE = 0.5;

export function allowedCapsules(restrictions: Restrictions): boolean[] {
  return capsules.map(
    (capsule) =>
      !(restrictions.noMilk && profileValue(capsule, "milk") > 0) &&
      !(restrictions.noCaffeine && profileValue(capsule, "caffeine") > CAFFEINE_TRACE),
  );
}

/** Uma preferência lida em texto livre: a pessoa quer este atributo perto deste valor. */
export interface Reading {
  readonly attribute: string;
  readonly target: number;
}

export type Evidence =
  | { readonly kind: "answer"; readonly question: string; readonly option: string | null }
  | { readonly kind: "text"; readonly readings: readonly Reading[] };

/**
 * Tudo o que o teste sabe sobre a pessoa. O resto é calculado a partir daqui, e por isso o mesmo
 * link sempre abre o mesmo resultado.
 */
export interface Session {
  readonly restrictions: Restrictions;
  readonly evidence: readonly Evidence[];
}

export const emptySession: Session = { restrictions: noRestrictions, evidence: [] };

export interface Stage {
  readonly belief: Belief;
  /** Chance de cada cápsula agradar. Fora das restrições, zero. */
  readonly approval: Float64Array;
  /** Índice da cápsula com maior chance de agradar. */
  readonly best: number;
}

/** Quando parar de perguntar. Os valores saem da avaliação em docs/avaliacao.md. */
export const stopping = {
  minimum: 3,
  maximum: 8,
  /** Ganho esperado na chance de agradar abaixo do qual não vale mais uma pergunta. */
  worthwhileGain: 0.02,
} as const;

export interface Survey {
  readonly allowed: readonly boolean[];
  /** O estado antes da primeira evidência e depois de cada uma. */
  readonly stages: readonly Stage[];
  readonly current: Stage;
  /** Perguntas que restam, da que mais tira dúvida para a que menos tira. */
  readonly remaining: readonly QuestionValue[];
  /** A próxima pergunta, ou null quando já dá para indicar. */
  readonly next: QuestionValue | null;
}

export function runSurvey(session: Session, { likelihoods, affinity, calibration }: Engine = engine): Survey {
  const allowed = allowedCapsules(session.restrictions);
  let belief = uniformBelief(allowed);
  const describe = (state: Belief): Stage => {
    const chances = approval(state, affinity).map((chance, c) => (allowed[c] ? chance : 0));
    return { belief: state, approval: chances, best: highest(chances) };
  };

  const stages = [describe(belief)];
  const asked = new Set<number>();
  for (const evidence of session.evidence) {
    if (evidence.kind === "text") {
      for (const reading of evidence.readings) belief = update(belief, readingLikelihood(reading, calibration)).belief;
    } else {
      const question = questionIndex(evidence.question);
      asked.add(question);
      if (evidence.option !== null) {
        belief = update(belief, likelihoods[question][optionIndex(question, evidence.option)]).belief;
      }
    }
    stages.push(describe(belief));
  }

  const open = questions.map((_, q) => q).filter((q) => !asked.has(q));
  const remaining = valueQuestions(belief, open, likelihoods, affinity).sort((a, b) => b.information - a.information);
  const current = stages[stages.length - 1];
  return { allowed, stages, current, remaining, next: shouldStop(asked.size, remaining) ? null : remaining[0] };
}

function shouldStop(askedCount: number, remaining: readonly QuestionValue[]): boolean {
  if (remaining.length === 0 || askedCount >= stopping.maximum) return true;
  if (askedCount < stopping.minimum) return false;
  return remaining.every((value) => value.decision < stopping.worthwhileGain);
}

function optionIndex(question: number, option: string): number {
  const index = questions[question].options.findIndex((candidate) => candidate.id === option);
  if (index < 0) throw new Error(`Opção desconhecida em ${questions[question].id}: ${option}`);
  return index;
}

/** Uma frase vale como a resposta a uma pergunta sobre o mesmo atributo, com o mesmo ruído. */
export function readingLikelihood(reading: Reading, calibration: Calibration): Float64Array {
  const d = attributeIndex(reading.attribute);
  return Float64Array.from(capsules, ({ profile }) => {
    const gap = (profile[d] - reading.target) / calibration.answerNoise;
    return (1 - calibration.lapse) * Math.exp(-(gap ** 2) / 2) + calibration.lapse;
  });
}

export function highest(values: ArrayLike<number>): number {
  let best = 0;
  for (let index = 1; index < values.length; index++) if (values[index] > values[best]) best = index;
  return best;
}

export interface Recommendation {
  readonly best: number;
  /** Chance de a indicada agradar. */
  readonly chance: number;
  /** Três cápsulas que se completam, começando pela indicada. */
  readonly trio: Assortment;
}

export function recommend(survey: Survey, { affinity }: Engine = engine): Recommendation {
  const { best, approval: chances, belief } = survey.current;
  const trio = chooseAssortment(belief, affinity, { size: 3, allowed: survey.allowed, locked: [best] });
  return { best, chance: chances[best], trio };
}

export interface Alternative {
  readonly question: string;
  readonly option: string;
  readonly best: number;
}

/** Trocas de uma única resposta que levariam a outra indicação. */
export function whatWouldChange(session: Session, context: Engine = engine): Alternative[] {
  const original = runSurvey(session, context).current.best;
  const changes: Alternative[] = [];
  session.evidence.forEach((evidence, position) => {
    if (evidence.kind !== "answer") return;
    for (const option of questions[questionIndex(evidence.question)].options) {
      if (option.id === evidence.option) continue;
      const altered = session.evidence.with(position, { ...evidence, option: option.id });
      const { best } = runSurvey({ ...session, evidence: altered }, context).current;
      if (best !== original) changes.push({ question: evidence.question, option: option.id, best });
    }
  });
  return changes;
}
