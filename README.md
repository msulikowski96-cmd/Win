# Szansa CV

Aplikacja internetowa, która ocenia, jakie szanse ma Twoje CV na konkretną ofertę pracy.

1. Wklejasz opis oferty pracy.
2. Dodajesz swoje CV (PDF, DOCX, TXT) albo wklejasz jego treść.
3. Dostajesz:
   - wynik od 0 do 100 (szansa na zaproszenie na rozmowę) i werdykt,
   - dopasowanie w kategoriach: umiejętności, doświadczenie, wykształcenie, języki,
   - listę wymagań, które spełniasz (z fragmentem CV, który to potwierdza),
   - listę braków z oznaczeniem ważności (kluczowe / ważne / mile widziane) i wskazówką,
   - konkretne poprawki do CV i słowa kluczowe, które warto dodać.

## Jak to działa

Aplikacja ma dwa tryby oceny:

| Tryb | Kiedy działa | Jak ocenia |
|---|---|---|
| **Analiza AI** | gdy na serwerze ustawiony jest `ANTHROPIC_API_KEY` | Model Claude czyta ofertę i CV (także skany PDF), wyodrębnia wymagania, porównuje je z doświadczeniem i pisze wskazówki po polsku. |
| **Tryb podstawowy** | bez klucza API albo gdy AI jest chwilowo niedostępne | Algorytm słów kluczowych: rozpoznaje ok. 120 umiejętności, wymagany staż z oferty i staż z dat w CV, języki z poziomami (A1–C2), wykształcenie i wspólne słownictwo. |

Pliki CV są przetwarzane tylko w pamięci i nie są zapisywane na dysku.

## Uruchomienie

Wymagany Node.js 20 lub nowszy.

```bash
npm install
npm start
```

Otwórz http://localhost:3000.

Żeby włączyć analizę AI, ustaw klucz API Anthropic (do zdobycia na https://console.anthropic.com):

```bash
ANTHROPIC_API_KEY=sk-ant-... npm start
```

### Zmienne środowiskowe

| Zmienna | Opis | Domyślnie |
|---|---|---|
| `ANTHROPIC_API_KEY` | Klucz API Anthropic; bez niego działa tryb podstawowy | – |
| `ANTHROPIC_MODEL` | Model Claude | `claude-opus-5-5` |
| `PORT` | Port serwera | `3000` |
| `RATE_LIMIT_PER_HOUR` | Ile analiz na godzinę może zrobić jeden adres IP | `30` |

## Struktura projektu

```
server.js              serwer Express i API (/api/status, /api/analyze)
src/extract.js         odczyt tekstu z PDF, DOCX i TXT
src/analyze-ai.js      analiza przez Claude (structured outputs)
src/analyze-local.js   algorytm słów kluczowych (tryb podstawowy)
src/skills.js          słownik umiejętności i synonimów
src/schema.js          wspólny format wyniku
public/                strona (HTML, CSS, JS)
test/                  testy (npm test)
```

## API

`POST /api/analyze` (multipart/form-data):

- `job` – opis oferty (wymagane),
- `cv` – plik CV **albo** `cvText` – treść CV jako tekst,
- `mode` – opcjonalnie `keywords`, żeby wymusić tryb podstawowy.

Odpowiedź (JSON): `score`, `verdict`, `role`, `summary`, `categoryScores`, `matchedRequirements`, `missingRequirements`, `strengths`, `improvements`, `keywordsToAdd`, `method` (`ai` albo `keywords`) i opcjonalnie `warning`.

## Testy

```bash
npm test
```
