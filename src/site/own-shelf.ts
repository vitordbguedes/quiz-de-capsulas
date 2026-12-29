import { type Assortment, chooseAssortment, coverage } from "../engine/assortment.ts";
import { capsuleIndex, capsules } from "../engine/catalog.ts";
import { engine, runSurvey } from "../engine/engine.ts";
import { FEWEST, type OwnList, ownIds } from "./own-list.ts";
import { type PilotReport, summarize } from "./pilot.ts";
import { decodeAddress } from "./session-url.ts";

/** A procura de um público e a ordem em que a loja escolheria sem o motor. */
export interface Demand {
  readonly demand: Float64Array;
  readonly popular: readonly number[];
}

export interface Answers extends Demand {
  readonly people: number;
  readonly ignored: number;
  /** Quem provou a indicada e contou, e quantos gostaram. */
  readonly tasted: number;
  readonly liked: number;
  readonly pilot: PilotReport;
}

const normalize = (values: Float64Array): Float64Array => {
  const total = values.reduce((a, b) => a + b, 0);
  return values.map((value) => value / total);
};

const ranked = (values: ArrayLike<number>, tie: ArrayLike<number> = values) =>
  capsules
    .map((_, c) => c)
    .filter((c) => values[c] > 0)
    .sort((a, b) => values[b] - values[a] || tie[b] - tie[a]);

/** Cada venda conta como um voto naquela cápsula. */
export function demandFromSales(list: OwnList): Demand | null {
  const sold = Float64Array.from(capsules, ({ id }) => list.items[id]?.sold ?? 0);
  const popular = ranked(sold);
  return popular.length >= 2 ? { demand: normalize(sold), popular } : null;
}

/** Lê os links de um texto qualquer: uma lista, um email ou uma conversa inteira. */
export function readAnswers(text: string): Answers | null {
  const links = text.match(/\S*#\S+/g) ?? [];
  const demand = new Float64Array(capsules.length);
  const recommended = new Float64Array(capsules.length);
  const valid: string[] = [];
  let tasted = 0;
  let liked = 0;
  for (const link of links) {
    const { session } = decodeAddress(link.slice(link.indexOf("#")));
    const evidence = session.evidence.filter((item) => item.kind === "answer");
    if (!evidence.some((item) => item.option !== null)) continue;
    valid.push(link);
    const { belief, best } = runSurvey({ ...session, evidence }).current;
    recommended[best]++;
    belief.forEach((chance, c) => {
      demand[c] += chance;
    });
    const verdict = session.evidence.find((item) => item.kind === "tasting" && item.capsule === capsules[best].id);
    if (verdict?.kind === "tasting") {
      tasted++;
      if (verdict.liked) liked++;
    }
  }
  if (valid.length === 0) return null;
  return {
    demand: normalize(demand),
    popular: ranked(recommended, demand),
    people: valid.length,
    ignored: links.length - valid.length,
    tasted,
    liked,
    pilot: summarize(valid),
  };
}

export interface ShelfSize {
  readonly size: number;
  readonly chosen: readonly string[];
  readonly complementary: number;
  readonly popular: number;
}

/** A prateleira em cada tamanho. Quem marcou cápsulas suficientes escolhe só entre elas. */
export function ownSizes({ demand, popular }: Demand, list: OwnList, largest: number): ShelfSize[] {
  const ids = ownIds(list);
  const allowed = capsules.map(({ id }) => ids.length < FEWEST || ids.includes(id));
  const slots = Math.min(largest, allowed.filter(Boolean).length);
  return Array.from({ length: slots }, (_, index) => {
    const size = index + 1;
    const { chosen, coverage: complementary }: Assortment = chooseAssortment(demand, engine.affinity, {
      size,
      allowed,
    });
    return {
      size,
      chosen: chosen.map((c) => capsules[c].id),
      complementary,
      popular: coverage(popular.slice(0, size), demand, engine.affinity),
    };
  });
}

export const bestSeller = (list: OwnList): string | null => {
  const sales = demandFromSales(list);
  return sales ? capsules[sales.popular[0]].id : null;
};

export const indexesOf = (ids: readonly string[]) => ids.map(capsuleIndex);
