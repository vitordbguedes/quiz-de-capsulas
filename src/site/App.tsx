import { useMemo } from "react";
import { runSurvey } from "../engine/engine.ts";
import { Bench } from "./Bench.tsx";
import { type Copy, CopyContext } from "./copy.ts";
import { Header } from "./Header.tsx";
import { useAddress } from "./useAddress.ts";

export function App({ copy }: { readonly copy: Copy }) {
  const state = useAddress();
  const { session } = state.address;
  const survey = useMemo(() => runSurvey(session), [session]);
  return (
    <CopyContext value={copy}>
      <Header />
      <main>
        <Bench state={state} survey={survey} />
      </main>
    </CopyContext>
  );
}
