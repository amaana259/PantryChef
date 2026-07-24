import "dotenv/config";
import express from "express";
import cors from "cors";
import { readStore, saveProfile, appendHistory } from "./store.js";

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5001;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = "claude-sonnet-5";

// ---------------------------------------------------------------------------
// GET /api/profile — return whatever ingredients/profile we last saved,
// so the frontend can prefill instead of asking the user to start from zero.
// ---------------------------------------------------------------------------

app.get("/api/profile", async (_req, res) => {
  const store = await readStore();
  res.json({ ingredients: store.ingredients, profile: store.profile });
});

// ---------------------------------------------------------------------------
// POST /api/profile — persist ingredients + preference profile.
// body: { ingredients: string[], profile: {spice, time, diet} }
// ---------------------------------------------------------------------------
app.post("/api/profile", async (req, res) => {
  const { ingredients, profile } = req.body ?? {};
  const saved = await saveProfile({ ingredients, profile });
  res.json(saved);
});

// ---------------------------------------------------------------------------
// POST /api/recommend — the real recipe brain.
// body: { ingredients: string[], profile: {spice, time, diet} }
// Calls Claude directly: no hardcoded recipe list. Claude reasons over the
// ingredients + preference profile and invents recipes, so recommendations
// stay flexible instead of being limited to a fixed dataset.
// ---------------------------------------------------------------------------

app.post("/api/recommend", async (req, res) => {
  const { ingredients = [], profile = {} } = req.body ?? {};

  if (!ANTHROPIC_API_KEY) {
    return res.status(500).json({
      error: "Missing ANTHROPIC_API_KEY. Copy .env.example to .env and add your key.",
    });
  }
  if (!ingredients.length) {
    return res.status(400).json({ error: "No ingredients provided." });
  }

  const system = `You are a practical home-cooking assistant. Given a list of ingredients someone has on hand and their stated preferences, propose real, cookable dishes.

Rules:
- Prefer dishes that mainly use the ingredients provided; it's fine to assume basic pantry staples (salt, pepper, oil, water) are available even if not listed.
- Respect the stated dietary restriction strictly, never suggest a dish that violates it.
- Respect the time budget (in minutes), don't propose something that takes meaningfully longer.
- Match the spice preference where reasonable.
- Give realistic quantities, temperatures, and timings. Do not invent unsafe or physically implausible cooking steps.
- Return exactly 3 dishes, ranked best-fit first.
- Respond with ONLY valid JSON, no markdown fences, no commentary, matching this shape:
{
  "recipes": [
    {
      "name": string,
      "time_minutes": number,
      "why_this_fits": string (one sentence, reference their actual ingredients/preferences),
      "have": string[] (ingredients from their list that this dish uses),
      "need": string[] (additional ingredients they'd need to buy, empty array if none),
      "steps": string[] (3-6 concise steps)
    }
  ]
}`;

  const userMessage = `Ingredients on hand: ${ingredients.join(", ")}
Preferences: spice=${profile.spice ?? "no preference"}, time_budget_minutes=${
    profile.time ?? "no limit"
  }, dietary_restriction=${profile.diet ?? "none"}`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1500,
        system,
        messages: [{ role: "user", content: userMessage }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(502).json({ error: "Anthropic API error", detail: errText });
    }

    const data = await response.json();
    const textBlock = data.content?.find((b) => b.type === "text")?.text ?? "";
    const cleaned = textBlock.replace(/```json|```/g, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return res.status(502).json({ error: "Model did not return valid JSON", raw: textBlock });
    }

    await appendHistory({ ingredients, profile, recipes: parsed.recipes });
    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: "Request to Claude failed", detail: String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`Pantry Chef backend running on http://localhost:${PORT}`);
});
