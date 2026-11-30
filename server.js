// Serwer aplikacji "Szansa CV".
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import multer from "multer";
import Anthropic from "@anthropic-ai/sdk";
import { extractCv, normalizeWhitespace, UnsupportedFileError } from "./src/extract.js";
import { aiAvailable, analyzeWithAi, AiRefusalError } from "./src/analyze-ai.js";
import { analyzeLocally } from "./src/analyze-local.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const MAX_FILE_MB = 10;
const MAX_JOB_CHARS = 30_000;
const MAX_CV_CHARS = 60_000;
const RATE_LIMIT_PER_HOUR = Number(process.env.RATE_LIMIT_PER_HOUR) || 30;

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", true);

const upload = multer({
  storage: multer.memoryStorage(), // pliki nie trafiają na dysk
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 1 },
});

// Prosty limit zapytań na adres IP – chroni przed nadużyciem kosztownego API.
const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const list = (hits.get(req.ip) || []).filter((t) => now - t < 3_600_000);
  if (list.length >= RATE_LIMIT_PER_HOUR) {
    return res.status(429).json({ error: "Za dużo analiz w ciągu godziny. Spróbuj później." });
  }
  list.push(now);
  hits.set(req.ip, list);
  next();
}

app.use(express.static(path.join(here, "public")));

app.get("/api/status", (_req, res) => {
  res.json({ ai: aiAvailable(), maxFileMb: MAX_FILE_MB });
});

app.post("/api/analyze", rateLimit, upload.single("cv"), async (req, res) => {
  try {
    const jobText = normalizeWhitespace(req.body?.job);
    const mode = req.body?.mode === "keywords" ? "keywords" : "auto";

    if (jobText.length < 50) {
      return res.status(400).json({ error: "Wklej pełny opis oferty pracy (co najmniej kilka zdań)." });
    }
    if (jobText.length > MAX_JOB_CHARS) {
      return res.status(400).json({ error: `Opis oferty jest za długi (maks. ${MAX_JOB_CHARS} znaków).` });
    }

    let cvText = "";
    let cvPdf;
    if (req.file) {
      const extracted = await extractCv(req.file);
      cvText = extracted.text;
      if (extracted.kind === "pdf") cvPdf = req.file.buffer;
    } else {
      cvText = normalizeWhitespace(req.body?.cvText);
    }

    if (!cvPdf && cvText.length < 50) {
      return res.status(400).json({ error: "Dodaj plik z CV albo wklej jego treść." });
    }
    if (cvText.length > MAX_CV_CHARS) {
      return res.status(400).json({ error: "CV jest za długie do analizy." });
    }

    const useAi = mode === "auto" && aiAvailable();
    if (useAi) {
      try {
        return res.json(await analyzeWithAi({ jobText, cvText, cvPdf }));
      } catch (err) {
        if (err instanceof AiRefusalError) {
          return res.status(422).json({ error: err.message });
        }
        console.error("Analiza AI nie powiodła się, używam algorytmu lokalnego:", describeError(err));
        if (cvText.length < 50) {
          return res.status(502).json({ error: "Analiza AI jest chwilowo niedostępna, a z tego PDF nie da się odczytać tekstu. Spróbuj ponownie za chwilę." });
        }
        const result = analyzeLocally({ jobText, cvText });
        result.warning = "Analiza AI była chwilowo niedostępna – pokazujemy wynik algorytmu słów kluczowych.";
        return res.json(result);
      }
    }

    if (cvText.length < 50) {
      return res.status(400).json({
        error: "Nie udało się odczytać tekstu z tego PDF (to może być skan). Wklej treść CV jako tekst albo prześlij plik DOCX.",
      });
    }
    return res.json(analyzeLocally({ jobText, cvText }));
  } catch (err) {
    if (err instanceof UnsupportedFileError) {
      return res.status(400).json({ error: err.message });
    }
    console.error("Błąd analizy:", err);
    return res.status(500).json({ error: "Coś poszło nie tak podczas analizy. Spróbuj ponownie." });
  }
});

// Błędy uploadu (np. za duży plik).
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === "LIMIT_FILE_SIZE" ? `Plik jest za duży (maks. ${MAX_FILE_MB} MB).` : "Nie udało się przesłać pliku.";
    return res.status(400).json({ error: msg });
  }
  console.error(err);
  res.status(500).json({ error: "Błąd serwera." });
});

function describeError(err) {
  if (err instanceof Anthropic.APIError) return `${err.status ?? "?"} ${err.name}: ${err.message}`;
  return err?.message || String(err);
}

app.listen(PORT, () => {
  console.log(`Szansa CV działa na http://localhost:${PORT}`);
  console.log(aiAvailable() ? "Tryb: analiza AI (Claude)" : "Tryb: algorytm słów kluczowych (brak ANTHROPIC_API_KEY)");
});
