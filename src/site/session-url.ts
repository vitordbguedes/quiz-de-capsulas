import { capsules } from "../engine/catalog.ts";
import { type Evidence, emptySession, type Session } from "../engine/engine.ts";
import { questions } from "../engine/questions.ts";

/**
 * O endereço guarda as respostas e as provas, e o resultado é refeito a partir delas. Fica no
 * fragmento (#), que o navegador não envia ao servidor.
 *
 * Exemplo: #milk.half_caffeine.need_dessert.none_sem-leite_prova.espresso.sim
 */
export interface Address {
  readonly session: Session;
  /** A pessoa pediu a indicação antes de o motor parar. */
  readonly early: boolean;
}

const SKIPPED = "-";
const EARLY = "fim";
const TASTING = "prova";
const flags = { "sem-leite": "noMilk", "sem-cafeina": "noCaffeine" } as const;

export const blankAddress: Address = { session: emptySession, early: false };

export function encodeAddress({ session, early }: Address): string {
  const evidence = session.evidence.map((item) =>
    item.kind === "answer"
      ? `${item.question}.${item.option ?? SKIPPED}`
      : `${TASTING}.${item.capsule}.${item.liked ? "sim" : "nao"}`,
  );
  const restrictions = Object.entries(flags)
    .filter(([, key]) => session.restrictions[key])
    .map(([flag]) => flag);
  return [...evidence, ...restrictions, ...(early ? [EARLY] : [])].join("_");
}

/** Lê um endereço. O que não reconhece, ignora: um link velho ou cortado ainda abre. */
export function decodeAddress(hash: string): Address {
  const restrictions = { ...emptySession.restrictions };
  const evidence: Evidence[] = [];
  let early = false;
  for (const part of hash.replace(/^#/, "").split("_")) {
    if (part === EARLY) early = true;
    else if (part in flags) restrictions[flags[part as keyof typeof flags]] = true;
    else {
      const item = part.startsWith(`${TASTING}.`) ? readTasting(part) : readAnswer(part);
      if (item && !evidence.some((other) => sameSubject(other, item))) evidence.push(item);
    }
  }
  return { session: { restrictions, evidence }, early };
}

function readAnswer(part: string): Evidence | null {
  const [id, option] = part.split(".");
  const question = questions.find((candidate) => candidate.id === id);
  if (!question) return null;
  if (option === SKIPPED) return { kind: "answer", question: id, option: null };
  return question.options.some((candidate) => candidate.id === option)
    ? { kind: "answer", question: id, option }
    : null;
}

function readTasting(part: string): Evidence | null {
  const [, id, verdict] = part.split(".");
  if (!capsules.some((capsule) => capsule.id === id) || (verdict !== "sim" && verdict !== "nao")) return null;
  return { kind: "tasting", capsule: id, liked: verdict === "sim" };
}

function sameSubject(a: Evidence, b: Evidence): boolean {
  if (a.kind === "answer") return b.kind === "answer" && a.question === b.question;
  return b.kind === "tasting" && a.capsule === b.capsule;
}
