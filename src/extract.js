// Wyciąganie tekstu z przesłanego CV (PDF, DOCX, TXT/MD).
import path from "node:path";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const SUPPORTED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md"];

export class UnsupportedFileError extends Error {}

export function detectKind(file) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (ext === ".pdf" || file.mimetype === "application/pdf") return "pdf";
  if (
    ext === ".docx" ||
    file.mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "docx";
  }
  if (ext === ".txt" || ext === ".md" || file.mimetype?.startsWith("text/")) {
    return "text";
  }
  throw new UnsupportedFileError(
    `Nieobsługiwany format pliku. Dozwolone: ${SUPPORTED_EXTENSIONS.join(", ")}.`,
  );
}

/**
 * Zwraca { kind, text }. Dla PDF bez warstwy tekstowej (np. skan) text będzie pusty –
 * analiza AI i tak może odczytać taki plik, bo dostaje oryginalny PDF.
 */
export async function extractCv(file) {
  const kind = detectKind(file);
  let text = "";

  if (kind === "pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(file.buffer));
    const result = await extractText(pdf, { mergePages: true });
    text = Array.isArray(result.text) ? result.text.join("\n") : result.text;
  } else if (kind === "docx") {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    text = result.value;
  } else {
    text = file.buffer.toString("utf8");
  }

  return { kind, text: normalizeWhitespace(text) };
}

export function normalizeWhitespace(text) {
  return (text || "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t ]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
