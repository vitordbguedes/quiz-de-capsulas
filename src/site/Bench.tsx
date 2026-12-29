import { useMemo, useRef, useState } from "react";
import { contenders } from "../engine/belief.ts";
import { capsules } from "../engine/catalog.ts";
import { type Evidence, engine, runSurvey, type Survey } from "../engine/engine.ts";
import { questions } from "../engine/questions.ts";
import { type Point, positions } from "../map/layout.ts";
import { formatNumber, formatPercent, nameOf, optionText, useCopy } from "./copy.ts";
import { Legend } from "./map/Legend.tsx";
import { ReliefMap, type View } from "./map/ReliefMap.tsx";
import { ViewSwitch } from "./map/ViewSwitch.tsx";
import { Question } from "./Question.tsx";
import { Result } from "./Result.tsx";
import type { useAddress } from "./useAddress.ts";

const isAnswer = (item: Evidence) => item.kind === "answer";
/** O quanto o relevo se inclina para a resposta que está sob o cursor. */
const LEAN = 0.45;

interface Props {
  readonly state: ReturnType<typeof useAddress>;
  readonly survey: Survey;
}

/** A bancada: a pergunta ou o resultado de um lado, o mapa do outro. */
export function Bench({ state, survey }: Props) {
  const { address, add, back, finish, restrict } = state;
  const { session, early } = address;
  const copy = useCopy();
  const [view, setView] = useState<View>("relief");
  const [hovered, setHovered] = useState<number | null>(null);
  const [wantsMore, setWantsMore] = useState(false);
  const heat = useRef<HTMLCanvasElement>(null);

  const answers = session.evidence.filter(isAnswer);
  const tasted = answers.length < session.evidence.length;
  const open = tasted ? null : (survey.next ?? (wantsMore ? (survey.remaining[0] ?? null) : null));
  const finished = (early && !wantsMore) || open === null;

  /** O estado logo depois da última resposta, sem as provas: dele saem o trio e a trilha. */
  const answered = useMemo(
    () => (tasted ? runSurvey({ ...session, evidence: session.evidence.filter(isAnswer) }) : survey),
    [session, survey, tasted],
  );

  const { best, approval, belief } = survey.current;
  const shown = useMemo(() => {
    if (finished || hovered === null || open === null) return belief;
    const likelihood = engine.likelihoods[open.question][hovered];
    const after = belief.map((chance, c) => chance * likelihood[c]);
    const total = after.reduce((a, b) => a + b, 0);
    return belief.map((chance, c) => chance + (after[c] / total - chance) * LEAN);
  }, [belief, finished, hovered, open]);

  const trail = useMemo(
    () => (finished ? [...answered.stages.map((stage) => centerOf(stage.belief)), positions[best]] : undefined),
    [answered, best, finished],
  );

  const leader = nameOf(copy, capsules[best]);
  const leaderChance = formatPercent(copy, approval[best]);

  function answer(option: string | null) {
    if (!open) return;
    setHovered(null);
    setWantsMore(false);
    add({ kind: "answer", question: questions[open.question].id, option });
  }

  return (
    <section className="bench night" data-finished={finished} data-started={answers.length > 0}>
      <div className="bench-heat" aria-hidden="true">
        <div>
          <canvas ref={heat} />
        </div>
      </div>
      <div className="bench-intro">
        <h1 className={answers.length > 0 ? "visually-hidden" : undefined}>{copy.quiz.title}</h1>
        {answers.length === 0 && <p>{copy.quiz.intro}</p>}
        {answers.length > 0 && !finished && (
          <p className="so-far">
            {copy.quiz.soFar}:{" "}
            {answers
              .map((item) => (item.option ? optionText(copy, item.question, item.option) : copy.quiz.skipped))
              .join("; ")}
          </p>
        )}
      </div>

      <div className="bench-map">
        <dl className="map-status">
          <div>
            <dt>{copy.map.contenders}</dt>
            <dd>{copy.map.ofTotal(formatNumber(copy, contenders(belief)), capsules.length)}</dd>
          </div>
          {!finished && answers.length > 0 && (
            <div>
              <dt>{copy.map.leading}</dt>
              <dd>
                {leader}, {leaderChance}
              </dd>
            </div>
          )}
        </dl>
        <ViewSwitch view={view} onChange={setView} />
        <ReliefMap
          belief={shown}
          allowed={survey.allowed}
          view={view}
          heights={approval}
          featured={[best]}
          decided={finished ? [best] : undefined}
          trail={trail}
          heat={heat}
          extraLabels={finished ? 3 : 4}
          label={copy.map.label(leader, leaderChance)}
          detail={(c) => (survey.allowed[c] ? formatPercent(copy, approval[c]) : copy.map.excluded)}
        />
        <Legend mark={approval[best]} />
      </div>

      <div className="bench-work" id="teste" tabIndex={-1}>
        {finished ? (
          <Result
            state={state}
            survey={survey}
            answered={answered}
            onMore={() => {
              setWantsMore(true);
            }}
          />
        ) : (
          open && (
            <Question
              key={open.question}
              question={questions[open.question]}
              number={answers.length + 1}
              onAnswer={answer}
              onPoint={setHovered}
              onBack={answers.length > 0 ? back : null}
              onFinish={answers.length > 0 ? finish : null}
            />
          )
        )}
        <fieldset className="leave-out">
          <legend>{copy.quiz.leaveOut}</legend>
          <label>
            <input
              type="checkbox"
              checked={session.restrictions.noMilk}
              onChange={(event) => restrict({ noMilk: event.target.checked }, finished)}
            />
            {copy.quiz.milk}
          </label>
          <label>
            <input
              type="checkbox"
              checked={session.restrictions.noCaffeine}
              onChange={(event) => restrict({ noCaffeine: event.target.checked }, finished)}
            />
            {copy.quiz.caffeine}
          </label>
        </fieldset>
        <div className="bench-own">
          {session.available ? (
            <>
              <p>
                {survey.unavailable
                  ? copy.own.unavailable
                  : copy.own.active(formatNumber(copy, session.available.length))}
              </p>
              <button
                type="button"
                className="link"
                onClick={() => state.open({ ...address, session: { ...session, available: undefined }, names: {} })}
              >
                {copy.own.whole}
              </button>
            </>
          ) : (
            <button type="button" className="more" onClick={() => document.getElementById("uso")?.scrollIntoView()}>
              {copy.own.invite}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** Centro de massa da dúvida: anda para o cume conforme as respostas chegam. */
function centerOf(belief: Float64Array): Point {
  const total = { x: 0, y: 0 };
  belief.forEach((chance, c) => {
    total.x += chance * positions[c].x;
    total.y += chance * positions[c].y;
  });
  return total;
}
