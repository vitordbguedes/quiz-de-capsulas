import { useEffect, useMemo, useState } from "react";
import { capsuleIndex, capsules, type Group } from "../../engine/catalog.ts";
import { type Copy, formatNumber, formatPercent, joinNames, nameOf, useCopy } from "../copy.ts";
import {
  changeOwnList,
  FEWEST,
  type OwnItem,
  type OwnList,
  ownAddress,
  ownIds,
  ownNames,
  useOwnList,
} from "../own-list.ts";
import { bestSeller, demandFromSales, readAnswers } from "../own-shelf.ts";
import type { PilotReport } from "../pilot.ts";
import { type Address, encodeAddress, LONGEST_NAME } from "../session-url.ts";

const groups: readonly Group[] = ["black", "milk", "sweet", "no-coffee"];
const blank: OwnItem = { name: "", sold: 0 };
/** Quantas pessoas o protocolo do piloto pede antes de qualquer conclusão. */
const PILOT = 100;
const MOST_NAMED = 3;

function setItem(id: string, change: Partial<OwnItem> | null): void {
  changeOwnList((list) => {
    const { [id]: previous, ...others } = list.items;
    return { ...list, items: change === null ? others : { ...others, [id]: { ...blank, ...previous, ...change } } };
  });
}

interface Props {
  readonly onStart: (address: Address) => void;
  readonly onShelf: (audience: "sales" | "answers") => void;
}

/** O quiz com as cápsulas de quem visita: a lista, o convite e as respostas que voltam. */
export function OwnCapsules({ onStart, onShelf }: Props) {
  const copy = useCopy();
  const { own } = copy;
  const list = useOwnList();
  const marked = ownIds(list).length;
  return (
    <section className="section own" id="uso">
      <header>
        <h2>{own.title}</h2>
        <p>{own.intro}</p>
      </header>
      <div className="own-list">
        {groups.map((group) => (
          <fieldset key={group}>
            <legend>{own.groups[group]}</legend>
            {capsules
              .filter((capsule) => capsule.group === group)
              .map(({ id }) => (
                <OwnRow key={id} id={id} item={list.items[id]} />
              ))}
          </fieldset>
        ))}
      </div>
      <div className="own-start">
        <p aria-live="polite">
          <b>{own.count(formatNumber(copy, marked))}</b> {marked < FEWEST && own.few}
        </p>
        <div>
          <button
            type="button"
            className="button own-go"
            disabled={marked < FEWEST}
            onClick={() => onStart(ownAddress(list))}
          >
            {own.start}
          </button>
          {demandFromSales(list) && (
            <button type="button" className="more" onClick={() => onShelf("sales")}>
              {own.toShelf}
            </button>
          )}
          {marked > 0 && (
            <button type="button" className="link" onClick={() => changeOwnList((now) => ({ ...now, items: {} }))}>
              {own.clear}
            </button>
          )}
        </div>
        <p className="aside">{own.note}</p>
      </div>
      <Share list={list} />
      <Collect list={list} onShelf={() => onShelf("answers")} />
    </section>
  );
}

function OwnRow({ id, item }: { readonly id: string; readonly item: OwnItem | undefined }) {
  const copy = useCopy();
  const { own } = copy;
  const type = copy.capsules[id][0];
  return (
    <div className="own-row" data-marked={item !== undefined}>
      <label className="own-type">
        <input
          type="checkbox"
          checked={item !== undefined}
          onChange={(event) => setItem(id, event.target.checked ? {} : null)}
        />
        {type}
      </label>
      {item && (
        <>
          <input
            type="text"
            value={item.name}
            maxLength={LONGEST_NAME}
            placeholder={own.name}
            aria-label={own.field(own.name, type)}
            onChange={(event) => setItem(id, { name: event.target.value })}
          />
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={item.sold || ""}
            placeholder={own.sold}
            aria-label={own.field(own.sold, type)}
            onChange={(event) => setItem(id, { sold: Math.max(0, Number(event.target.value) || 0) })}
          />
        </>
      )}
    </div>
  );
}

/** O nome da embalagem quando existe; o do tipo quando não. */
export function withOwnNames(copy: Copy, names: Readonly<Record<string, string>>): Copy {
  const renamed = Object.entries(names).map(([id, name]) => [id, [name, copy.capsules[id][1]] as const]);
  return renamed.length === 0 ? copy : { ...copy, capsules: { ...copy.capsules, ...Object.fromEntries(renamed) } };
}

function Share({ list }: { readonly list: OwnList }) {
  const copy = useCopy();
  const { own } = copy;
  const [compare, setCompare] = useState(false);
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState<{ size: number; path: string } | null>(null);
  const seller = ownIds(list).length >= FEWEST ? bestSeller(list) : null;
  const hash = encodeAddress(ownAddress(list, compare ? seller : null));
  const link = () => `${location.origin}${location.pathname}${hash ? `#${hash}` : ""}`;

  // biome-ignore lint/correctness/useExhaustiveDependencies: o link muda quando o fragmento muda.
  useEffect(() => {
    let live = true;
    import("uqr").then(({ encode }) => {
      const { size, data } = encode(link(), { ecc: "L", border: 2 });
      const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join("");
      if (live) setCode({ size, path });
    });
    return () => {
      live = false;
    };
  }, [hash]);

  async function copyLink() {
    await navigator.clipboard.writeText(link());
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="own-share">
      <h3>{own.share}</h3>
      <p>{own.shareText}</p>
      {seller && (
        <label className="own-compare">
          <input type="checkbox" checked={compare} onChange={(event) => setCompare(event.target.checked)} />
          {own.compare(nameOf(withOwnNames(copy, ownNames(list)), capsules[capsuleIndex(seller)]))}
        </label>
      )}
      <div className="own-code">
        <svg viewBox={`0 0 ${code?.size ?? 1} ${code?.size ?? 1}`} role="img" aria-label={own.qr}>
          <rect width="100%" height="100%" fill="#fff" />
          <path d={code?.path ?? ""} fill="#1d120c" shapeRendering="crispEdges" />
        </svg>
        <div>
          <button type="button" className="button" onClick={copyLink}>
            <span aria-live="polite">{copied ? copy.result.copied : own.copy}</span>
          </button>
          <button type="button" className="link" disabled={!code} onClick={() => code && downloadCode(code, own.file)}>
            {own.download}
          </button>
        </div>
      </div>
    </div>
  );
}

/** PNG com cada módulo em 16 pixels: imprime nítido em qualquer tamanho de cartaz. */
function downloadCode({ size, path }: { size: number; path: string }, name: string): void {
  const canvas = document.createElement("canvas");
  canvas.width = size * 16;
  canvas.height = size * 16;
  const context = canvas.getContext("2d");
  if (!context) return;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.scale(16, 16);
  context.fillStyle = "#1d120c";
  context.fill(new Path2D(path));
  const anchor = document.createElement("a");
  anchor.href = canvas.toDataURL("image/png");
  anchor.download = `${name}.png`;
  anchor.click();
}

function Collect({ list, onShelf }: { readonly list: OwnList; readonly onShelf: () => void }) {
  const base = useCopy();
  const { own } = base;
  const copy = withOwnNames(base, ownNames(list));
  const answers = useMemo(() => readAnswers(list.answers), [list.answers]);
  return (
    <div className="own-collect">
      <h3>{own.collect}</h3>
      <p>{own.collectText}</p>
      <textarea
        rows={5}
        value={list.answers}
        aria-label={own.links}
        placeholder={own.links}
        spellCheck={false}
        onChange={(event) => {
          const text = event.target.value;
          changeOwnList((now) => ({ ...now, answers: text }));
        }}
      />
      <div className="own-reading" aria-live="polite">
        {answers === null ? (
          <p>{own.none}</p>
        ) : (
          <>
            <p>
              <b>{own.read(formatNumber(copy, answers.people), formatNumber(copy, answers.ignored))}</b>{" "}
              {own.top(
                joinNames(
                  copy,
                  answers.popular.slice(0, MOST_NAMED).map((c) => nameOf(copy, capsules[c])),
                ),
              )}
            </p>
            {answers.tasted > 0 && (
              <p>{own.liked(formatNumber(copy, answers.liked), formatNumber(copy, answers.tasted))}</p>
            )}
            {answers.pilot.people > 0 && <Verdict copy={copy} report={answers.pilot} />}
            <button type="button" className="more" onClick={onShelf}>
              {own.collectShelf}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** A regra de docs/piloto.md. Antes das cem pessoas, mostra a conta e não conclui nada. */
function Verdict({ copy, report }: { readonly copy: Copy; readonly report: PilotReport }) {
  const { own } = copy;
  const { people, recommended, control, interval, passed } = report;
  const [low, high] = interval;
  const points = (value: number) => formatNumber(copy, value * 100);
  if (people < PILOT) {
    return <p>{own.early(formatNumber(copy, PILOT - people))}</p>;
  }
  return (
    <p>
      {own.pilot(
        formatNumber(copy, people),
        formatPercent(copy, recommended),
        formatPercent(copy, control),
        points(low),
        points(high),
      )}{" "}
      <b>{passed ? own.passed : high < 0 ? own.failed : own.open}</b>
    </p>
  );
}
