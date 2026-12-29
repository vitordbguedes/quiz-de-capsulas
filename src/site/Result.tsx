import { useEffect, useRef, useState } from "react";
import { capsuleIndex, capsules } from "../engine/catalog.ts";
import { recommend, type Survey } from "../engine/engine.ts";
import { descriptionOf, formatNumber, formatPercent, nameOf, useCopy } from "./copy.ts";
import { changeOwnList, ownIds, useOwnList } from "./own-list.ts";
import { ChangeList, PathList } from "./Path.tsx";
import type { useAddress } from "./useAddress.ts";

/** Abaixo disto o ganho apareceria como 0,0 ponto. */
const NOTICEABLE = 0.0005;

interface Props {
  readonly state: ReturnType<typeof useAddress>;
  readonly survey: Survey;
  /** O teste sem as provas: o trio não pode mudar enquanto a pessoa prova. */
  readonly answered: Survey;
  readonly onMore: () => void;
}

export function Result({ state, survey, answered, onMore }: Props) {
  const copy = useCopy();
  const { address, restart, back } = state;
  const heading = useRef<HTMLHeadingElement>(null);
  const { best, approval } = survey.current;
  const capsule = capsules[best];
  const verdicts = new Map(
    address.session.evidence.flatMap((item) => (item.kind === "tasting" ? [[item.capsule, item.liked] as const] : [])),
  );
  const confirmed = verdicts.get(capsule.id) === true;
  const { trio, best: firstPick } = recommend(answered);
  const another = survey.remaining[0];
  const gain = another && another.decision >= NOTICEABLE ? formatNumber(copy, another.decision * 100, 1) : null;

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="result">
      <p className="result-kicker">
        {best === firstPick || confirmed ? copy.result.title : copy.result.afterRejection}
      </p>
      <h2 ref={heading} tabIndex={-1}>
        <mark>{nameOf(copy, capsule)}</mark>
      </h2>
      <p className="result-description">{descriptionOf(copy, capsule)}</p>
      <p className="result-chance">
        {confirmed ? (
          copy.result.confirmed
        ) : (
          <>
            <b>{formatPercent(copy, approval[best])}</b>
            <span>
              {copy.result.chance}.{!address.session.available && ` ${copy.result.baseline(formatPercent(copy, 0.2))}`}
            </span>
          </>
        )}
      </p>
      <Actions address={address} survey={answered} onRestart={restart} onBack={back} />
      {verdicts.size === 0 && another && (
        <p className="result-more">
          <button type="button" className="link" onClick={onMore}>
            {copy.result.more}
          </button>{" "}
          {copy.result.moreText(gain, answered.next === null)}
        </p>
      )}

      <Tasting state={state} trio={trio.chosen} coverage={trio.coverage} verdicts={verdicts} survey={survey} />
      <SaveAnswer onSaved={restart} />
      <PathList session={address.session} survey={answered} />
      <ChangeList session={address.session} />
    </div>
  );
}

/** Num balcão, várias pessoas respondem no mesmo aparelho. Só aparece para quem montou uma lista nele. */
function SaveAnswer({ onSaved }: { readonly onSaved: () => void }) {
  const copy = useCopy();
  const list = useOwnList();
  if (ownIds(list).length === 0) return null;
  return (
    <p className="result-save">
      <button
        type="button"
        className="button"
        onClick={() => {
          changeOwnList((now) => ({ ...now, answers: `${now.answers.trimEnd()}\n${location.href}`.trimStart() }));
          onSaved();
        }}
      >
        {copy.own.save}
      </button>
    </p>
  );
}

interface ActionsProps {
  readonly address: ReturnType<typeof useAddress>["address"];
  readonly survey: Survey;
  readonly onRestart: () => void;
  readonly onBack: () => void;
}

function Actions({ address, survey, onRestart, onBack }: ActionsProps) {
  const copy = useCopy();
  const [status, setStatus] = useState<"idle" | "copied" | "drawing">("idle");

  async function copyLink() {
    await navigator.clipboard.writeText(location.href);
    setStatus("copied");
    window.setTimeout(() => setStatus("idle"), 2500);
  }

  async function download() {
    setStatus("drawing");
    try {
      const { downloadCard } = await import("./card.ts");
      await downloadCard({ copy, survey, session: address.session, link: location.href });
    } finally {
      setStatus("idle");
    }
  }

  return (
    <div className="result-actions">
      <button type="button" className="button" onClick={download} disabled={status === "drawing"}>
        {status === "drawing" ? copy.result.preparing : copy.result.download}
      </button>
      <button type="button" className="button" onClick={copyLink}>
        <span aria-live="polite">{status === "copied" ? copy.result.copied : copy.result.copy}</span>
      </button>
      <button type="button" className="link" onClick={onRestart}>
        {copy.result.again}
      </button>
      <button type="button" className="link" onClick={onBack}>
        {copy.quiz.back}
      </button>
    </div>
  );
}

interface TastingProps {
  readonly state: ReturnType<typeof useAddress>;
  readonly trio: readonly number[];
  readonly coverage: number;
  readonly verdicts: ReadonlyMap<string, boolean>;
  readonly survey: Survey;
}

/** O retorno de quem provou volta para o motor como mais uma evidência. */
function Tasting({ state, trio, coverage, verdicts, survey }: TastingProps) {
  const copy = useCopy();
  const { best, approval } = survey.current;
  const name = nameOf(copy, capsules[best]);
  const confirmed = verdicts.get(capsules[best].id) === true;
  const { control } = state.address;
  const compared = control === null ? null : capsuleIndex(control);
  const tastings = compared === null || trio.includes(compared) ? trio : [...trio, compared];
  return (
    <section className="tasting">
      <h3>{trio.length === 3 ? copy.result.trio : copy.result.trioFew}</h3>
      {trio.length === 3 && <p>{copy.result.trioText(formatPercent(copy, coverage))}</p>}
      <ul>
        {tastings.map((c) => {
          const { id } = capsules[c];
          const verdict = verdicts.get(id);
          return (
            <li key={id}>
              <div>
                <b>{nameOf(copy, capsules[c])}</b>
                <span>{c === compared ? copy.result.control : descriptionOf(copy, capsules[c])}</span>
              </div>
              {([true, false] as const).map((liked) => (
                <button
                  key={String(liked)}
                  type="button"
                  aria-pressed={verdict === liked}
                  aria-label={`${nameOf(copy, capsules[c])}: ${liked ? copy.result.liked : copy.result.disliked}`}
                  onClick={() => state.taste(id, verdict === liked ? null : liked)}
                >
                  {liked ? copy.result.liked : copy.result.disliked}
                </button>
              ))}
            </li>
          );
        })}
      </ul>
      <p className="tasting-note" aria-live="polite">
        {verdicts.size === 0
          ? copy.result.tasted
          : confirmed
            ? copy.result.kept(name)
            : copy.result.moved(name, formatPercent(copy, approval[best]))}
      </p>
    </section>
  );
}
