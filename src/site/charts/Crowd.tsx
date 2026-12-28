import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Color } from "../../map/roast.ts";
import { formatPercent, useCopy } from "../copy.ts";
import { Motion } from "../motion.ts";
import { useScene } from "../useScene.ts";

interface Method {
  readonly name: string;
  readonly value: number;
  /** Os métodos de que o gráfico fala. Os outros são comparação. */
  readonly strong?: boolean;
}

const tones: Record<"strong" | "plain" | "empty", Color> = {
  strong: [122, 63, 18],
  plain: [137, 149, 115],
  empty: [226, 229, 214],
};

/** Cem cápsulas por método: ficam em pé as de quem gostou do que recebeu. */
export function Crowd({ methods }: { readonly methods: readonly Method[] }) {
  const copy = useCopy();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const paint = useRef<() => void>(() => {});
  const [motion] = useState(() => new Motion({ progress: 0 }, () => paint.current()));
  const { scene, status } = useScene(
    box,
    canvas,
    async (surface) => {
      const { createCrowdScene } = await import("../../scene/crowd-scene.ts");
      const groups = methods.map(({ value, strong }) => ({
        liked: Math.round(value * 100),
        color: strong ? tones.strong : tones.plain,
      }));
      return createCrowdScene(surface, groups, tones.empty);
    },
    () => motion.refresh(),
  );

  useLayoutEffect(() => {
    paint.current = () => {
      const item = list.current?.firstElementChild;
      if (!box.current || !scene.current || !(item instanceof HTMLElement)) return;
      const { clientWidth: width, clientHeight: height } = box.current;
      if (width === 0) return;
      // A folha de estilo decide quantos cabem por linha e quanto espaço sobra acima do texto.
      const across = Math.round(width / item.offsetWidth);
      const caption = item.offsetHeight - Number.parseFloat(getComputedStyle(item).paddingTop);
      scene.current.draw(motion.values.progress, across, caption, width, height);
    };
  });

  // As cápsulas se levantam quando o gráfico entra na tela, uma vez.
  useEffect(() => {
    if (status !== "scene" || !box.current) return;
    motion.refresh();
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        motion.to("progress", 1, 2600);
      },
      { threshold: 0.35 },
    );
    seen.observe(box.current);
    return () => {
      seen.disconnect();
      motion.stop();
    };
  }, [status, motion]);

  return (
    <div className="crowd" data-scene={status === "scene"}>
      <div className="crowd-stage" ref={box} aria-hidden="true">
        <canvas ref={canvas} />
      </div>
      <ul ref={list}>
        {methods.map(({ name, value, strong = false }) => (
          <li key={name} data-strong={strong}>
            <b>{formatPercent(copy, value)}</b>
            <span>{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
