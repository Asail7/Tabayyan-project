// Measures how fast your Gemini key/model answers, to find where the delay comes from.
// Run from the project folder:  node --env-file=.env.local scripts/test-gemini.mjs
const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash";
const level = (process.env.GEMINI_THINKING_LEVEL?.trim() || "LOW").toUpperCase();
if (!key) {
  console.error("GEMINI_API_KEY is missing in .env.local");
  process.exit(1);
}

const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

async function run(label, generationConfig, text) {
  const t0 = Date.now();
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text }] }],
        generationConfig,
      }),
      signal: AbortSignal.timeout(90_000),
    });
    const data = await res.json();
    const ms = Date.now() - t0;
    const u = data.usageMetadata ?? {};
    console.log(
      `${label}: ${res.status} in ${ms} ms | output tokens: ${u.candidatesTokenCount ?? "?"} | thinking tokens: ${u.thoughtsTokenCount ?? 0}`
    );
    if (!res.ok) console.log("   error:", (data.error?.message ?? "").slice(0, 200));
  } catch (e) {
    console.log(`${label}: FAILED after ${Date.now() - t0} ms (${e.name})`);
  }
}

console.log(`Model: ${model} | thinking level: ${level}\n`);
const thinking = { thinkingConfig: { thinkingLevel: level } };

await run("1) tiny prompt, no schema", { ...thinking }, "Reply with the single word: ok");

await run(
  "2) tiny prompt + small JSON schema",
  {
    ...thinking,
    responseMimeType: "application/json",
    responseJsonSchema: {
      type: "object",
      properties: { answer: { type: "string" }, risk: { type: "string", enum: ["low", "high"] } },
      required: ["answer", "risk"],
    },
  },
  "Is a text saying 'your bank account will be suspended in 24 hours, click the link' risky? Answer in Arabic."
);

await run(
  "3) long Arabic answer (about 400 words), no schema",
  { ...thinking },
  "اكتب شرحًا مفصلًا بالعربية عن خطوات حماية الحساب البنكي بعد الضغط على رابط احتيالي، في حدود 400 كلمة."
);
