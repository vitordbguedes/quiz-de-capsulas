import { useMemo, useState } from "react";
import shelf from "../../../data/shelf.json" with { type: "json" };
import { approval } from "../../engine/approval.ts";
import { capsuleIndex, capsules } from "../../engine/catalog.ts";
import { engine } from "../../engine/engine.ts";
import { BarRows } from "../charts/BarRows.tsx";
import { Curve } from "../charts/Curve.tsx";
import { CopyContext, formatNumber, formatPercent, joinNames, nameOf, useCopy } from "../copy.ts";
import { ReliefMap, type View } from "../map/ReliefMap.tsx";
import { ViewSwitch } from "../map/ViewSwitch.tsx";
import { ownNames, useOwnList } from "../own-list.ts";
import { type Demand, demandFromSales, ownSizes, readAnswers } from "../own-shelf.ts";
import { withOwnNames } from "./OwnCapsules.tsx";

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

interface Props {
  /** Um público simulado, ou "sales" e "answers" para os dados da própria pessoa. */
  readonly audience: string;
  readonly onAudience: (id: string) => void;
}

export function Shelf({ audience: wanted, onAudience }: Props) {
  const base = useCopy();
  const list = useOwnList();
  const sales = useMemo(() => demandFromSales(list), [list]);
  const answers = useMemo(() => readAnswers(list.answers), [list.answers]);
  const own: Demand | null = wanted === "sales" ? sales : wanted === "answers" ? answers : null;
  const audienceId = own || shelf.audiences.some(({ id }) => id === wanted) ? wanted : shelf.audiences[0].id;
  const copy = useMemo(() => (own ? withOwnNames(base, ownNames(list)) : base), [base, list, own]);
  const [slots, setSlots] = useState(6);
  const [view, setView] = useState<View>("relief");
  const audience = useMemo(() => {
    if (!own) return shelf.audiences.find(({ id }) => id === audienceId) ?? shelf.audiences[0];
    const bestSellers = own.popular.map((c) => capsules[c].id);
    return { demand: Array.from(own.demand), bestSellers, sizes: ownSizes(own, list, LARGEST + 1) };
  }, [audienceId, list, own]);
  // Numa prateleira com tudo o que a loja tem, não há o que escolher.
  const largest = own ? Math.max(SMALLEST, Math.min(LARGEST, audience.sizes.length - 1)) : LARGEST;
  const popularName =
    wanted === "sales" && own
      ? copy.shelf.bestSelling
      : wanted === "answers" && own
        ? copy.shelf.mostRecommended
        : copy.shelf.popular;
  const demand = useMemo(() => {
    const total = audience.demand.reduce((a, b) => a + b, 0);
    return Float64Array.from(audience.demand, (share) => share / total);
  }, [audience]);
  const heights = useMemo(() => approval(demand, engine.affinity), [demand]);
  const size = Math.min(slots, largest);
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
              <button key={id} type="button" aria-pressed={id === audienceId} onClick={() => onAudience(id)}>
                {copy.shelf.audiences[id]}
              </button>
            ))}
            {sales && (
              <button type="button" aria-pressed={audienceId === "sales"} onClick={() => onAudience("sales")}>
                {copy.shelf.ownSales}
              </button>
            )}
            {answers && (
              <button type="button" aria-pressed={audienceId === "answers"} onClick={() => onAudience("answers")}>
                {copy.shelf.ownAnswers}
              </button>
            )}
          </div>
        </fieldset>
        <label className="slots">
          <span>
            {copy.shelf.slots}: <b>{size}</b>
          </span>
          <input
            type="range"
            min={SMALLEST}
            max={largest}
            value={size}
            onChange={(event) => setSlots(Number(event.target.value))}
          />
        </label>
        {!sales && !answers && (
          <button type="button" className="more" onClick={() => document.getElementById("uso")?.scrollIntoView()}>
            {copy.shelf.invite}
          </button>
        )}
      </div>

      <div className="shelf-map">
        <ViewSwitch view={view} onChange={setView} />
        <CopyContext value={copy}>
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
        </CopyContext>
      </div>

      <div className="shelf-result">
        <h3>{copy.shelf.result}</h3>
        <BarRows
          caption={copy.shelf.result}
          rows={[
            { name: copy.shelf.chosen, value: complementary, strong: true },
            { name: popularName, value: popular },
          ]}
        />
        <dl className="shelf-lists">
          <div>
            <dt>{copy.shelf.chosen}</dt>
            <dd>{joinNames(copy, names)}</dd>
          </div>
          <div>
            <dt>{popularName}</dt>
            <dd>{joinNames(copy, voted)}</dd>
          </div>
        </dl>
        {own
          ? few !== null &&
            few >= SMALLEST && <p className="shelf-reach">{copy.shelf.ownReach(formatNumber(copy, few))}</p>
          : few !== null && many !== null && few < many && <p className="shelf-reach">{copy.shelf.reach(few, many)}</p>}
        {largest > SMALLEST + 1 && (
          <Curve
            label={`${copy.shelf.result}: ${copy.shelf.chosen}, ${formatPercent(copy, complementary)}; ${popularName}, ${formatPercent(copy, popular)}`}
            axis={copy.shelf.slots.toLocaleLowerCase(copy.locale)}
            start={SMALLEST}
            low={own ? 0 : 0.4}
            marked={size - SMALLEST}
            height={240}
            series={[
              {
                name: copy.shelf.chosen,
                values: audience.sizes.slice(SMALLEST - 1, largest).map((entry) => entry.complementary),
                strong: true,
                labelAt: Math.min(8, largest - SMALLEST),
                labelSide: "above",
              },
              {
                name: popularName,
                values: audience.sizes.slice(SMALLEST - 1, largest).map((entry) => entry.popular),
                labelAt: Math.min(3, Math.floor((largest - SMALLEST) / 2)),
                labelSide: "below",
              },
            ]}
          />
        )}
      </div>
      <p className="aside shelf-note">{own ? copy.shelf.ownNote : `${copy.shelf.why} ${copy.shelf.note}`}</p>
    </section>
  );
}
