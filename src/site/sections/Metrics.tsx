import results from "../../../data/evaluation.json" with { type: "json" };
import shelf from "../../../data/shelf.json" with { type: "json" };
import { formatNumber, formatPercent, useCopy } from "../copy.ts";

const SLOTS = 6;

/** O que o motor entrega, em três números, logo depois do teste. */
export function Metrics() {
  const copy = useCopy();
  const { metrics } = copy;
  const market = shelf.audiences.find(({ id }) => id === "market") ?? shelf.audiences[0];
  const { complementary, popular } = market.sizes[SLOTS - 1];
  const items = [
    [formatPercent(copy, results.headline.liked), metrics.liked(formatPercent(copy, results.headline.randomLiked))],
    [formatNumber(copy, results.length.mean, 1), metrics.questions],
    [formatPercent(copy, complementary), metrics.shelf(formatPercent(copy, popular))],
  ];
  return (
    <section className="metrics night" aria-label={copy.evidence.compare}>
      <ul>
        {items.map(([value, text]) => (
          <li key={text}>
            <b>{value}</b>
            <span>{text}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="more" onClick={() => document.getElementById("evidencia")?.scrollIntoView()}>
        {metrics.link}
      </button>
    </section>
  );
}
