import { type AffinityMatrix, approval } from "./approval.ts";
import { type Belief, entropy, update } from "./belief.ts";
import type { LikelihoodTable } from "./questions.ts";

export interface QuestionValue {
  readonly question: number;
  /** Bits de dúvida que a resposta tira, em média. */
  readonly information: number;
  /** Quanto a chance de agradar da melhor indicação sobe, em média. */
  readonly decision: number;
}

/**
 * Quanto vale fazer cada pergunta que resta, antes de conhecer a resposta.
 *
 * Para cada opção possível, calcula em que estado a dúvida ficaria e pondera pela chance de a
 * opção ser marcada. Com `offered`, só conta como indicação o que está na lista da pessoa.
 */
export function valueQuestions(
  belief: Belief,
  remaining: readonly number[],
  likelihoods: LikelihoodTable,
  affinity: AffinityMatrix,
  offered?: readonly boolean[],
): QuestionValue[] {
  const doubt = entropy(belief);
  const options = offered ? affinity.filter((_, c) => offered[c]) : affinity;
  const current = Math.max(...approval(belief, options));
  return remaining.map((question) => {
    let expectedDoubt = 0;
    let expectedBest = 0;
    for (const likelihood of likelihoods[question]) {
      const outcome = update(belief, likelihood);
      expectedDoubt += outcome.evidence * entropy(outcome.belief);
      expectedBest += outcome.evidence * Math.max(...approval(outcome.belief, options));
    }
    return { question, information: doubt - expectedDoubt, decision: expectedBest - current };
  });
}
