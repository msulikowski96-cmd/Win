// Słownik umiejętności rozpoznawanych przez algorytm lokalny.
// Format: "Nazwa wyświetlana|alias|alias*" – gwiazdka na końcu oznacza dopasowanie prefiksu
// (przydatne dla polskiej odmiany, np. "komunikatywn*" pasuje do "komunikatywność").

const RAW_SKILLS = [
  // Języki programowania
  "JavaScript|javascript|js|ecmascript|es6",
  "TypeScript|typescript|ts",
  "Python|python",
  "Java|java",
  "Kotlin|kotlin",
  "C#|c#|csharp",
  "C++|c++|cpp",
  "Golang|golang",
  "Rust|rust",
  "PHP|php",
  "Ruby|ruby",
  "Swift|swift",
  "Scala|scala",
  "Dart|dart",
  "SQL|sql|t-sql|pl/sql|tsql",
  "Bash|bash|shell scripting|powershell",
  "HTML|html|html5",
  "CSS|css|css3|sass|scss",
  // Frameworki i biblioteki
  "React|react|react.js|reactjs",
  "React Native|react native",
  "Angular|angular",
  "Vue|vue|vue.js|vuejs|nuxt",
  "Svelte|svelte",
  "Next.js|next.js|nextjs",
  "Node.js|node.js|nodejs",
  "Express|express.js|expressjs",
  "NestJS|nestjs|nest.js",
  "Django|django",
  "Flask|flask",
  "FastAPI|fastapi",
  "Spring|spring|spring boot",
  "Hibernate|hibernate",
  ".NET|.net|dotnet|asp.net",
  "Laravel|laravel",
  "Symfony|symfony",
  "Ruby on Rails|rails|ruby on rails",
  "Flutter|flutter",
  "Redux|redux",
  "Tailwind|tailwind|tailwindcss",
  "jQuery|jquery",
  "GraphQL|graphql",
  "REST API|rest api|rest-api|restful",
  "Pandas|pandas",
  "NumPy|numpy",
  "TensorFlow|tensorflow",
  "PyTorch|pytorch",
  "scikit-learn|scikit-learn|sklearn",
  // Bazy danych
  "PostgreSQL|postgresql|postgres",
  "MySQL|mysql|mariadb",
  "MS SQL Server|sql server|mssql|ms sql",
  "Oracle|oracle",
  "MongoDB|mongodb|mongo",
  "Redis|redis",
  "Elasticsearch|elasticsearch",
  // DevOps / chmura
  "Docker|docker",
  "Kubernetes|kubernetes|k8s",
  "AWS|aws|amazon web services",
  "Azure|azure",
  "Google Cloud|gcp|google cloud",
  "Terraform|terraform",
  "Ansible|ansible",
  "CI/CD|ci/cd|continuous integration|jenkins|github actions|gitlab ci",
  "Linux|linux|unix",
  "Git|git|github|gitlab|bitbucket",
  "Kafka|kafka",
  "RabbitMQ|rabbitmq",
  "Mikroserwisy|microservices|mikroserwis*",
  // Testowanie
  "Testy automatyczne|test automation|testy automatyczne|automatyzacja testów",
  "Selenium|selenium",
  "Cypress|cypress",
  "Playwright|playwright",
  "Jest|jest",
  "JUnit|junit",
  "Pytest|pytest",
  "Testy manualne|testy manualne|manual testing",
  "ISTQB|istqb",
  // Dane i analityka
  "Excel|excel|ms excel|arkusz* kalkulacyjn*",
  "Power BI|power bi|powerbi",
  "Tableau|tableau",
  "Google Analytics|google analytics|ga4",
  "Analiza danych|data analysis|analiza danych|analizy danych|analityka danych",
  "Machine Learning|machine learning|uczenie maszynowe|ml",
  "ETL|etl",
  "Big Data|big data|spark|hadoop",
  // Narzędzia biurowe / biznesowe
  "SAP|sap",
  "Salesforce|salesforce",
  "CRM|crm",
  "ERP|erp",
  "MS Office|ms office|microsoft office|pakiet office|office 365|ms word|powerpoint",
  "Jira|jira",
  "Confluence|confluence",
  "Figma|figma",
  "Adobe Photoshop|photoshop",
  "Adobe Illustrator|illustrator",
  "AutoCAD|autocad",
  "WordPress|wordpress",
  "SEO|seo",
  "SEM / Google Ads|google ads|sem|adwords",
  "Social media|social media|media społecznościow*",
  "Księgowość|księgowoś*|rachunkowoś*|accounting|bookkeeping",
  "Optima / Symfonia|optima|symfonia|enova|comarch",
  // Metodyki i zarządzanie
  "Scrum|scrum",
  "Agile|agile|zwinn*",
  "Kanban|kanban",
  "Zarządzanie projektami|project management|zarządzani* projekt*|pmp|prince2",
  "Zarządzanie zespołem|team management|zarządzani* zespoł*|people management|leadership|kierowani* zespoł*",
  "UX/UI|ux|ui|user experience|projektowanie interfejs*",
  // Kompetencje miękkie
  "Komunikatywność|komunikatywn*|communication skills|umiejętnoś* komunikacyjn*",
  "Praca zespołowa|teamwork|team player|prac* zespołow*|prac* w zespole",
  "Samodzielność|samodzieln*|independent*|self-motivated",
  "Analityczne myślenie|analytical thinking|analityczn* myśleni*|umiejętnoś* analityczn*|analytical skills",
  "Rozwiązywanie problemów|problem solving|problem-solving|rozwiązywani* problem*",
  "Organizacja pracy|organizacj* prac*|time management|zarządzani* czas*",
  "Obsługa klienta|customer service|obsług* klient*|customer support",
  "Sprzedaż|sprzedaż*|sales|negocjacj*|negotiation",
  // Inne
  "Prawo jazdy kat. B|prawo jazdy|prawa jazdy|driving licen*",
];

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

const L = "\\p{L}\\p{N}";

function aliasToRegex(alias) {
  const prefix = alias.endsWith("*");
  const parts = alias
    .replace(/\*$/, "")
    .split(/\s+/)
    .map((p) => (p.endsWith("*") ? escapeRegex(p.slice(0, -1)) + `[${L}]*` : escapeRegex(p)));
  const body = parts.join("\\s+");
  const endsWithWordChar = /[\p{L}\p{N}]\*?$/u.test(alias);
  // Kropka przed aliasem wyklucza np. "js" w "Next.js".
  const start = `(?<![${L}.])`;
  // Dla aliasów kończących się znakiem specjalnym (C++, C#) nie wymagamy granicy słowa.
  const end = prefix ? `[${L}]*` : endsWithWordChar ? `(?![${L}+#])` : "";
  return new RegExp(start + body + end, "giu");
}

export const SKILLS = RAW_SKILLS.map((line) => {
  const [name, ...aliases] = line.split("|");
  return { name, regexes: aliases.map(aliasToRegex) };
});

/** Zwraca pierwsze dopasowanie umiejętności w tekście: { index, match } albo null. */
export function findSkill(skill, text) {
  let best = null;
  for (const re of skill.regexes) {
    re.lastIndex = 0;
    const m = re.exec(text);
    if (m && (best === null || m.index < best.index)) {
      best = { index: m.index, match: m[0] };
    }
  }
  return best;
}
