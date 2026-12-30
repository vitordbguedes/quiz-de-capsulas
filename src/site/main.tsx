import "@fontsource-variable/bitter/wght.css";
import "./styles/base.css";
import "./styles/bench.css";
import "./styles/map.css";
import "./styles/reading.css";
import "./styles/authorship.css";
import "./styles/phone.css";
import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { type Copy, type Language, languages } from "./copy.ts";

const load: Record<Language, () => Promise<Copy>> = {
  pt: () => import("./i18n/pt.ts").then((module) => module.pt),
  en: () => import("./i18n/en.ts").then((module) => module.en),
  es: () => import("./i18n/es.ts").then((module) => module.es),
  it: () => import("./i18n/it.ts").then((module) => module.it),
  fr: () => import("./i18n/fr.ts").then((module) => module.fr),
};

const language = languages.find((code) => document.documentElement.lang.startsWith(code)) ?? "pt";
const root = document.getElementById("root");
if (!root) throw new Error("Falta o elemento #root");

const copy = await load[language]();
const app = (
  <StrictMode>
    <App copy={copy} />
  </StrictMode>
);
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
