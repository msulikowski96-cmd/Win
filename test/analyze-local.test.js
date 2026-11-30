import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { analyzeLocally } from "../src/analyze-local.js";
import { SKILLS, findSkill } from "../src/skills.js";

const fixture = (name) => fs.readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");
const job = fixture("oferta-frontend.txt");

test("dopasowane CV dostaje wysoki wynik", () => {
  const r = analyzeLocally({ jobText: job, cvText: fixture("cv-dopasowane.txt") });
  assert.ok(r.score >= 75, `wynik ${r.score}`);
  assert.equal(r.method, "keywords");
  const matched = r.matchedRequirements.map((m) => m.requirement);
  for (const skill of ["React", "TypeScript", "Git", "Next.js"]) assert.ok(matched.includes(skill), skill);
  assert.deepEqual(
    r.missingRequirements.map((m) => m.requirement),
    ["Docker"],
  );
});

test("niedopasowane CV dostaje niski wynik i listę braków", () => {
  const r = analyzeLocally({ jobText: job, cvText: fixture("cv-niedopasowane.txt") });
  assert.ok(r.score <= 30, `wynik ${r.score}`);
  const react = r.missingRequirements.find((m) => m.requirement === "React");
  assert.equal(react.importance, "kluczowe");
  assert.ok(r.missingRequirements.some((m) => m.requirement.startsWith("Język angielski")));
});

test("wynik ma poprawny format", () => {
  const r = analyzeLocally({ jobText: job, cvText: fixture("cv-dopasowane.txt") });
  assert.ok(Number.isInteger(r.score) && r.score >= 0 && r.score <= 100);
  for (const v of Object.values(r.categoryScores)) assert.ok(v >= 0 && v <= 100);
  for (const key of ["verdict", "role", "summary"]) assert.equal(typeof r[key], "string");
  for (const key of ["matchedRequirements", "missingRequirements", "strengths", "improvements", "keywordsToAdd"]) {
    assert.ok(Array.isArray(r[key]), key);
  }
});

test("wymagany staż jest odczytywany z oferty, a staż z CV z dat", () => {
  const r = analyzeLocally({
    jobText: "Szukamy osoby\nWymagania:\n- minimum 5 lat doświadczenia w Java\n- Spring Boot",
    cvText: "Doświadczenie\n01.2022 – 12.2023 Java Developer, Firma A\nJava, Spring",
  });
  const exp = r.missingRequirements.find((m) => m.requirement.startsWith("Doświadczenie"));
  assert.ok(exp, "brak stażu powinien być na liście");
  assert.ok(r.categoryScores.experience < 50);
});

test("słownik umiejętności: granice słów", () => {
  const skill = (name) => SKILLS.find((s) => s.name === name);
  assert.equal(findSkill(skill("Java"), "Znam JavaScript"), null);
  assert.ok(findSkill(skill("JavaScript"), "Znam JavaScript"));
  assert.equal(findSkill(skill("JavaScript"), "Next.js"), null);
  assert.ok(findSkill(skill("C#"), "C#, .NET"));
  assert.ok(findSkill(skill(".NET"), "C#, .NET"));
  assert.ok(findSkill(skill("C++"), "Programuję w C++."));
  assert.ok(findSkill(skill("Komunikatywność"), "Jestem komunikatywna"));
});
