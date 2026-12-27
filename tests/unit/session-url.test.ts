import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { capsules } from "../../src/engine/catalog.ts";
import type { Evidence } from "../../src/engine/engine.ts";
import { blankAddress, decodeAddress, encodeAddress } from "../../src/site/session-url.ts";
import { sessions } from "./arbitraries.ts";

const tastings: fc.Arbitrary<Evidence[]> = fc.uniqueArray(
  fc.record({
    kind: fc.constant("tasting" as const),
    capsule: fc.constantFrom(...capsules.map((capsule) => capsule.id)),
    liked: fc.boolean(),
  }),
  { selector: (item) => item.capsule, maxLength: 3 },
);

const controls = fc.constantFrom(null, ...capsules.map((capsule) => capsule.id));

describe("o endereço", () => {
  it("guarda o teste inteiro e devolve igual", async () => {
    await fc.assert(
      fc.property(sessions, tastings, fc.boolean(), controls, (session, tasted, early, control) => {
        const address = { session: { ...session, evidence: [...session.evidence, ...tasted] }, early, control };
        expect(decodeAddress(`#${encodeAddress(address)}`)).toEqual(address);
      }),
    );
  });

  it("ignora o que não reconhece em vez de quebrar", async () => {
    await fc.assert(
      fc.property(fc.string(), (garbage) => {
        expect(() => decodeAddress(`#${garbage}`)).not.toThrow();
      }),
    );
    expect(decodeAddress("#milk.azul_cor.verde_prova.nada.sim_prova.latte.talvez_controle.chuva")).toEqual(
      blankAddress,
    );
  });

  it("fica com a primeira resposta quando a pergunta se repete", () => {
    const { session } = decodeAddress("#milk.half_milk.none");
    expect(session.evidence).toEqual([{ kind: "answer", question: "milk", option: "half" }]);
  });
});
