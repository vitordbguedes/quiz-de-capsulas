import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { capsules, profileValue } from "../../src/engine/catalog.ts";
import {
  type Evidence,
  emptySession,
  recommend,
  runSurvey,
  type Session,
  stopping,
  whatWouldChange,
} from "../../src/engine/engine.ts";
import { questionIndex, questions } from "../../src/engine/questions.ts";
import { answers, sessions } from "./arbitraries.ts";

const sum = (values: Iterable<number>) => [...values].reduce((a, b) => a + b, 0);
const answer = (question: string, option: string | null): Evidence => ({ kind: "answer", question, option });

describe("a conta", () => {
  it("mantém as chances somando 1 depois de qualquer resposta", async () => {
    await fc.assert(
      fc.property(sessions, (session) => {
        for (const { belief } of runSurvey(session).stages) expect(sum(belief)).toBeCloseTo(1, 9);
      }),
    );
  });

  it("indica só o que a pessoa tem, sem mudar o que aprendeu do gosto dela", async () => {
    const lists = fc.uniqueArray(fc.constantFrom(...capsules.map(({ id }) => id)), { minLength: 1 });
    await fc.assert(
      fc.property(sessions, lists, (session, available) => {
        const whole = runSurvey(session);
        const own = runSurvey({ ...session, available });
        expect(own.current.belief).toEqual(whole.current.belief);
        const { best, trio } = recommend(own);
        const options = own.unavailable ? whole.allowed : own.allowed;
        for (const c of [best, ...trio.chosen]) expect(options[c]).toBe(true);
        if (!own.unavailable) for (const c of trio.chosen) expect(available).toContain(capsules[c].id);
      }),
    );
  });

  it("avisa quando nada na lista atende à restrição", () => {
    const restrictions = { noMilk: true, noCaffeine: false };
    const survey = runSurvey({ ...emptySession, restrictions, available: ["latte", "cappuccino"] });
    expect(survey.unavailable).toBe(true);
    expect(survey.allowed[survey.current.best]).toBe(true);
  });

  it("não depende da ordem das respostas", async () => {
    await fc.assert(
      fc.property(answers, (evidence) => {
        const forward = runSurvey({ ...emptySession, evidence }).current.belief;
        const backward = runSurvey({ ...emptySession, evidence: evidence.toReversed() }).current.belief;
        forward.forEach((chance, c) => {
          expect(chance).toBeCloseTo(backward[c], 9);
        });
      }),
    );
  });

  it("dá sempre o mesmo resultado para as mesmas respostas", async () => {
    await fc.assert(
      fc.property(sessions, (session) => {
        expect(runSurvey(session).current.belief).toEqual(runSurvey(session).current.belief);
      }),
    );
  });

  it("não muda nada quando a pessoa pula, mas não repete a pergunta", () => {
    const before = runSurvey(emptySession);
    const skipped = runSurvey({ ...emptySession, evidence: [answer("milk", null)] });
    expect(skipped.current.belief).toEqual(before.current.belief);
    expect(skipped.remaining.map(({ question }) => question)).not.toContain(questionIndex("milk"));
  });

  it("recusa pergunta e opção que não existem", () => {
    expect(() => runSurvey({ ...emptySession, evidence: [answer("cor", "azul")] })).toThrow("Pergunta desconhecida");
    expect(() => runSurvey({ ...emptySession, evidence: [answer("milk", "azul")] })).toThrow("Opção desconhecida");
  });
});

describe("as restrições", () => {
  it("nunca deixam passar leite ou cafeína", async () => {
    await fc.assert(
      fc.property(sessions, (session) => {
        const { best, trio } = recommend(runSurvey(session));
        for (const c of [best, ...trio.chosen]) {
          if (session.restrictions.noMilk) expect(profileValue(capsules[c], "milk")).toBe(0);
          if (session.restrictions.noCaffeine) expect(profileValue(capsules[c], "caffeine")).toBeLessThanOrEqual(0.5);
        }
      }),
    );
  });

  it("ainda deixam opções com as duas ligadas", () => {
    const { allowed } = runSurvey({ ...emptySession, restrictions: { noMilk: true, noCaffeine: true } });
    expect(allowed.filter(Boolean).length).toBeGreaterThanOrEqual(3);
  });
});

describe("a sequência de perguntas", () => {
  it("faz primeiro a pergunta que mais tira dúvida", () => {
    const { next, remaining } = runSurvey(emptySession);
    expect(next).toBe(remaining[0]);
    expect(remaining.every(({ information }) => information <= remaining[0].information)).toBe(true);
  });

  it("termina entre 3 e 8 perguntas, sem repetir nenhuma", async () => {
    await fc.assert(
      fc.property(fc.array(fc.nat(4), { minLength: 14, maxLength: 14 }), (choices) => {
        let session: Session = emptySession;
        for (const choice of choices) {
          const { next } = runSurvey(session);
          if (!next) break;
          const { id, options } = questions[next.question];
          session = { ...session, evidence: [...session.evidence, answer(id, options[choice % options.length].id)] };
        }
        const asked = session.evidence.map((item) => item.kind === "answer" && item.question);
        expect(new Set(asked).size).toBe(asked.length);
        expect(asked.length).toBeGreaterThanOrEqual(stopping.minimum);
        expect(asked.length).toBeLessThanOrEqual(stopping.maximum);
        expect(runSurvey(session).next).toBeNull();
      }),
    );
  });
});

describe("a indicação", () => {
  it("é a cápsula com maior chance de agradar", async () => {
    await fc.assert(
      fc.property(sessions, (session) => {
        const survey = runSurvey(session);
        const { best, chance } = recommend(survey);
        expect(chance).toBe(Math.max(...survey.current.approval));
        expect(survey.allowed[best]).toBe(true);
      }),
    );
  });

  it("vem com três cápsulas diferentes, que juntas agradam mais do que a primeira sozinha", async () => {
    await fc.assert(
      fc.property(sessions, (session) => {
        const { best, chance, trio } = recommend(runSurvey(session));
        expect(trio.chosen[0]).toBe(best);
        expect(new Set(trio.chosen).size).toBe(3);
        expect(trio.coverage).toBeGreaterThanOrEqual(chance - 1e-9);
        expect(trio.coverage).toBeLessThanOrEqual(1 + 1e-9);
      }),
    );
  });

  it("lista só trocas de resposta que de fato mudam a cápsula", () => {
    const session: Session = {
      ...emptySession,
      evidence: [answer("milk", "half"), answer("dessert", "none"), answer("foam", "thin"), answer("sugar", "touch")],
    };
    const original = runSurvey(session).current.best;
    const changes = whatWouldChange(session);
    expect(changes.length).toBeGreaterThan(0);
    for (const { question, option, best } of changes) {
      const evidence = session.evidence.map((item) =>
        item.kind === "answer" && item.question === question ? { ...item, option } : item,
      );
      expect(best).not.toBe(original);
      expect(runSurvey({ ...session, evidence }).current.best).toBe(best);
    }
  });
});

describe("o retorno de quem provou", () => {
  const evidence = [answer("milk", "none"), answer("caffeine", "need"), answer("bitter", "part")];
  const first = runSurvey({ ...emptySession, evidence }).current.best;
  const taste = (liked: boolean) =>
    runSurvey({ ...emptySession, evidence: [...evidence, { kind: "tasting", capsule: capsules[first].id, liked }] });

  it("tira da indicação a cápsula rejeitada e abaixa as parecidas", () => {
    const before = runSurvey({ ...emptySession, evidence }).current;
    const after = taste(false).current;
    expect(after.best).not.toBe(first);
    expect(after.approval[first]).toBe(0);
    expect(after.belief[first]).toBeLessThan(before.belief[first]);
    expect(after.belief[first]).toBeGreaterThan(0);
  });

  it("confirma a cápsula aprovada", () => {
    const { best, approval } = taste(true).current;
    expect(best).toBe(first);
    expect(approval[first]).toBe(1);
  });
});
