import { useMemo } from "react";
import paths from "../../../data/paths.json" with { type: "json" };
import { entropy } from "../../engine/belief.ts";
import { capsules } from "../../engine/catalog.ts";
import { type Evidence, runSurvey, type Session, stopping } from "../../engine/engine.ts";
import { questionIndex } from "../../engine/questions.ts";
import { formatNumber, formatPercent, nameOf, optionText, questionText, useCopy } from "../copy.ts";
import { documentUrl } from "../links.ts";
import { type Address, decodeAddress } from "../session-url.ts";

const sample = decodeAddress("#milk.half_dessert.none_foam.thin_sugar.touch_size.cup_spice.sometimes");

export function Decision({ address }: { readonly address: Address }) {
  const copy = useCopy();
  const { decision } = copy;
  const answered = address.session.evidence.some((item) => item.kind === "answer");
  return (
    <section className="section decision">
      <h2>{decision.title}</h2>
      <p className="lead">{decision.intro}</p>
      <dl className="rules">
        {decision.rules(formatNumber(copy, paths.paths)).map(({ title, text }) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <div className="log">
        <h3>{answered ? decision.log : decision.sampleLog}</h3>
        {!answered && <p>{decision.sampleNote}</p>}
        <Log address={answered ? address : sample} />
        <p className="aside">
          <a href={documentUrl("docs/arquitetura.md")}>{decision.link}</a>
        </p>
      </div>
    </section>
  );
}

interface Step {
  readonly question: string;
  readonly option: string | null;
  /** Fração da dúvida daquele momento que a pergunta tiraria, em média. */
  readonly doubt: number;
  /** Quanto a chance de agradar subiria, em média. */
  readonly gain: number;
  readonly leader: number;
  readonly chance: number;
}

type Answer = Extract<Evidence, { kind: "answer" }>;

/** Refaz o teste resposta por resposta e anota por que cada pergunta foi feita. */
function readLog(session: Session): Step[] {
  const answers = session.evidence.filter((item): item is Answer => item.kind === "answer");
  return answers.map((answer, index) => {
    const before = runSurvey({ ...session, evidence: answers.slice(0, index) });
    const after = runSurvey({ ...session, evidence: answers.slice(0, index + 1) }).current;
    const value = before.remaining.find(({ question }) => question === questionIndex(answer.question));
    return {
      question: answer.question,
      option: answer.option,
      doubt: (value?.information ?? 0) / entropy(before.current.belief),
      gain: value?.decision ?? 0,
      leader: after.best,
      chance: after.approval[after.best],
    };
  });
}

function Log({ address }: { readonly address: Address }) {
  const copy = useCopy();
  const { decision } = copy;
  const { session, early } = address;
  const steps = useMemo(() => readLog(session), [session]);
  const closing = useMemo(() => {
    const answers = session.evidence.filter((item) => item.kind === "answer");
    const survey = runSurvey({ ...session, evidence: answers });
    if (survey.next) return early ? decision.early : decision.running;
    if (answers.length >= stopping.maximum) return decision.limited;
    const best = Math.max(...survey.remaining.map((value) => value.decision));
    return decision.stopped(formatNumber(copy, best * 100, 1));
  }, [copy, decision, early, session]);
  const widest = Math.max(...steps.map((step) => step.doubt));
  const points = (value: number) => decision.points(`+${formatNumber(copy, value * 100, 1)}`);

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">{decision.step}</th>
            <th scope="col">{decision.question}</th>
            <th scope="col">{decision.doubt}</th>
            <th scope="col">{decision.gain}</th>
            <th scope="col">{decision.leader}</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((step, index) => (
            <tr key={step.question}>
              <td>{index + 1}</td>
              <td>
                {questionText(copy, step.question)}{" "}
                <b>{step.option ? optionText(copy, step.question, step.option) : copy.quiz.skipped}</b>
              </td>
              <td className="log-doubt" data-label={decision.doubt}>
                <i style={{ width: `${(step.doubt / widest) * 60}%` }} aria-hidden="true" />
                <span>{formatPercent(copy, step.doubt)}</span>
              </td>
              <td data-label={decision.gain}>{points(step.gain)}</td>
              <td data-label={decision.leader}>
                {nameOf(copy, capsules[step.leader])} <span>{formatPercent(copy, step.chance)}</span>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={5}>{closing}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
