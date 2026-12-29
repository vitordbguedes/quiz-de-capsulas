import { capsules } from "../engine/catalog.ts";
import { type Evidence, emptySession, type Session } from "../engine/engine.ts";
import { questions } from "../engine/questions.ts";

/**
 * O endereço guarda as respostas e as provas, e o resultado é refeito a partir delas. Fica no
 * fragmento (#), que o navegador não envia ao servidor.
 *
 * Quem usa as próprias cápsulas leva a lista junto: `tem.espresso` ou `tem.espresso.Nome%20dela`.
 *
 * Exemplo: #controle.lungo_milk.half_caffeine.need_sem-leite_prova.espresso.sim
 */
export interface Address {
  readonly session: Session;
  /** A pessoa pediu a indicação antes de o motor parar. */
  readonly early: boolean;
  /** Num piloto, a cápsula de comparação, que todos provam. docs/piloto.md explica. */
  readonly control: string | null;
  /** O nome da embalagem de cada cápsula da lista, quando a pessoa escreveu um. */
  readonly names: Readonly<Record<string, string>>;
}

const SKIPPED = "-";
const EARLY = "fim";
const TASTING = "prova";
const CONTROL = "controle";
const OWNED = "tem";
export const LONGEST_NAME = 40;
const flags = { "sem-leite": "noMilk", "sem-cafeina": "noCaffeine" } as const;

export const blankAddress: Address = { session: emptySession, early: false, control: null, names: {} };

export function encodeAddress({ session, early, control, names }: Address): string {
  const evidence = session.evidence.map((item) =>
    item.kind === "answer"
      ? `${item.question}.${item.option ?? SKIPPED}`
      : `${TASTING}.${item.capsule}.${item.liked ? "sim" : "nao"}`,
  );
  const restrictions = Object.entries(flags)
    .filter(([, key]) => session.restrictions[key])
    .map(([flag]) => flag);
  const owned = (session.available ?? []).map((id) =>
    [OWNED, id, ...(names[id] ? [escapeName(names[id])] : [])].join("."),
  );
  return [
    ...owned,
    ...(control ? [`${CONTROL}.${control}`] : []),
    ...evidence,
    ...restrictions,
    ...(early ? [EARLY] : []),
  ].join("_");
}

/** O ponto e o sublinhado separam as partes do endereço, então não podem aparecer soltos num nome. */
const escapeName = (name: string) => encodeURIComponent(name).replaceAll(".", "%2E").replaceAll("_", "%5F");

/** Tira espaços sobrando e corta o excesso, para o mesmo nome dar sempre o mesmo link. */
export function tidyName(name: string): string {
  return [
    ...name
      .replace(/\p{Cs}/gu, "")
      .replace(/\s+/g, " ")
      .trim(),
  ]
    .slice(0, LONGEST_NAME)
    .join("")
    .trim();
}

function readName(text: string | undefined): string {
  try {
    return tidyName(decodeURIComponent(text ?? ""));
  } catch {
    return "";
  }
}

/** Lê um endereço. O que não reconhece, ignora: um link velho ou cortado ainda abre. */
export function decodeAddress(hash: string): Address {
  const restrictions = { ...emptySession.restrictions };
  const evidence: Evidence[] = [];
  let early = false;
  let control: string | null = null;
  const available: string[] = [];
  const names: Record<string, string> = {};
  for (const part of hash.replace(/^#/, "").split("_")) {
    if (part === EARLY) early = true;
    else if (part in flags) restrictions[flags[part as keyof typeof flags]] = true;
    else if (part.startsWith(`${CONTROL}.`)) control = readCapsule(part.split(".")[1]);
    else if (part.startsWith(`${OWNED}.`)) {
      const [, id, text] = part.split(".");
      const capsule = readCapsule(id);
      if (!capsule || available.includes(capsule)) continue;
      available.push(capsule);
      const name = readName(text);
      if (name) names[capsule] = name;
    } else {
      const item = part.startsWith(`${TASTING}.`) ? readTasting(part) : readAnswer(part);
      if (item && !evidence.some((other) => sameSubject(other, item))) evidence.push(item);
    }
  }
  const session = { restrictions, evidence, ...(available.length > 0 && { available }) };
  return { session, early, control, names };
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
  const capsule = readCapsule(id);
  if (!capsule || (verdict !== "sim" && verdict !== "nao")) return null;
  return { kind: "tasting", capsule, liked: verdict === "sim" };
}

const readCapsule = (id: string): string | null => capsules.find((capsule) => capsule.id === id)?.id ?? null;

function sameSubject(a: Evidence, b: Evidence): boolean {
  if (a.kind === "answer") return b.kind === "answer" && a.question === b.question;
  return b.kind === "tasting" && a.capsule === b.capsule;
}
