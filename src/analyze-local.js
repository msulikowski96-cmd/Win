// Algorytm lokalny: ocena dopasowania CV do oferty bez AI.
// Porównuje umiejętności (ze słownika), staż pracy, języki obce, wykształcenie
// i ogólne słowa kluczowe. Działa offline i bez klucza API.
import { SKILLS, findSkill } from "./skills.js";
import { normalizeResult, verdictFor } from "./schema.js";

const WEIGHT = { kluczowe: 3, ważne: 2, "mile widziane": 1 };

// ---------- Podział oferty na sekcje ----------

const SECTION_RULES = [
  { re: /mile widzian|nice to have|dodatkow\p{L}* atut|będzie atutem|atutem będzie|preferred|bonus points|plusem będzie|good to have/iu, kind: "mile widziane" },
  { re: /wymagani|wymagamy|oczekujemy|oczekiwani|czego oczekujemy|requirements|must have|must-have|qualifications|what we expect|szukamy osoby|our expectations|kogo szukamy|twoje kwalifikacje|profil kandydata/iu, kind: "kluczowe" },
  { re: /obowiązk|zakres zadań|responsibilities|your tasks|twoje zadania|czym będziesz się zajmować|what you will do|zadania/iu, kind: "ważne" },
  { re: /oferujemy|we offer|benefit|co zyskujesz|what we offer|zapewniamy|o nas|about us|o firmie|klauzula|rodo|informujemy/iu, kind: "pomiń" },
];

function isHeaderLine(line) {
  const t = line.trim();
  return t.length > 0 && t.length <= 70 && !/[.;]$/.test(t) && SECTION_RULES.some((r) => r.re.test(t));
}

/** Dzieli opis oferty na linie z przypisaną ważnością. */
function classifyJobLines(jobText) {
  let current = "ważne";
  const out = [];
  for (const raw of jobText.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (isHeaderLine(line)) {
      current = SECTION_RULES.find((r) => r.re.test(line)).kind;
      continue;
    }
    let kind = current;
    // Pojedyncza linia może sama mówić, że to "mile widziane".
    if (SECTION_RULES[0].re.test(line)) kind = "mile widziane";
    out.push({ line, kind });
  }
  return out;
}

function stronger(a, b) {
  if (!a) return b;
  return WEIGHT[a] >= WEIGHT[b] ? a : b;
}

// ---------- Umiejętności ----------

function snippet(text, index, len = 90) {
  const start = Math.max(0, index - 30);
  const s = text.slice(start, start + len).replace(/\s+/g, " ").trim();
  return (start > 0 ? "…" : "") + s + (start + len < text.length ? "…" : "");
}

function analyzeSkills(jobLines, cvText) {
  const required = new Map(); // name -> importance
  for (const { line, kind } of jobLines) {
    if (kind === "pomiń") continue;
    for (const skill of SKILLS) {
      if (findSkill(skill, line)) {
        required.set(skill.name, stronger(required.get(skill.name), kind));
      }
    }
  }

  const matched = [];
  const missing = [];
  let got = 0;
  let total = 0;
  for (const [name, importance] of required) {
    const skill = SKILLS.find((s) => s.name === name);
    const hit = findSkill(skill, cvText);
    total += WEIGHT[importance];
    if (hit) {
      got += WEIGHT[importance];
      matched.push({ requirement: name, importance, evidence: snippet(cvText, hit.index) });
    } else {
      missing.push({ requirement: name, importance });
    }
  }
  return { matched, missing, score: total ? (got / total) * 100 : null };
}

// ---------- Doświadczenie ----------

const NOW_YEAR = new Date().getFullYear();
const NOW_MONTH = new Date().getMonth() + 1;
const EDU_CONTEXT = /uniwersytet|politechnik|akademi|uczelni|studia|liceum|technikum|szkoł|university|college|school|licencjat|magister|inżynier|bachelor|master|wydział|kierunek/iu;

function requiredYears(jobText) {
  const re = /(\d{1,2})\s*\+?\s*(?:[-–]\s*\d{1,2}\s*)?(?:lat|lata|rok|roku|years?|yrs)\b[^.\n]{0,60}?(?:doświadcz|experience|pracy|komercyjn)|(?:doświadcz|experience)[^.\n]{0,40}?(?:min\.?|minimum|co najmniej|at least|od)?\s*(\d{1,2})\s*\+?\s*(?:lat|lata|rok|roku|years?)/giu;
  let years = null;
  for (const m of jobText.matchAll(re)) {
    const n = Number(m[1] ?? m[2]);
    if (n > 0 && n < 30) years = years === null ? n : Math.min(years, n);
  }
  if (years !== null) return years;
  if (/\b(senior|lead|ekspert|expert|principal|starszy)\b/iu.test(jobText)) return 5;
  if (/\b(mid|regular|specjalist\p{L}*)\b/iu.test(jobText)) return 2;
  return 0;
}

function cvYears(cvText) {
  const intervals = [];
  const rangeRe = /(?:(\d{1,2})[./-])?((?:19|20)\d{2})\s*(?:r\.?)?\s*(?:[-–—]|do|to)\s*(?:(\d{1,2})[./-])?((?:19|20)\d{2}|obecnie|teraz|nadal|aktualnie|dziś|dzis|present|now|current|today)/giu;
  for (const m of cvText.matchAll(rangeRe)) {
    const context = cvText.slice(Math.max(0, m.index - 120), m.index + m[0].length + 80);
    const lineStart = cvText.lastIndexOf("\n", m.index) + 1;
    const lineEnd = cvText.indexOf("\n", m.index);
    const line = cvText.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
    if (EDU_CONTEXT.test(line) || EDU_CONTEXT.test(context.slice(0, 120))) continue;
    const startY = Number(m[2]);
    const startM = Number(m[1]) || 1;
    const isNow = !/^\d/.test(m[4]);
    const endY = isNow ? NOW_YEAR : Number(m[4]);
    const endM = isNow ? NOW_MONTH : Number(m[3]) || 12;
    const start = startY * 12 + startM;
    const end = endY * 12 + endM;
    if (end > start && startY >= 1970 && endY <= NOW_YEAR) intervals.push([start, end]);
  }
  // Scal nachodzące się okresy, żeby nie liczyć równoległych prac podwójnie.
  intervals.sort((a, b) => a[0] - b[0]);
  let months = 0;
  let cur = null;
  for (const iv of intervals) {
    if (!cur || iv[0] > cur[1]) {
      if (cur) months += cur[1] - cur[0];
      cur = [...iv];
    } else {
      cur[1] = Math.max(cur[1], iv[1]);
    }
  }
  if (cur) months += cur[1] - cur[0];
  let years = months / 12;

  // Deklaracja wprost, np. "5 lat doświadczenia".
  for (const m of cvText.matchAll(/(\d{1,2})\s*\+?\s*(?:lat|lata|years?)\s*(?:of\s+)?(?:doświadcz|experience)/giu)) {
    years = Math.max(years, Number(m[1]));
  }
  return Math.round(years * 10) / 10;
}

function analyzeExperience(jobText, cvText) {
  const need = requiredYears(jobText);
  const have = cvYears(cvText);
  let score;
  if (need === 0) score = 100;
  else if (have === 0) score = 25;
  else score = Math.min(100, (have / need) * 100);
  return { need, have, score };
}

// ---------- Języki obce ----------

const LANGUAGES = [
  { name: "angielski", re: /angielsk\p{L}*|english/iu },
  { name: "niemiecki", re: /niemieck\p{L}*|german/iu },
  { name: "francuski", re: /francusk\p{L}*|french/iu },
  { name: "hiszpański", re: /hiszpańsk\p{L}*|spanish/iu },
  { name: "włoski", re: /włosk\p{L}*|italian/iu },
  { name: "rosyjski", re: /rosyjsk\p{L}*|russian/iu },
  { name: "ukraiński", re: /ukraińsk\p{L}*|ukrainian/iu },
  { name: "niderlandzki", re: /niderlandzk\p{L}*|holendersk\p{L}*|dutch/iu },
];

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

function levelNear(text, index, span) {
  const around = text.slice(Math.max(0, index - 30), index + span);
  const cefr = around.match(/\b([ABC][12])\b/i);
  if (cefr) return LEVELS.indexOf(cefr[1].toUpperCase());
  if (/ojczyst|native|biegł|fluent|proficien|c2/iu.test(around)) return 5;
  if (/zaawansowan|advanced/iu.test(around)) return 4;
  if (/bardzo dobr|very good|upper.?intermediate|dobr\p{L}*|good/iu.test(around)) return 3;
  if (/komunikatywn|communicative|intermediate|średnio/iu.test(around)) return 2;
  if (/podstawow|basic|elementary/iu.test(around)) return 1;
  return null;
}

function analyzeLanguages(jobLines, cvText) {
  const reqs = [];
  for (const { line, kind } of jobLines) {
    if (kind === "pomiń") continue;
    for (const lang of LANGUAGES) {
      const m = lang.re.exec(line);
      if (m && !reqs.some((r) => r.name === lang.name)) {
        reqs.push({ name: lang.name, level: levelNear(line, m.index, 60), importance: kind });
      }
    }
  }
  if (reqs.length === 0) return { reqs, results: [], score: 100 };

  const results = reqs.map((req) => {
    const lang = LANGUAGES.find((l) => l.name === req.name);
    const m = lang.re.exec(cvText);
    if (!m) return { ...req, have: null, score: 0 };
    const have = levelNear(cvText, m.index, 50);
    let score = 100;
    if (req.level !== null && have !== null) {
      const gap = req.level - have;
      score = gap <= 0 ? 100 : gap === 1 ? 70 : 40;
    } else if (req.level !== null && have === null) {
      score = 75; // język jest w CV, ale bez poziomu
    }
    return { ...req, have, score };
  });
  const score = results.reduce((s, r) => s + r.score, 0) / results.length;
  return { reqs, results, score };
}

// ---------- Wykształcenie ----------

function analyzeEducation(jobLines, cvText) {
  const reqLine = jobLines.find(
    ({ line, kind }) =>
      kind !== "pomiń" &&
      /wykształceni\p{L}* wyższ|higher education|degree|studia|studiów|bachelor|master|magister|inżynier|absolwent|graduate/iu.test(line),
  );
  if (!reqLine) return { required: false, has: null, score: 100 };
  const has = /uniwersytet|politechnik|akademi|szkoł\p{L}* wyższ|university|college|licencjat|magister|\bmgr\b|inżynier|\binż\b|bachelor|master|\bbsc\b|\bmsc\b|studia/iu.test(cvText);
  const score = has ? 100 : reqLine.kind === "mile widziane" ? 60 : 20;
  return { required: true, has, line: reqLine.line, importance: reqLine.kind, score };
}

// ---------- Słowa kluczowe ----------

const STOPWORDS = new Set(
  (
    "oraz także również który która które których którym jest będzie będziesz będą mamy masz może możesz jako przez przy " +
    "tego tych tym ten tej taka takie takich swoje swoich naszej naszego nasz nasze naszych naszym twoje twoich twoim " +
    "osoba osoby osób kandydat kandydata kandydatów praca pracy pracę pracować firma firmy firmie zespół zespołu zespole " +
    "bardzo dobra dobre dobry dobrą znajomość znajomości umiejętność umiejętności doświadczenie doświadczenia wymagania " +
    "mile widziane oferujemy obowiązki zakres stanowisko stanowiska projekt projektów projekty klientów klienta " +
    "with that this will have from your about their they them what which work team experience knowledge skills " +
    "ability strong good years must nice requirements responsibilities offer company role position candidate " +
    "within across using such other also more than well like including based level able join working " +
    "lata roku poziomie poziom nowych nowe nowy zdalnie zdalna zdalnej hybrydowo hybrydowa stacjonarnie " +
    "tworzenie tworzenia funkcji funkcjonalności komercyjnego komercyjne komercyjnym aplikacji aplikacje aplikacja " +
    "współpraca współpracy pisanie pisania minimum język języka polski polsku angielski angielskiego wiedza " +
    "codzienna codziennie nowoczesnych rozwój rozwoju wsparcie udział realizacja realizacji przygotowywanie " +
    "remote hybrid office building develop development create creating writing support"
  ).split(/\s+/),
);

function tokens(text) {
  return (text.toLowerCase().match(/[\p{L}][\p{L}\p{N}+#.-]{3,}/gu) || [])
    .map((t) => t.replace(/[.-]+$/, ""))
    .filter((t) => t.length >= 4 && !STOPWORDS.has(t));
}

const stem = (w) => w.slice(0, Math.min(w.length, w.length > 7 ? 6 : 5));

function analyzeKeywords(jobLines, cvText, skillNames) {
  const counts = new Map();
  for (const { line, kind } of jobLines) {
    if (kind === "pomiń") continue;
    for (const t of tokens(line)) counts.set(t, (counts.get(t) || 0) + WEIGHT[kind]);
  }
  // Pomijamy słowa należące do umiejętności – te są liczone osobno.
  const skillWords = new Set(skillNames.flatMap((n) => n.toLowerCase().split(/\s+/)));
  const top = [...counts.entries()]
    .filter(([w]) => !skillWords.has(w))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25)
    .map(([w]) => w);
  if (top.length === 0) return { top, counts, missing: [], score: 100 };
  const cvStems = new Set(tokens(cvText).map(stem));
  const missing = top.filter((w) => !cvStems.has(stem(w)));
  return { top, counts, missing, score: ((top.length - missing.length) / top.length) * 100 };
}

// ---------- Złożenie wyniku ----------

function detectRole(jobText) {
  const explicit = jobText.match(/(?:stanowisko|position|job title|rola)\s*[:\-–]\s*([^\n]{3,80})/iu);
  if (explicit) return explicit[1].trim();
  const first = jobText
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.length >= 3 && l.length <= 80 && !isHeaderLine(l));
  return first || "Stanowisko z oferty";
}

const TIPS = {
  kluczowe: (r) => `Jeśli znasz „${r}”, napisz o tym wyraźnie – najlepiej w opisie doświadczenia, z konkretnym projektem lub efektem. To wymaganie obowiązkowe.`,
  ważne: (r) => `Dodaj „${r}” do sekcji umiejętności i pokaż, gdzie tego używałeś. Jeśli nie znasz – warto uzupełnić (kurs, projekt).`,
  "mile widziane": (r) => `„${r}” to atut, nie warunek. Wpisz, jeśli masz choć podstawy.`,
};

export function analyzeLocally({ jobText, cvText }) {
  const jobLines = classifyJobLines(jobText);
  const skills = analyzeSkills(jobLines, cvText);
  const exp = analyzeExperience(jobText, cvText);
  const langs = analyzeLanguages(jobLines, cvText);
  const edu = analyzeEducation(jobLines, cvText);
  const kw = analyzeKeywords(
    jobLines,
    cvText,
    [...skills.matched, ...skills.missing].map((s) => s.requirement),
  );

  const skillScore = skills.score ?? kw.score;
  let score =
    skillScore * 0.45 + exp.score * 0.2 + kw.score * 0.15 + langs.score * 0.1 + edu.score * 0.1;
  const missingKey = skills.missing.filter((m) => m.importance === "kluczowe").length;
  score -= Math.min(20, missingKey * 5);
  score = Math.max(0, Math.min(100, Math.round(score)));

  const matchedRequirements = skills.matched.map(({ requirement, evidence }) => ({ requirement, evidence }));
  const missingRequirements = skills.missing
    .sort((a, b) => WEIGHT[b.importance] - WEIGHT[a.importance])
    .map(({ requirement, importance }) => ({ requirement, importance, tip: TIPS[importance](requirement) }));

  if (exp.need > 0) {
    if (exp.have >= exp.need) {
      matchedRequirements.push({
        requirement: `Doświadczenie: min. ${exp.need} ${exp.need === 1 ? "rok" : "lat(a)"}`,
        evidence: `Z dat w CV wynika ok. ${exp.have} lat(a) doświadczenia.`,
      });
    } else {
      missingRequirements.unshift({
        requirement: `Doświadczenie: min. ${exp.need} ${exp.need === 1 ? "rok" : "lat(a)"}`,
        importance: "kluczowe",
        tip:
          exp.have === 0
            ? "Nie udało się odczytać stażu z CV. Podaj przy każdej pracy daty od–do (np. 03.2020 – obecnie)."
            : `Z dat w CV wynika ok. ${exp.have} lat(a). Opisz projekty, praktyki i freelance, które też się liczą.`,
      });
    }
  }

  for (const l of langs.results) {
    const label = `Język ${l.name}${l.level !== null ? ` (${LEVELS[l.level]})` : ""}`;
    if (l.score >= 100) {
      matchedRequirements.push({ requirement: label, evidence: `W CV: ${l.name}${l.have !== null ? ` ${LEVELS[l.have]}` : ""}.` });
    } else {
      missingRequirements.push({
        requirement: label,
        importance: l.importance === "pomiń" ? "ważne" : l.importance,
        tip:
          l.have === null && l.score === 0
            ? `Dodaj sekcję „Języki” i wpisz ${l.name} z poziomem (np. B2), jeśli go znasz.`
            : l.have === null
              ? `Dopisz poziom znajomości (A1–C2) przy języku ${l.name}m.`
              : `Oferta oczekuje wyższego poziomu. Jeśli masz certyfikat lub używasz języka w pracy, napisz o tym.`,
      });
    }
  }

  if (edu.required) {
    if (edu.has) {
      matchedRequirements.push({ requirement: "Wykształcenie", evidence: "CV zawiera informacje o studiach." });
    } else {
      missingRequirements.push({
        requirement: "Wykształcenie (wymagane w ofercie)",
        importance: edu.importance === "pomiń" ? "ważne" : edu.importance,
        tip: "Dodaj sekcję „Wykształcenie” z nazwą uczelni, kierunkiem i latami nauki.",
      });
    }
  }

  const strengths = [];
  if (skills.matched.length) {
    strengths.push(`Spełniasz ${skills.matched.length} z ${skills.matched.length + skills.missing.length} wymagań technicznych/umiejętności wykrytych w ofercie: ${skills.matched.slice(0, 6).map((m) => m.requirement).join(", ")}.`);
  }
  if (exp.need > 0 && exp.have >= exp.need) strengths.push(`Twój staż (ok. ${exp.have} lat) pokrywa wymagania oferty.`);
  if (exp.need === 0 && exp.have > 0) strengths.push(`Masz ok. ${exp.have} lat(a) doświadczenia zawodowego.`);
  if (langs.reqs.length && langs.score >= 100) strengths.push("Spełniasz wymagania językowe.");
  if (kw.top.length && kw.score >= 60) strengths.push("Słownictwo Twojego CV dobrze pokrywa się z treścią ogłoszenia.");
  if (!strengths.length) strengths.push("CV zawiera część informacji przydatnych dla tej oferty, ale wymaga dopasowania.");

  const improvements = [];
  const keyMissing = skills.missing.filter((m) => m.importance === "kluczowe").map((m) => m.requirement);
  if (keyMissing.length) improvements.push(`Najpierw zajmij się wymaganiami obowiązkowymi, których nie widać w CV: ${keyMissing.join(", ")}.`);
  if (kw.missing.length >= 5) improvements.push("Użyj w CV tych samych słów, co ogłoszenie – systemy ATS i rekruterzy szukają dosłownych dopasowań.");
  if (exp.have === 0) improvements.push("Przy każdym stanowisku podaj daty od–do – bez nich trudno ocenić Twój staż.");
  improvements.push("Na górze CV dodaj 2–3 zdania podsumowania skrojone pod to stanowisko.");
  improvements.push("Przy obowiązkach podawaj liczby i efekty (np. „skróciłem czas obsługi o 30%”), a nie tylko zadania.");

  // Do podpowiedzi trafiają tylko słowa powtarzające się w ofercie – pojedyncze wystąpienia to zwykle szum.
  const keywordsToAdd = [
    ...skills.missing.map((m) => m.requirement),
    ...kw.missing.filter((w) => kw.counts.get(w) >= 4).slice(0, 6),
  ].slice(0, 12);

  const verdict = verdictFor(score);
  const summary =
    `${verdict} (${score}/100) według dopasowania słów kluczowych. ` +
    (skills.matched.length + skills.missing.length
      ? `Twoje CV pokrywa ${skills.matched.length} z ${skills.matched.length + skills.missing.length} umiejętności wymienionych w ofercie`
      : "W ofercie nie wykryto konkretnych umiejętności ze słownika, więc ocena opiera się głównie na słowach kluczowych") +
    (exp.need > 0 ? `, oferta wymaga ok. ${exp.need} lat doświadczenia, a z CV wynika ok. ${exp.have}.` : ".") +
    " To szybka ocena automatyczna – analiza AI daje dokładniejszy wynik.";

  return {
    ...normalizeResult({
      score,
      verdict,
      role: detectRole(jobText),
      summary,
      categoryScores: {
        skills: skillScore,
        experience: exp.score,
        education: edu.score,
        languages: langs.score,
      },
      matchedRequirements,
      missingRequirements,
      strengths,
      improvements,
      keywordsToAdd,
    }),
    method: "keywords",
  };
}
