import { useMemo, useState } from "react";
import shelf from "../../../data/shelf.json" with { type: "json" };
import { approval } from "../../engine/approval.ts";
import { capsuleIndex, capsules } from "../../engine/catalog.ts";
import { engine } from "../../engine/engine.ts";
import { BarRows } from "../charts/BarRows.tsx";
import { Curve } from "../charts/Curve.tsx";
import { formatPercent, joinNames, nameOf, useCopy } from "../copy.ts";
import { ReliefMap, type View } from "../map/ReliefMap.tsx";
import { ViewSwitch } from "../map/ViewSwitch.tsx";

const everything = capsules.map(() => true);
const SMALLEST = 2;
const LARGEST = 10;
const GOAL = 0.9;

/** Quantos lugares cada estratégia precisa para atender 9 em cada 10 pessoas. */
function slotsFor(
  sizes: readonly { size: number; complementary: number; popular: number }[],
  key: "complementary" | "popular",
) {
  // Arredonda como o site mostra: 89,95% aparece como 90%.
  return sizes.find((entry) => Math.round(entry[key] * 100) / 100 >= GOAL)?.size ?? null;
}

export function Shelf() {
  const copy = useCopy();
  const [audienceId, setAudienceId] = useState("market");
  const [size, setSize] = useState(6);
  const [view, setView] = useState<View>("relief");
  const audience = shelf.audiences.find(({ id }) => id === audienceId) ?? shelf.audiences[0];
  const demand = useMemo(() => {
    const total = audience.demand.reduce((a, b) => a + b, 0);
    return Float64Array.from(audience.demand, (share) => share / total);
  }, [audience]);
  const heights = useMemo(() => approval(demand, engine.affinity), [demand]);
  const { chosen, complementary, popular } = audience.sizes[size - 1];
  const picks = useMemo(() => chosen.map(capsuleIndex), [chosen]);
  const names = chosen.map((id) => nameOf(copy, capsules[capsuleIndex(id)]));
  const voted = audience.bestSellers.slice(0, size).map((id) => nameOf(copy, capsules[capsuleIndex(id)]));
  const few = slotsFor(audience.sizes, "complementary");
  const many = slotsFor(audience.sizes, "popular");

  return (
    <section className="section shelf" id="prateleira">
      <header>
        <h2>{copy.shelf.title}</h2>
        <p>{copy.shelf.intro}</p>
      </header>

      <div className="shelf-controls">
        <fieldset>
          <legend>{copy.shelf.audience}</legend>
          <div className="choices">
            {shelf.audiences.map(({ id }) => (
              <button key={id} type="button" aria-pressed={id === audienceId} onClick={() => setAudienceId(id)}>
                {copy.shelf.audiences[id]}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="slots">
          <span>
            {copy.shelf.slots}: <b>{size}</b>
          </span>
          <input
            type="range"
            min={SMALLEST}
            max={LARGEST}
            value={size}
            onChange={(event) => setSize(Number(event.target.value))}
          />
        </label>
      </div>

      <div className="shelf-map">
        <ViewSwitch view={view} onChange={setView} />
        <ReliefMap
          belief={demand}
          allowed={everything}
          view={view}
          heights={heights}
          featured={picks}
          decided={picks}
          extraLabels={0}
          label={copy.shelf.map(joinNames(copy, names))}
          detail={() => null}
        />
      </div>

      <div className="shelf-result">
        <h3>{copy.shelf.result}</h3>
        <BarRows
          caption={copy.shelf.result}
          rows={[
            { name: copy.shelf.chosen, value: complementary, strong: true },
            { name: copy.shelf.popular, value: popular },
          ]}
        />
        <dl className="shelf-lists">
          <div>
            <dt>{copy.shelf.chosen}</dt>
            <dd>{joinNames(copy, names)}</dd>
          </div>
          <div>
            <dt>{copy.shelf.popular}</dt>
            <dd>{joinNames(copy, voted)}</dd>
          </div>
        </dl>
        {few !== null && many !== null && few < many && <p className="shelf-reach">{copy.shelf.reach(few, many)}</p>}
        <Curve
          label={`${copy.shelf.result}: ${copy.shelf.chosen}, ${formatPercent(copy, complementary)}; ${copy.shelf.popular}, ${formatPercent(copy, popular)}`}
          axis={copy.shelf.slots.toLocaleLowerCase(copy.locale)}
          start={SMALLEST}
          low={0.4}
          marked={size - SMALLEST}
          height={240}
          series={[
            {
              name: copy.shelf.chosen,
              values: audience.sizes.slice(SMALLEST - 1, LARGEST).map((entry) => entry.complementary),
              strong: true,
              labelAt: 8,
              labelSide: "above",
            },
            {
              name: copy.shelf.popular,
              values: audience.sizes.slice(SMALLEST - 1, LARGEST).map((entry) => entry.popular),
              labelAt: 3,
              labelSide: "below",
            },
          ]}
        />
      </div>
      <p className="aside shelf-note">
        {copy.shelf.why} {copy.shelf.note}
      </p>
    </section>
  );
}
