import { useEffect, useRef } from "react";
import { stopping } from "../engine/engine.ts";
import type { Question as QuestionData } from "../engine/questions.ts";
import { optionText, questionText, useCopy } from "./copy.ts";

interface Props {
  readonly question: QuestionData;
  readonly number: number;
  readonly onAnswer: (option: string | null) => void;
  /** A opção sob o cursor ou com foco, para o mapa mostrar o efeito antes do clique. */
  readonly onPoint: (option: number | null) => void;
  readonly onBack: (() => void) | null;
  readonly onFinish: (() => void) | null;
}

export function Question({ question, number, onAnswer, onPoint, onBack, onFinish }: Props) {
  const copy = useCopy();
  const heading = useRef<HTMLHeadingElement>(null);

  // Cada pergunta é uma tela nova: quem navega por teclado ou leitor de tela recomeça do título.
  useEffect(() => {
    if (number > 1) heading.current?.focus({ preventScroll: true });
  }, [number]);

  useEffect(() => {
    const choose = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, select, textarea");
      if (typing || event.ctrlKey || event.metaKey || event.altKey) return;
      const option = question.options[Number(event.key) - 1];
      if (option) onAnswer(option.id);
    };
    window.addEventListener("keydown", choose);
    return () => window.removeEventListener("keydown", choose);
  }, [question, onAnswer]);

  return (
    <div className="question">
      <p className="question-count">{copy.quiz.question(number, stopping.maximum)}</p>
      <h2 ref={heading} tabIndex={-1}>
        {questionText(copy, question.id)}
      </h2>
      <ol onPointerLeave={() => onPoint(null)}>
        {question.options.map((option, index) => (
          <li key={option.id}>
            <button
              type="button"
              onClick={() => onAnswer(option.id)}
              onPointerEnter={(event) => event.pointerType === "mouse" && onPoint(index)}
              onFocus={(event) => event.target.matches(":focus-visible") && onPoint(index)}
              onBlur={() => onPoint(null)}
            >
              {optionText(copy, question.id, option.id)}
            </button>
          </li>
        ))}
      </ol>
      <div className="question-ways">
        {onBack && (
          <button type="button" className="link" onClick={onBack}>
            {copy.quiz.back}
          </button>
        )}
        <button type="button" className="link" onClick={() => onAnswer(null)}>
          {copy.quiz.skip}
        </button>
        {onFinish && (
          <button type="button" className="link" onClick={onFinish}>
            {copy.quiz.seeNow}
          </button>
        )}
      </div>
    </div>
  );
}
