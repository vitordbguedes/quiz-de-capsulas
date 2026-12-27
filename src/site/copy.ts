import { createContext, useContext } from "react";
import type { Capsule } from "../engine/catalog.ts";
import type { Copy } from "./i18n/pt.ts";

export type { Copy };

export const languages = ["pt", "en", "es", "it", "fr"] as const;
export type Language = (typeof languages)[number];

export const CopyContext = createContext<Copy | null>(null);

export function useCopy(): Copy {
  const copy = useContext(CopyContext);
  if (!copy) throw new Error("Falta o CopyContext");
  return copy;
}

export const nameOf = (copy: Copy, capsule: Capsule) => copy.capsules[capsule.id][0];
export const descriptionOf = (copy: Copy, capsule: Capsule) => copy.capsules[capsule.id][1];
export const questionText = (copy: Copy, question: string) => copy.questions[question][0];
export const optionText = (copy: Copy, question: string, option: string) => copy.questions[question][1][option];

export function formatPercent(copy: Copy, value: number, digits = 0): string {
  return new Intl.NumberFormat(copy.locale, {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatNumber(copy: Copy, value: number, digits = 0): string {
  return new Intl.NumberFormat(copy.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(
    value,
  );
}

/** Diferença em pontos percentuais, com sinal. */
export function formatPoints(copy: Copy, value: number): string {
  return new Intl.NumberFormat(copy.locale, { maximumFractionDigits: 0, signDisplay: "exceptZero" }).format(
    value * 100,
  );
}

export function joinNames(copy: Copy, names: readonly string[]): string {
  return new Intl.ListFormat(copy.locale, { type: "conjunction" }).format(names);
}
