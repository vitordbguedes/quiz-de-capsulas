import { prefersStill } from "../../scene/support.ts";

interface Track {
  readonly from: number;
  readonly to: number;
  readonly start: number;
  readonly duration: number;
}

const ease = (share: number) => 1 - (1 - share) ** 4;

/**
 * Valores que mudam com o tempo, num só relógio: enquanto algum se move, `paint` roda a cada
 * quadro; quando todos chegam, para. Quem pediu menos movimento vê direto o estado final.
 */
export class Motion<Name extends string> {
  readonly values: Record<Name, number>;
  readonly #paint: () => void;
  readonly #tracks = new Map<Name, Track>();
  #request = 0;

  constructor(initial: Record<Name, number>, paint: () => void) {
    this.values = { ...initial };
    this.#paint = paint;
  }

  to(name: Name, target: number, duration: number): void {
    if (prefersStill() || duration === 0) {
      this.#tracks.delete(name);
      this.values[name] = target;
      this.#schedule();
      return;
    }
    this.#tracks.set(name, { from: this.values[name], to: target, start: performance.now(), duration });
    this.#schedule();
  }

  /** Pede um quadro novo sem mexer em nenhum valor. */
  refresh(): void {
    this.#schedule();
  }

  stop(): void {
    cancelAnimationFrame(this.#request);
    this.#request = 0;
  }

  #schedule(): void {
    if (this.#request === 0) this.#request = requestAnimationFrame(this.#step);
  }

  readonly #step = (now: number) => {
    this.#request = 0;
    for (const [name, { from, to, start, duration }] of this.#tracks) {
      const share = Math.min(1, Math.max(0, now - start) / duration);
      this.values[name] = share === 1 ? to : from + (to - from) * ease(share);
      if (share === 1) this.#tracks.delete(name);
    }
    this.#paint();
    if (this.#tracks.size > 0) this.#schedule();
  };
}
