import type { Locale } from "../i18n/types";

/** What a new docs repository starts with. */
export const DOCS_TEMPLATE_IDS = ["simple", "full", "empty"] as const;
export type DocsTemplateId = (typeof DOCS_TEMPLATE_IDS)[number];

export interface DocsFile {
  path: string;
  content: string;
}

interface Page {
  path: string;
  title: string;
  text: string;
}

interface DocsText {
  intro: string;
  tipsTitle: string;
  tips: string[];
  contentsTitle: string;
  start: Page;
  install: Page;
  reference: Page;
  glossary: Page;
}

const TEXTS: Record<Locale, DocsText> = {
  da: {
    intro: "Her samler vi det, vi skal kunne slå op.",
    tipsTitle: "Sådan skriver du her",
    tips: ["Skriv i editoren", "Tryk ⌘S for at gemme", "Commit og push, når det er færdigt"],
    contentsTitle: "Indhold",
    start: { path: "guides/kom-i-gang.md", title: "Kom i gang", text: "Hvad skal en ny læser gøre først?" },
    install: { path: "guides/installation.md", title: "Installation", text: "Hvad skal der til, og i hvilken rækkefølge?" },
    reference: { path: "reference/oversigt.md", title: "Oversigt", text: "Fakta, der skal være hurtige at finde." },
    glossary: { path: "ordliste.md", title: "Ordliste", text: "Ord og forkortelser, og hvad de betyder." },
  },
  en: {
    intro: "This is where we keep what we need to look up.",
    tipsTitle: "How to write here",
    tips: ["Write in the editor", "Press ⌘S to save", "Commit and push when it is done"],
    contentsTitle: "Contents",
    start: { path: "guides/getting-started.md", title: "Getting started", text: "What should a new reader do first?" },
    install: { path: "guides/installation.md", title: "Installation", text: "What is needed, and in which order?" },
    reference: { path: "reference/overview.md", title: "Overview", text: "Facts that should be quick to find." },
    glossary: { path: "glossary.md", title: "Glossary", text: "Words and abbreviations, and what they mean." },
  },
  de: {
    intro: "Hier sammeln wir, was wir nachschlagen müssen.",
    tipsTitle: "So schreibst du hier",
    tips: ["Schreibe im Editor", "Drücke ⌘S zum Speichern", "Commit und Push, wenn es fertig ist"],
    contentsTitle: "Inhalt",
    start: { path: "guides/erste-schritte.md", title: "Erste Schritte", text: "Was soll ein neuer Leser zuerst tun?" },
    install: { path: "guides/installation.md", title: "Installation", text: "Was wird gebraucht, und in welcher Reihenfolge?" },
    reference: { path: "reference/uebersicht.md", title: "Übersicht", text: "Fakten, die schnell zu finden sein sollen." },
    glossary: { path: "glossar.md", title: "Glossar", text: "Wörter und Abkürzungen und was sie bedeuten." },
  },
  es: {
    intro: "Aquí reunimos lo que necesitamos consultar.",
    tipsTitle: "Cómo escribir aquí",
    tips: ["Escribe en el editor", "Pulsa ⌘S para guardar", "Haz commit y push cuando esté listo"],
    contentsTitle: "Contenido",
    start: { path: "guides/primeros-pasos.md", title: "Primeros pasos", text: "¿Qué debe hacer primero un lector nuevo?" },
    install: { path: "guides/instalacion.md", title: "Instalación", text: "¿Qué hace falta y en qué orden?" },
    reference: { path: "reference/resumen.md", title: "Resumen", text: "Datos que deben encontrarse rápido." },
    glossary: { path: "glosario.md", title: "Glosario", text: "Palabras y abreviaturas, y qué significan." },
  },
  nb: {
    intro: "Her samler vi det vi må kunne slå opp.",
    tipsTitle: "Slik skriver du her",
    tips: ["Skriv i editoren", "Trykk ⌘S for å lagre", "Commit og push når det er ferdig"],
    contentsTitle: "Innhold",
    start: { path: "guides/kom-i-gang.md", title: "Kom i gang", text: "Hva skal en ny leser gjøre først?" },
    install: { path: "guides/installasjon.md", title: "Installasjon", text: "Hva trengs, og i hvilken rekkefølge?" },
    reference: { path: "reference/oversikt.md", title: "Oversikt", text: "Fakta som skal være raske å finne." },
    glossary: { path: "ordliste.md", title: "Ordliste", text: "Ord og forkortelser, og hva de betyr." },
  },
  sv: {
    intro: "Här samlar vi det vi behöver kunna slå upp.",
    tipsTitle: "Så skriver du här",
    tips: ["Skriv i editorn", "Tryck ⌘S för att spara", "Commit och push när det är klart"],
    contentsTitle: "Innehåll",
    start: { path: "guides/kom-igang.md", title: "Kom igång", text: "Vad ska en ny läsare göra först?" },
    install: { path: "guides/installation.md", title: "Installation", text: "Vad behövs, och i vilken ordning?" },
    reference: { path: "reference/oversikt.md", title: "Översikt", text: "Fakta som ska gå snabbt att hitta." },
    glossary: { path: "ordlista.md", title: "Ordlista", text: "Ord och förkortningar, och vad de betyder." },
  },
};

function pagesFor(template: DocsTemplateId, text: DocsText): Page[] {
  switch (template) {
    case "simple":
      return [text.start];
    case "full":
      return [text.start, text.install, text.reference, text.glossary];
    case "empty":
      return [];
  }
}

/** The files of a new repository. The first one is the front page. */
export function docsFiles(template: DocsTemplateId, title: string, locale: Locale): DocsFile[] {
  const text = TEXTS[locale];
  const pages = pagesFor(template, text);
  const list = (lines: string[]) => lines.map((line) => `- ${line}\n`).join("");
  const contents = pages.map((page) => `[${page.title}](${page.path})`);

  return [
    {
      path: "README.md",
      content:
        `# ${title}\n\n${text.intro}\n` +
        (contents.length ? `\n## ${text.contentsTitle}\n\n${list(contents)}` : "") +
        `\n## ${text.tipsTitle}\n\n${list(text.tips)}`,
    },
    ...pages.map((page) => ({ path: page.path, content: `# ${page.title}\n\n${page.text}\n` })),
  ];
}
