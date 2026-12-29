import { useSyncExternalStore } from "react";
import { capsules } from "../engine/catalog.ts";
import { type Address, tidyName } from "./session-url.ts";

/** O que a pessoa contou das próprias cápsulas. Fica só neste navegador. */
export interface OwnList {
  /** Só as cápsulas marcadas, com o nome como foi digitado e as vendas do mês. */
  readonly items: Readonly<Record<string, OwnItem>>;
  /** Os links de resultado colados pela pessoa. */
  readonly answers: string;
}

export interface OwnItem {
  readonly name: string;
  readonly sold: number;
}

/** Com menos do que isto, o teste não tem o que escolher nem trio para provar. */
export const FEWEST = 3;
const KEY = "quiz-minhas-capsulas";
const empty: OwnList = { items: {}, answers: "" };

let current: OwnList | null = null;
const listeners = new Set<() => void>();

/** Confere o que veio do navegador: a lista pode ser de uma versão antiga. */
export function readOwnList(text: string | null): OwnList {
  try {
    const saved = JSON.parse(text ?? "null");
    if (typeof saved !== "object" || saved === null) return empty;
    const items: Record<string, OwnItem> = {};
    for (const { id } of capsules) {
      const item = saved.items?.[id];
      if (item) items[id] = { name: String(item.name ?? ""), sold: Math.max(0, Number(item.sold) || 0) };
    }
    return { items, answers: String(saved.answers ?? "") };
  } catch {
    return empty;
  }
}

function snapshot(): OwnList {
  if (current === null) {
    try {
      current = readOwnList(localStorage.getItem(KEY));
    } catch {
      current = empty;
    }
  }
  return current;
}

export function changeOwnList(change: (list: OwnList) => OwnList): void {
  current = change(snapshot());
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Sem armazenamento, a lista vale até a página fechar.
  }
  for (const notify of listeners) notify();
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export const useOwnList = () => useSyncExternalStore(subscribe, snapshot, () => empty);

/** As marcadas, na ordem do catálogo. */
export const ownIds = ({ items }: OwnList) => capsules.map(({ id }) => id).filter((id) => items[id]);

export function ownNames({ items }: OwnList): Record<string, string> {
  return Object.fromEntries(
    Object.entries(items).flatMap(([id, { name }]) => (tidyName(name) ? [[id, tidyName(name)]] : [])),
  );
}

/** O teste em branco com a lista da pessoa. Lista curta demais vira o catálogo inteiro. */
export function ownAddress(list: OwnList, control: string | null = null): Address {
  const available = ownIds(list);
  const usable = available.length >= FEWEST;
  return {
    session: {
      restrictions: { noMilk: false, noCaffeine: false },
      evidence: [],
      ...(usable && { available }),
    },
    early: false,
    control: usable ? control : null,
    names: usable ? ownNames(list) : {},
  };
}
