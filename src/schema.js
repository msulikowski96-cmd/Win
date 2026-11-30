// Wspólny format wyniku analizy – zwracany zarówno przez AI, jak i przez algorytm lokalny.
import { z } from "zod";

export const AnalysisSchema = z.object({
  score: z
    .number()
    .int()
    .describe("Szansa na zaproszenie na rozmowę, liczba całkowita 0–100."),
  verdict: z
    .string()
    .describe("Krótki werdykt, 2–5 słów, np. 'Wysokie szanse'."),
  role: z.string().describe("Nazwa stanowiska wyczytana z oferty."),
  summary: z
    .string()
    .describe("2–4 zdania podsumowania, zwracając się do kandydata na 'Ty'."),
  categoryScores: z.object({
    skills: z.number().int().describe("Umiejętności techniczne/twarde, 0–100."),
    experience: z.number().int().describe("Doświadczenie zawodowe, 0–100."),
    education: z.number().int().describe("Wykształcenie i certyfikaty, 0–100."),
    languages: z.number().int().describe("Języki obce, 0–100."),
  }),
  matchedRequirements: z
    .array(
      z.object({
        requirement: z.string(),
        evidence: z.string().describe("Co w CV potwierdza to wymaganie."),
      }),
    )
    .describe("Wymagania z oferty, które CV spełnia."),
  missingRequirements: z
    .array(
      z.object({
        requirement: z.string(),
        importance: z.enum(["kluczowe", "ważne", "mile widziane"]),
        tip: z.string().describe("Jak uzupełnić lub lepiej pokazać ten brak."),
      }),
    )
    .describe("Wymagania z oferty, których w CV brakuje lub są słabo pokazane."),
  strengths: z.array(z.string()).describe("Mocne strony kandydata pod tę ofertę."),
  improvements: z
    .array(z.string())
    .describe("Konkretne poprawki do wprowadzenia w CV pod tę ofertę."),
  keywordsToAdd: z
    .array(z.string())
    .describe("Słowa kluczowe z oferty, które warto dodać do CV (jeśli są prawdziwe)."),
});

const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

export function verdictFor(score) {
  if (score >= 80) return "Bardzo wysokie szanse";
  if (score >= 65) return "Wysokie szanse";
  if (score >= 45) return "Średnie szanse";
  if (score >= 25) return "Niskie szanse";
  return "Bardzo niskie szanse";
}

/** Przycina liczby do zakresu 0–100 i uzupełnia brakujące pola. */
export function normalizeResult(result) {
  const score = clamp(result.score);
  const cs = result.categoryScores || {};
  return {
    ...result,
    score,
    verdict: result.verdict || verdictFor(score),
    categoryScores: {
      skills: clamp(cs.skills),
      experience: clamp(cs.experience),
      education: clamp(cs.education),
      languages: clamp(cs.languages),
    },
    matchedRequirements: result.matchedRequirements || [],
    missingRequirements: result.missingRequirements || [],
    strengths: result.strengths || [],
    improvements: result.improvements || [],
    keywordsToAdd: result.keywordsToAdd || [],
  };
}
