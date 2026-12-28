import { useMemo } from "react";
import { runSurvey } from "../engine/engine.ts";
import { Bench } from "./Bench.tsx";
import { type Copy, CopyContext } from "./copy.ts";
import { Header } from "./Header.tsx";
import { Footer, Limits, NextStep, ProjectSheet } from "./sections/Closing.tsx";
import { Decision } from "./sections/Decision.tsx";
import { EvidenceSection } from "./sections/Evidence.tsx";
import { Metrics } from "./sections/Metrics.tsx";
import { Problem } from "./sections/Problem.tsx";
import { Shelf } from "./sections/Shelf.tsx";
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
        <Metrics />
        <Problem />
        <Decision address={state.address} />
        <EvidenceSection />
        <Shelf />
        <Limits />
        <NextStep />
        <ProjectSheet />
      </main>
      <Footer />
    </CopyContext>
  );
}
