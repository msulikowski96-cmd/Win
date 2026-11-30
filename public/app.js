const $ = (sel) => document.querySelector(sel);

const form = $("#form");
const jobEl = $("#job");
const cvInput = $("#cv");
const cvTextEl = $("#cvText");
const drop = $("#drop");
const submitBtn = $("#submit");
const errorEl = $("#form-error");

let activeTab = "file";
let chosenFile = null;
let aiMode = false;

// ---------- Status serwera ----------
fetch("api/status")
  .then((r) => r.json())
  .then((s) => {
    aiMode = s.ai;
    const badge = $("#mode-badge");
    badge.textContent = s.ai ? "Analiza AI" : "Tryb podstawowy";
    badge.title = s.ai
      ? "CV ocenia sztuczna inteligencja (Claude)"
      : "Brak klucza AI na serwerze – ocena algorytmem słów kluczowych";
    badge.hidden = false;
  })
  .catch(() => {});

// ---------- Formularz ----------
jobEl.addEventListener("input", () => {
  $("#job-count").textContent = jobEl.value.length.toLocaleString("pl-PL");
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    activeTab = tab.dataset.tab;
    document.querySelectorAll(".tab").forEach((t) => {
      t.classList.toggle("active", t === tab);
      t.setAttribute("aria-selected", String(t === tab));
    });
    $("#tab-file").hidden = activeTab !== "file";
    $("#tab-text").hidden = activeTab !== "text";
  });
});

function setFile(file) {
  chosenFile = file;
  $("#file-name").textContent = file ? `${file.name} (${formatSize(file.size)})` : "";
  $("#file-chosen").hidden = !file;
  drop.hidden = Boolean(file);
}

function formatSize(bytes) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

cvInput.addEventListener("change", () => setFile(cvInput.files[0] || null));
$("#file-clear").addEventListener("click", () => {
  cvInput.value = "";
  setFile(null);
});

["dragenter", "dragover"].forEach((ev) =>
  drop.addEventListener(ev, (e) => {
    e.preventDefault();
    drop.classList.add("over");
  }),
);
["dragleave", "drop"].forEach((ev) =>
  drop.addEventListener(ev, (e) => {
    e.preventDefault();
    drop.classList.remove("over");
  }),
);
drop.addEventListener("drop", (e) => {
  const file = e.dataTransfer.files[0];
  if (file) setFile(file);
});

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = !msg;
}

const LOADING_STEPS_AI = [
  "Czytam ofertę pracy…",
  "Wyodrębniam wymagania…",
  "Analizuję Twoje CV…",
  "Porównuję doświadczenie i umiejętności…",
  "Przygotowuję wskazówki…",
  "Jeszcze chwila…",
];
let loadingTimer;

function setLoading(on) {
  submitBtn.disabled = on;
  submitBtn.classList.toggle("busy", on);
  $("#loading").hidden = !on;
  clearInterval(loadingTimer);
  if (on) {
    let i = 0;
    $("#loading-text").textContent = LOADING_STEPS_AI[0];
    loadingTimer = setInterval(() => {
      i = Math.min(i + 1, LOADING_STEPS_AI.length - 1);
      $("#loading-text").textContent = LOADING_STEPS_AI[i];
    }, aiMode ? 6000 : 700);
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  showError("");

  const job = jobEl.value.trim();
  if (job.length < 50) return showError("Wklej pełny opis oferty pracy (co najmniej kilka zdań).");

  const data = new FormData();
  data.append("job", job);
  if (activeTab === "file") {
    if (!chosenFile) return showError("Wybierz plik z CV albo przełącz na „Wklej tekst”.");
    data.append("cv", chosenFile);
  } else {
    const cvText = cvTextEl.value.trim();
    if (cvText.length < 50) return showError("Wklej treść swojego CV.");
    data.append("cvText", cvText);
  }

  setLoading(true);
  $("#result").hidden = true;
  try {
    const res = await fetch("api/analyze", { method: "POST", body: data });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || "Nie udało się przeanalizować CV.");
    renderResult(body);
  } catch (err) {
    showError(err.message === "Failed to fetch" ? "Brak połączenia z serwerem." : err.message);
  } finally {
    setLoading(false);
  }
});

$("#again").addEventListener("click", () => {
  $("#result").hidden = true;
  form.hidden = false;
  form.scrollIntoView({ behavior: "smooth" });
});

// ---------- Wynik ----------
function colorFor(score) {
  if (score >= 65) return "var(--ok)";
  if (score >= 45) return "var(--warn)";
  return "var(--bad)";
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function fillList(listEl, items, render, emptyText) {
  listEl.replaceChildren();
  if (!items.length) {
    listEl.append(el("li", "empty", emptyText));
    return;
  }
  for (const item of items) listEl.append(render(item));
}

const CATEGORY_LABELS = {
  skills: "Umiejętności",
  experience: "Doświadczenie",
  education: "Wykształcenie",
  languages: "Języki obce",
};

function renderResult(r) {
  const color = colorFor(r.score);

  $("#warning").textContent = r.warning || "";
  $("#warning").hidden = !r.warning;

  const gauge = $("#gauge");
  gauge.style.setProperty("--color", color);
  $(".score-text").style.setProperty("--color", color);
  $("#role").textContent = r.role || "";
  $("#verdict").textContent = r.verdict;
  $("#summary").textContent = r.summary;
  $("#method").textContent =
    r.method === "ai"
      ? "Ocena: analiza AI (Claude)"
      : "Ocena: algorytm słów kluczowych (tryb podstawowy)";

  // Kategorie
  const cats = $("#categories");
  cats.replaceChildren();
  for (const [key, label] of Object.entries(CATEGORY_LABELS)) {
    const v = r.categoryScores[key];
    const row = el("div", "cat-row");
    const bar = el("div", "bar");
    const fill = el("span");
    fill.style.background = colorFor(v);
    bar.append(fill);
    row.append(el("span", "", label), bar, el("span", "cat-val", `${v}%`));
    cats.append(row);
    requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.width = `${v}%`)));
  }

  fillList(
    $("#matched"),
    r.matchedRequirements,
    (m) => {
      const li = el("li");
      li.append(el("div", "req-title", m.requirement), el("div", "req-desc", m.evidence));
      return li;
    },
    "Nie znaleziono wymagań z oferty potwierdzonych w CV.",
  );

  fillList(
    $("#missing"),
    r.missingRequirements,
    (m) => {
      const li = el("li");
      const title = el("div", "req-title", m.requirement);
      const tagClass = m.importance === "mile widziane" ? "mile" : m.importance;
      title.append(el("span", `tag ${tagClass}`, m.importance));
      li.append(title, el("div", "req-desc", m.tip));
      return li;
    },
    "Świetnie – nie widać istotnych braków!",
  );

  fillList($("#strengths"), r.strengths, (s) => el("li", "", s), "—");
  fillList($("#improvements"), r.improvements, (s) => el("li", "", s), "—");

  const chips = $("#keywords");
  chips.replaceChildren(...r.keywordsToAdd.map((k) => el("span", "chip", k)));
  $("#keywords-card").hidden = r.keywordsToAdd.length === 0;

  form.hidden = true;
  $("#result").hidden = false;
  $("#result").scrollIntoView({ behavior: "smooth" });

  // Animacja wyniku
  const fg = gauge.querySelector(".gauge-fg");
  fg.style.strokeDasharray = "0 100";
  requestAnimationFrame(() => requestAnimationFrame(() => (fg.style.strokeDasharray = `${r.score} 100`)));
  const scoreEl = $("#score");
  const start = performance.now();
  const step = (t) => {
    const p = Math.min(1, (t - start) / 1000);
    scoreEl.textContent = Math.round(r.score * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
