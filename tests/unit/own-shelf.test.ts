import { describe, expect, it } from "vitest";
import { capsuleIndex } from "../../src/engine/catalog.ts";
import { type OwnList, ownAddress, readOwnList } from "../../src/site/own-list.ts";
import { bestSeller, demandFromSales, ownSizes, readAnswers } from "../../src/site/own-shelf.ts";
import { decodeAddress, encodeAddress } from "../../src/site/session-url.ts";

const item = (sold = 0, name = "") => ({ sold, name });
const list: OwnList = {
  items: {
    espresso: item(120, "Forte da Casa"),
    "dark-espresso": item(90),
    lungo: item(60),
    latte: item(40),
    "hot-chocolate": item(10),
  },
  answers: "",
};

describe("a lista da pessoa", () => {
  it("vira um link que abre o teste com as mesmas cápsulas e nomes", () => {
    const { session, names, control } = decodeAddress(`#${encodeAddress(ownAddress(list, bestSeller(list)))}`);
    expect(session.available).toEqual(["espresso", "dark-espresso", "lungo", "latte", "hot-chocolate"]);
    expect(names).toEqual({ espresso: "Forte da Casa" });
    expect(control).toBe("espresso");
  });

  it("com menos de três cápsulas, abre o catálogo inteiro", () => {
    expect(encodeAddress(ownAddress({ items: { latte: item() }, answers: "" }))).toBe("");
  });

  it("descarta o que não entende no armazenamento", () => {
    expect(readOwnList("{quebrado")).toEqual({ items: {}, answers: "" });
    expect(readOwnList('{"items":{"latte":{"sold":-4},"nada":{}}}')).toEqual({ items: { latte: item() }, answers: "" });
  });
});

describe("a prateleira com dados da pessoa", () => {
  it("escolhe só entre as marcadas e nunca atende menos que as mais vendidas", () => {
    const sales = demandFromSales(list);
    if (!sales) throw new Error("Faltam vendas");
    expect(sales.popular[0]).toBe(capsuleIndex("espresso"));
    const sizes = ownSizes(sales, list, 10);
    expect(sizes).toHaveLength(5);
    for (const { size, chosen, complementary, popular } of sizes) {
      expect(chosen).toHaveLength(size);
      for (const id of chosen) expect(Object.keys(list.items)).toContain(id);
      expect(complementary).toBeGreaterThanOrEqual(popular - 1e-9);
    }
    // Espresso e espresso torra escura são vizinhos: a segunda vaga vai para quem quer leite.
    expect(sizes[1].chosen).toContain("latte");
  });

  it("lê os links no meio de uma conversa e ignora o que não é resposta", () => {
    const answers = readAnswers(`
      [10:02] Ana: https://exemplo.org/quiz/#milk.half_dessert.none_foam.thin_sugar.touch_prova.flat-white.sim
      [10:05] Rui: olha o meu https://exemplo.org/quiz/#milk.none_strength.max
      https://exemplo.org/quiz/#ficha
    `);
    expect(answers).toMatchObject({ people: 2, ignored: 1, tasted: 1, liked: 1 });
    expect(answers?.demand.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    expect(readAnswers("nenhum link aqui")).toBeNull();
  });
});
