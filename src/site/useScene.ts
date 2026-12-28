import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import { supports3d } from "../scene/support.ts";

interface Scene {
  dispose(): void;
}

/**
 * Monta uma cena 3D quando a caixa dela está para aparecer na tela e a desmonta com o componente.
 * O código da cena só é baixado nessa hora. `status` diz quem desenha: a cena, ninguém ("none",
 * quando não há placa de vídeo) ou ainda não se sabe (null).
 */
export function useScene<S extends Scene>(
  box: RefObject<HTMLElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  create: (canvas: HTMLCanvasElement) => Promise<S>,
  redraw: () => void,
): { readonly scene: RefObject<S | null>; readonly status: "scene" | "none" | null } {
  const scene = useRef<S | null>(null);
  const [status, setStatus] = useState<"scene" | "none" | null>(null);
  const build = useEffectEvent(create);
  const repaint = useEffectEvent(redraw);

  useEffect(() => {
    const frame = box.current;
    const surface = canvas.current;
    if (!frame || !surface) return;
    let gone = false;

    async function start(surface: HTMLCanvasElement) {
      if (!supports3d()) {
        setStatus("none");
        return;
      }
      try {
        const built = await build(surface);
        if (gone) {
          built.dispose();
          return;
        }
        scene.current = built;
        setStatus("scene");
      } catch (error) {
        console.warn("Sem a cena 3D, a página segue sem ela.", error);
        if (!gone) setStatus("none");
      }
    }

    const lost = () => {
      scene.current = null;
      setStatus("none");
    };
    surface.addEventListener("webglcontextlost", lost);
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        start(surface);
      },
      { rootMargin: "120px" },
    );
    near.observe(frame);
    const resized = new ResizeObserver(() => repaint());
    resized.observe(frame);
    return () => {
      gone = true;
      surface.removeEventListener("webglcontextlost", lost);
      near.disconnect();
      resized.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [box, canvas]);

  return { scene, status };
}
