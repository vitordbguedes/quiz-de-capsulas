import * as fc from "fast-check";
import type { Evidence, Session } from "../../src/engine/engine.ts";
import { questions } from "../../src/engine/questions.ts";

/** Uma resposta qualquer a uma pergunta, inclusive pular. */
const answerTo = (index: number): fc.Arbitrary<Evidence> =>
  fc
    .constantFrom(...questions[index].options.map((option) => option.id), null)
    .map((option) => ({ kind: "answer", question: questions[index].id, option }));

export const answers = fc
  .uniqueArray(fc.integer({ min: 0, max: questions.length - 1 }), { maxLength: 8 })
  .chain((indexes) => fc.tuple(...indexes.map(answerTo)));

export const restrictions = fc.record({ noMilk: fc.boolean(), noCaffeine: fc.boolean() });

export const sessions: fc.Arbitrary<Session> = fc.record({ restrictions, evidence: answers });
