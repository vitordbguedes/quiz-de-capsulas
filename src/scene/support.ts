let answer: boolean | null = null;

/**
 * Vale a pena abrir a cena 3D? Sem placa de vídeo o navegador até desenha, mas devagar, e o relevo
 * em canvas dá conta. `?3d` no endereço força a cena, para testar numa máquina sem placa.
 */
export function supports3d(): boolean {
  if (answer !== null) return answer;
  const forced = new URLSearchParams(location.search).has("3d");
  const context = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: !forced });
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  answer = context !== null;
  return answer;
}

export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
