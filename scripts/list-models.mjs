// Lists the Gemini models your API key can use for generateContent.
// Run from the project folder:  node --env-file=.env.local scripts/list-models.mjs
const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error("GEMINI_API_KEY is missing in .env.local");
  process.exit(1);
}

const res = await fetch(
  "https://generativelanguage.googleapis.com/v1beta/models?pageSize=200",
  { headers: { "x-goog-api-key": key } }
);
const data = await res.json();
if (!res.ok) {
  console.error("Request failed:", res.status, data?.error?.message ?? data);
  process.exit(1);
}

const usable = (data.models ?? []).filter((m) =>
  (m.supportedGenerationMethods ?? []).includes("generateContent")
);
console.log("Models that support generateContent:\n");
for (const m of usable) console.log(m.name.replace("models/", ""));
console.log('\nPut one of them in .env.local, for example:  GEMINI_MODEL=<name>');
