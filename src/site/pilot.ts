import { capsules } from "../engine/catalog.ts";
import { runSurvey } from "../engine/engine.ts";
import { decodeAddress } from "./session-url.ts";

/**
 * A regra do piloto, descrita em docs/piloto.md. O site e `npm run pilot` leem os links por aqui.
 */
export interface Participant {
  readonly recommended: string;
  /** A chance que o site mostrou para a indicada. */
  readonly shown: number;
  readonly likedRecommended: boolean;
  readonly likedControl: boolean;
}

export interface PilotReport {
  readonly read: number;
  /** Links sem as duas provas, ou em que a indicada é a própria cápsula de comparação. */
  readonly discarded: number;
  readonly people: number;
  readonly recommended: number;
  readonly control: number;
  readonly difference: number;
  readonly interval: readonly [low: number, high: number];
  readonly shown: number;
  readonly passed: boolean;
}

const Z = 1.959964;

export function readParticipant(link: string): Participant | null {
  const { session, control } = decodeAddress(link.slice(link.indexOf("#")));
  const answers = session.evidence.filter((item) => item.kind === "answer");
  const { current } = runSurvey({ ...session, evidence: answers });
  const recommended = capsules[current.best].id;
  const verdicts = new Map(
    session.evidence.flatMap((item) => (item.kind === "tasting" ? [[item.capsule, item.liked] as const] : [])),
  );
  const likedRecommended = verdicts.get(recommended);
  const likedControl = control === null ? undefined : verdicts.get(control);
  if (likedRecommended === undefined || likedControl === undefined || recommended === control) return null;
  return { recommended, shown: current.approval[current.best], likedRecommended, likedControl };
}

export function summarize(links: readonly string[]): PilotReport {
  const participants = links.map(readParticipant).filter((item) => item !== null);
  return { read: links.length, discarded: links.length - participants.length, ...compare(participants) };
}

/**
 * Compara as duas taxas nas mesmas pessoas. O intervalo é o de Wald para diferença pareada: só quem
 * gostou de uma e não da outra carrega informação sobre a diferença.
 */
export function compare(participants: readonly Participant[]): Omit<PilotReport, "read" | "discarded"> {
  const people = participants.length;
  const count = (test: (participant: Participant) => boolean) => participants.filter(test).length;
  const onlyRecommended = count((p) => p.likedRecommended && !p.likedControl);
  const onlyControl = count((p) => !p.likedRecommended && p.likedControl);
  const difference = people ? (onlyRecommended - onlyControl) / people : 0;
  const spread = people
    ? Math.sqrt(onlyRecommended + onlyControl - (onlyRecommended - onlyControl) ** 2 / people) / people
    : 0;
  const interval = [difference - Z * spread, difference + Z * spread] as const;
  return {
    people,
    recommended: people ? count((p) => p.likedRecommended) / people : 0,
    control: people ? count((p) => p.likedControl) / people : 0,
    difference,
    interval,
    shown: people ? participants.reduce((sum, p) => sum + p.shown, 0) / people : 0,
    passed: people > 0 && interval[0] > 0,
  };
}
