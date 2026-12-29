import { useMemo, useState } from "react";
import { runSurvey } from "../engine/engine.ts";
import { Bench } from "./Bench.tsx";
import { type Copy, CopyContext } from "./copy.ts";
import { Header } from "./Header.tsx";
import { Footer, Limits, NextStep, ProjectSheet } from "./sections/Closing.tsx";
import { Decision } from "./sections/Decision.tsx";
import { EvidenceSection } from "./sections/Evidence.tsx";
import { Metrics } from "./sections/Metrics.tsx";
import { OwnCapsules, withOwnNames } from "./sections/OwnCapsules.tsx";
import { Problem } from "./sections/Problem.tsx";
import { Shelf } from "./sections/Shelf.tsx";
import { useAddress } from "./useAddress.ts";

export function App({ copy }: { readonly copy: Copy }) {
  const state = useAddress();
  const { session, names } = state.address;
  /** O teste fala das cápsulas pelo nome que veio no link. */
  const named = useMemo(() => withOwnNames(copy, names), [copy, names]);
  const [audience, setAudience] = useState("market");
  const show = (id: string) => document.getElementById(id)?.scrollIntoView();
  const survey = useMemo(() => runSurvey(session), [session]);
  return (
    <CopyContext value={copy}>
      <Header />
      <main>
        <CopyContext value={named}>
          <Bench state={state} survey={survey} />
        </CopyContext>
        <Metrics />
        <OwnCapsules
          onStart={(address) => {
            state.open(address);
            show("teste");
          }}
          onShelf={(source) => {
            setAudience(source);
            show("prateleira");
          }}
        />
        <Problem />
        <CopyContext value={named}>
          <Decision address={state.address} />
        </CopyContext>
        <EvidenceSection />
        <Shelf audience={audience} onAudience={setAudience} />
        <Limits />
        <NextStep />
        <ProjectSheet />
      </main>
      <Footer />
    </CopyContext>
  );
}
