import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Evidence, Restrictions } from "../engine/engine.ts";
import { type Address, decodeAddress, encodeAddress } from "./session-url.ts";

const CHANGED = "addresschange";

function subscribe(notify: () => void): () => void {
  window.addEventListener("popstate", notify);
  window.addEventListener("hashchange", notify);
  window.addEventListener(CHANGED, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener("hashchange", notify);
    window.removeEventListener(CHANGED, notify);
  };
}

/** Quantos passos esta visita acrescentou ao histórico do navegador. */
const depth = (): number => history.state?.depth ?? 0;

function go(next: Address, replace = false): void {
  const hash = encodeAddress(next);
  const target = `${location.pathname}${location.search}${hash ? `#${hash}` : ""}`;
  if (replace) history.replaceState({ depth: depth() }, "", target);
  else history.pushState({ depth: depth() + 1 }, "", target);
  window.dispatchEvent(new Event(CHANGED));
}

/**
 * O endereço da página é o estado do teste. Cada resposta entra no histórico, e por isso o botão
 * Voltar do navegador desfaz a última.
 */
export function useAddress() {
  const hash = useSyncExternalStore(
    subscribe,
    () => location.hash,
    () => "",
  );
  const address = useMemo(() => decodeAddress(hash), [hash]);

  const add = useCallback(
    (item: Evidence) => {
      const { session } = address;
      go({ ...address, session: { ...session, evidence: [...session.evidence, item] } });
    },
    [address],
  );

  const taste = useCallback(
    (capsule: string, liked: boolean | null) => {
      const { session } = address;
      const others = session.evidence.filter((item) => item.kind !== "tasting" || item.capsule !== capsule);
      const evidence = liked === null ? others : [...others, { kind: "tasting" as const, capsule, liked }];
      go({ ...address, session: { ...session, evidence } }, true);
    },
    [address],
  );

  /** Quem já está no resultado continua nele: a restrição troca a indicação, não reabre as perguntas. */
  const restrict = useCallback(
    (change: Partial<Restrictions>, finished: boolean) => {
      const { session, early } = address;
      const restrictions = { ...session.restrictions, ...change };
      go({ ...address, early: early || finished, session: { ...session, restrictions } }, true);
    },
    [address],
  );

  const back = useCallback(() => {
    if (depth() > 0) {
      history.back();
      return;
    }
    const { session, early } = address;
    const evidence = early ? session.evidence : session.evidence.slice(0, -1);
    go({ ...address, early: false, session: { ...session, evidence } }, true);
  }, [address]);

  const finish = useCallback(() => go({ ...address, early: true }), [address]);
  const restart = useCallback(() => {
    go({ ...address, early: false, session: { ...address.session, evidence: [] } });
  }, [address]);
  /** Troca o teste inteiro: começar com a própria lista, ou voltar ao catálogo. */
  const open = useCallback((next: Address) => go(next), []);

  return { address, add, taste, restrict, back, finish, restart, open };
}

export type AddressActions = Omit<ReturnType<typeof useAddress>, "address">;
