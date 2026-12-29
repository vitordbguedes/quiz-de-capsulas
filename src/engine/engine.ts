import { type AffinityMatrix, approval, buildAffinity } from "./approval.ts";
import { type Assortment, chooseAssortment } from "./assortment.ts";
import { type Belief, uniformBelief, update } from "./belief.ts";
import { type Calibration, defaultCalibration } from "./calibration.ts";
import { capsuleIndex, capsules, profileValue } from "./catalog.ts";
import { type QuestionValue, valueQuestions } from "./questioning.ts";
import { buildLikelihoods, type LikelihoodTable, optionIndex, questionIndex, questions } from "./questions.ts";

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

export type Evidence =
  /** Resposta a uma pergunta. Pular (null) não muda a conta, mas a pergunta não volta. */
  | { readonly kind: "answer"; readonly question: string; readonly option: string | null }
  /** A pessoa provou a cápsula e contou se gostou. */
  | { readonly kind: "tasting"; readonly capsule: string; readonly liked: boolean };

/**
 * Tudo o que o teste sabe sobre a pessoa. O resto é calculado a partir daqui, e por isso o mesmo
 * link sempre abre o mesmo resultado.
 */
export interface Session {
  readonly restrictions: Restrictions;
  readonly evidence: readonly Evidence[];
  /**
   * As cápsulas que a pessoa ou a loja tem. Sem a lista, vale o catálogo inteiro. Não muda o que o
   * motor aprende sobre o gosto: a favorita pode ser uma que não está na lista.
   */
  readonly available?: readonly string[] | undefined;
}

export const emptySession: Session = { restrictions: noRestrictions, evidence: [] };

export interface Stage {
  readonly belief: Belief;
  /** Chance de cada cápsula agradar. Fora das restrições, zero. Já provada, 1 ou 0. */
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
  /** Quais cápsulas podem ser indicadas. */
  readonly allowed: readonly boolean[];
  /** A lista existe, mas nada nela atende às restrições. A indicação usa o catálogo inteiro. */
  readonly unavailable: boolean;
  /** O estado antes da primeira evidência e depois de cada uma. */
  readonly stages: readonly Stage[];
  readonly current: Stage;
  /** Perguntas que restam, da que mais tira dúvida para a que menos tira. */
  readonly remaining: readonly QuestionValue[];
  /** A próxima pergunta, ou null quando já dá para indicar. */
  readonly next: QuestionValue | null;
}

export function runSurvey(session: Session, { likelihoods, affinity, calibration }: Engine = engine): Survey {
  const tolerated = allowedCapsules(session.restrictions);
  const listed = tolerated.map((ok, c) => ok && (session.available?.includes(capsules[c].id) ?? true));
  const unavailable = !listed.includes(true);
  const allowed = unavailable ? tolerated : listed;
  let belief = uniformBelief(tolerated);
  const asked = new Set<number>();
  const tasted = new Map<number, boolean>();
  const describe = (state: Belief): Stage => {
    const chances = approval(state, affinity).map((chance, c) => {
      if (!allowed[c]) return 0;
      const verdict = tasted.get(c);
      return verdict === undefined ? chance : Number(verdict);
    });
    return { belief: state, approval: chances, best: highest(chances) };
  };

  const stages = [describe(belief)];
  for (const evidence of session.evidence) {
    if (evidence.kind === "tasting") {
      const capsule = capsuleIndex(evidence.capsule);
      tasted.set(capsule, evidence.liked);
      belief = update(belief, tastingLikelihood(affinity[capsule], evidence.liked, calibration)).belief;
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
  const remaining = valueQuestions(belief, open, likelihoods, affinity, allowed).sort(
    (a, b) => b.information - a.information,
  );
  const current = stages[stages.length - 1];
  const next = shouldStop(asked.size, remaining) ? null : remaining[0];
  return { allowed, unavailable, stages, current, remaining, next };
}

function shouldStop(askedCount: number, remaining: readonly QuestionValue[]): boolean {
  if (remaining.length === 0 || askedCount >= stopping.maximum) return true;
  if (askedCount < stopping.minimum) return false;
  return remaining.every((value) => value.decision < stopping.worthwhileGain);
}

/**
 * Chance de a pessoa contar que gostou (ou não) da cápsula provada, para cada favorita possível.
 *
 * É a mesma chance de agradar que o motor já calcula. A distração entra aqui também: uma xícara mal
 * tirada ou um toque no botão errado não pode eliminar uma favorita de vez.
 */
export function tastingLikelihood(row: Float64Array, liked: boolean, { lapse }: Calibration): Float64Array {
  return row.map((chance) => {
    const saysLiked = (1 - lapse) * chance + lapse / 2;
    return liked ? saysLiked : 1 - saysLiked;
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
