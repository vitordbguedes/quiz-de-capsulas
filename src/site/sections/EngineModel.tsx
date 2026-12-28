import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { contenders } from "../../engine/belief.ts";
import { capsules } from "../../engine/catalog.ts";
import { engine, highest, type Survey } from "../../engine/engine.ts";
import { optionIndex, questionIndex, questions } from "../../engine/questions.ts";
import { type Color, heightColor } from "../../map/roast.ts";
import type { Tray } from "../../scene/engine-scene.ts";
import { formatNumber, formatPercent, nameOf, useCopy } from "../copy.ts";
import { Motion } from "../motion.ts";
import { useScene } from "../useScene.ts";

/** Uma resposta e o que o motor sabia antes e depois dela. */
export interface Calculation {
  readonly question: string;
  readonly option: string | null;
  readonly before: Survey;
  readonly after: Survey;
}

const COMPUTE = 2600;
/** Tempo para ler uma etapa antes de o motor passar sozinho para a seguinte. */
const PAUSE = 2200;
const ripe: Color = [255, 198, 26];
const waiting: Color = [141, 152, 116];
const board: Color = [201, 208, 180];
const thread: Color = [236, 232, 216];

interface Props {
  readonly steps: readonly Calculation[];
  readonly current: number;
  readonly playing: boolean;
  readonly onStep: (step: number) => void;
  readonly onPlaying: (playing: boolean) => void;
}

/** As quatro contas que o motor faz a cada resposta, empilhadas na ordem em que acontecem. */
export function EngineModel({ steps, current, playing, onStep, onPlaying }: Props) {
  const copy = useCopy();
  const { model } = copy.decision;
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const captions = useRef<HTMLOListElement>(null);
  const paint = useRef<() => void>(() => {});
  const [motion] = useState(() => new Motion({ progress: 0 }, () => paint.current()));
  const [visible, setVisible] = useState(false);
  const { scene, status } = useScene(
    box,
    canvas,
    async (surface) => {
      const { createEngineScene } = await import("../../scene/engine-scene.ts");
      return createEngineScene(surface, 4, board, thread);
    },
    () => motion.refresh(),
  );
  const step = steps[Math.min(current, steps.length - 1)];
  const { best, approval, belief } = step.after.current;

  useLayoutEffect(() => {
    const trays = traysOf(step);
    const before = current > 0 ? traysOf(steps[current - 1]) : trays.map(empty);
    paint.current = () => {
      if (!box.current || !scene.current) return;
      const { clientWidth: width, clientHeight: height } = box.current;
      if (width === 0) return;
      const floors = scene.current.draw(before, trays, motion.values.progress, width, height);
      floors.forEach((y, index) => {
        const caption = captions.current?.children[index];
        if (caption instanceof HTMLElement) caption.style.setProperty("--floor", `${y.toFixed(1)}px`);
      });
    };
    motion.refresh();
  });

  // Uma resposta nova recomeça a conta de cima, quando a maquete está à vista.
  const computed = useRef<Calculation | null>(null);
  useEffect(() => {
    if (status !== "scene" || !visible || computed.current === step) return;
    computed.current = step;
    motion.values.progress = 0;
    motion.to("progress", 1, COMPUTE);
  }, [step, status, visible, motion]);

  useEffect(() => {
    if (!playing || !visible || status !== "scene") return;
    const timer = window.setTimeout(() => {
      if (current < steps.length - 1) onStep(current + 1);
      else onPlaying(false);
    }, COMPUTE + PAUSE);
    return () => window.clearTimeout(timer);
  }, [playing, visible, status, current, steps.length, onStep, onPlaying]);

  useEffect(() => {
    if (!box.current) return;
    const seen = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    seen.observe(box.current);
    return () => {
      seen.disconnect();
      motion.stop();
    };
  }, [motion]);

  const layers = [
    model.questions,
    model.answer,
    model.doubt(formatNumber(copy, contenders(belief))),
    model.choice(nameOf(copy, capsules[best]), formatPercent(copy, approval[best])),
  ];

  return (
    <figure className="engine-model" data-scene={status ?? "pending"}>
      <div className="engine-stage" ref={box} aria-hidden="true">
        <canvas ref={canvas} />
      </div>
      <ol ref={captions}>
        {layers.map(([name, text]) => (
          <li key={name}>
            <b>{name}</b>
            <span>{text}</span>
          </li>
        ))}
      </ol>
      {status === "scene" && (
        <button
          type="button"
          className="more"
          onClick={() => {
            if (!playing) onStep(0);
            onPlaying(!playing);
          }}
        >
          {playing ? model.pause : model.replay}
        </button>
      )}
    </figure>
  );
}

const empty = (tray: Tray): Tray => ({ ...tray, values: tray.values.map(() => 0) });

function traysOf({ question, option, before, after }: Calculation): Tray[] {
  const asked = questionIndex(question);
  const information = questions.map((_, q) => before.remaining.find((value) => value.question === q)?.information ?? 0);
  const fit = Array.from(
    option === null ? capsules.map(() => 1) : engine.likelihoods[asked][optionIndex(asked, option)],
  );
  const doubt = Array.from(after.current.belief);
  const chances = Array.from(after.current.approval);
  const { best } = after.current;
  const scaled = (values: readonly number[]) => values.map((value) => value / Math.max(...values, 1e-9));
  const roasted = (values: readonly number[]) => values.map((value) => heightColor(0.12 + value * 0.78));
  const favorite = highest(doubt);
  return [
    {
      across: 5,
      values: scaled(information),
      colors: questions.map((_, q) => (q === asked ? ripe : waiting)),
      source: asked,
    },
    { across: 5, values: scaled(fit), colors: roasted(scaled(fit)), source: favorite },
    { across: 5, values: scaled(doubt), colors: roasted(scaled(doubt)), source: favorite },
    { across: 5, values: chances, colors: roasted(chances).with(best, ripe), source: best },
  ];
}
