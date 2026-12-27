import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import evaluation from "../../data/evaluation.json" with { type: "json" };
import paths from "../../data/paths.json" with { type: "json" };
import shelf from "../../data/shelf.json" with { type: "json" };
import { questions } from "../../src/engine/questions.ts";
import { pt } from "../../src/site/i18n/pt.ts";

/** O texto sem o alinhamento das tabelas, que muda com a largura das colunas. */
const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8").replace(/ +/g, " ");
const decimal = (value: number, digits: number, locale = "pt-BR") =>
  value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
const percent = (share: number, digits = 1, locale = "pt-BR") => `${decimal(share * 100, digits, locale)}%`;
const row = (...cells: string[]) => `| ${cells.join(" | ")} |`;

const { headline, length, curve, stoppingSweep, reliability, secondTry, previous, distraction, exposure } = evaluation;

/** Um número escrito à mão envelhece. Se a avaliação mudar, o texto que a cita precisa mudar junto. */
describe("os números da documentação", () => {
  it("docs/avaliacao.md repete o que a avaliação gravou", () => {
    const text = read("docs/avaliacao.md").replaceAll("**", "");
    const answered = (values: readonly number[]) => values.slice(1, 9).map((share) => percent(share));
    const points = (limit: number) => `${(limit * 100).toLocaleString("pt-BR")} ${limit < 0.02 ? "ponto" : "pontos"}`;
    const atRandom = distraction.map(({ liked }) => percent(liked));
    const exposed = (id: string) => {
      const found = exposure.find(({ capsule }) => capsule === id);
      if (!found) throw new Error(id);
      return row(pt.capsules[id][0], percent(found.favorite), percent(found.recommended));
    };
    const expected = [
      row("Sortear", percent(headline.randomLiked)),
      row("Quiz, a indicada", percent(headline.liked)),
      row("Quiz, pelo menos uma das três", percent(headline.trioLiked)),
      row("Pessoas", ...length.shares.slice(3).map((share) => percent(share))),
      row("A que mais tira dúvida (a do site)", ...answered(curve.adaptive)),
      row("A que mais melhora a indicação", ...answered(curve.gain)),
      row("Sempre na mesma ordem", ...answered(curve.fixed)),
      row("Ao acaso", ...answered(curve.random)),
      row("Gostam da indicada", ...atRandom),
      row("Anterior", `${previous.before.questions}`, percent(previous.before.liked)),
      row("Atual", decimal(previous.after.questions, 1), percent(previous.after.liked)),
      ...stoppingSweep.map((entry) => row(points(entry.limit), decimal(entry.questions, 2), percent(entry.liked))),
      ...reliability.map(({ shown, people, observed }) =>
        row(percent(shown, 0), decimal(people, 0), percent(observed, 0)),
      ),
      ...["espresso", "house", "ristretto", "barley"].map(exposed),
      `${decimal(secondTry.people, 0)} não gostaram`,
      `a segunda indicação acerta ${percent(secondTry.listening)}`,
      `acertaria ${percent(secondTry.ignoring)}`,
    ];
    for (const piece of expected) expect(text).toContain(piece);
    for (const { id, sizes } of shelf.audiences) {
      const six = sizes.find(({ size }) => size === 6);
      if (!six) throw new Error(id);
      expect(text).toContain(row(pt.shelf.audiences[id], "6", percent(six.complementary), percent(six.popular)));
    }
  });

  it("os dois README repetem os resultados principais", () => {
    const figures = [headline.liked, headline.trioLiked, headline.crowdPleaser.liked, previous.after.liked];
    const others = [previous.before.liked, secondTry.listening, secondTry.ignoring, distraction[3].liked];
    for (const share of [...figures, ...others]) {
      expect(read("README.md")).toContain(percent(share));
      expect(read("README.en.md")).toContain(percent(share, 1, "en-US"));
    }
  });

  it("docs/arquitetura.md cita os caminhos e a comparação entre critérios", () => {
    const text = read("docs/arquitetura.md");
    expect(text).toContain(`${decimal(paths.paths, 0)} sequências`);
    expect(text).toContain(`acerta ${percent(curve.adaptive[3])}, e pelo ganho, ${percent(curve.gain[3])}`);
    expect(text).toContain(`${questions.length} perguntas`);
  });
});
