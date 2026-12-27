import { useCopy } from "../copy.ts";
import type { View } from "./ReliefMap.tsx";

interface Props {
  readonly view: View;
  readonly onChange: (view: View) => void;
}

const views: readonly View[] = ["relief", "plan"];

export function ViewSwitch({ view, onChange }: Props) {
  const copy = useCopy();
  return (
    <fieldset className="switch">
      <legend className="visually-hidden">{copy.map.view}</legend>
      {views.map((candidate) => (
        <button key={candidate} type="button" aria-pressed={candidate === view} onClick={() => onChange(candidate)}>
          {copy.map[candidate]}
        </button>
      ))}
    </fieldset>
  );
}
