import React, { useState, useRef, useEffect } from "react";
import { ChefHat, Sparkles, ArrowRight, RotateCcw, CheckCircle2, CircleDashed } from "lucide-react";

// ---------------------------------------------------------------------------
// MOCK "LLM" LAYER
// In the real version, buildProfile() and rankRecipes() would call the
// Anthropic API (see the commented fetch() near the bottom of this file).
// For now they're hand-written rules so the whole flow can be demoed and
// iterated on before wiring up a real key.
// ---------------------------------------------------------------------------

const QUESTIONS = [
  {
    id: "spice",
    prompt: "Spicy, mild, or somewhere in between?",
    options: ["Bring the heat", "Keep it mild", "Medium's fine"],
  },
  {
    id: "time",
    prompt: "How much time do you actually have tonight?",
    options: ["15 min, I'm starving", "30-45 min is fine", "I don't mind a project"],
  },
  {
    id: "diet",
    prompt: "Any dietary lines I shouldn't cross?",
    options: ["No restrictions", "Vegetarian", "Vegan", "Gluten-free"],
  },
];

const RECIPES = [
  {
    name: "Garlic Chili Pasta",
    time: 20,
    spice: "spicy",
    diet: ["none", "vegetarian"],
    need: ["pasta", "garlic", "chili flakes", "olive oil", "parmesan"],
    steps: [
      "Boil pasta until just short of al dente, save a cup of the water.",
      "Slow-fry sliced garlic and chili flakes in olive oil until golden.",
      "Toss pasta into the pan with a splash of pasta water until glossy.",
      "Finish with parmesan and cracked pepper.",
    ],
    blurb: "Loud, garlicky, ready before you've finished pouring a drink.",
  },
  {
    name: "Sheet-Pan Chicken Thighs",
    time: 40,
    spice: "mild",
    diet: ["none", "gluten-free"],
    need: ["chicken thighs", "potatoes", "garlic", "lemon", "olive oil"],
    steps: [
      "Toss chicken thighs and quartered potatoes with oil, garlic, salt.",
      "Roast at 425°F for 35-40 min, skin side up.",
      "Squeeze lemon over everything right out of the oven.",
    ],
    blurb: "One pan, minimal babysitting, crisp skin every time.",
  },
  {
    name: "Tomato Chickpea Stew",
    time: 30,
    spice: "medium",
    diet: ["none", "vegetarian", "vegan", "gluten-free"],
    need: ["tomatoes", "chickpeas", "garlic", "onion", "cumin"],
    steps: [
      "Sauté onion and garlic until soft, add cumin and toast briefly.",
      "Add tomatoes and chickpeas, simmer 20 minutes.",
      "Mash a few chickpeas in for body, season to taste.",
    ],
    blurb: "The pot you forget about until it's already dinner.",
  },
  {
    name: "Spicy Peanut Noodles",
    time: 15,
    spice: "spicy",
    diet: ["none", "vegetarian", "vegan"],
    need: ["noodles", "peanut butter", "soy sauce", "garlic", "chili flakes"],
    steps: [
      "Whisk peanut butter, soy sauce, chili flakes, and a splash of hot water.",
      "Toss with cooked noodles and crushed garlic.",
      "Top with whatever crunchy thing is left in your fridge.",
    ],
    blurb: "Pantry-door dinner. Barely a recipe, mostly a ratio.",
  },
  {
    name: "Lemon Herb Chicken Soup",
    time: 45,
    spice: "mild",
    diet: ["none", "gluten-free"],
    need: ["chicken thighs", "onion", "carrot", "lemon", "rice"],
    steps: [
      "Simmer chicken thighs with onion and carrot until tender, shred.",
      "Add rice, cook until soft.",
      "Stir in lemon juice and herbs off the heat.",
    ],
    blurb: "Slower, but it's the kind of slow that fixes a bad day.",
  },
  {
    name: "Charred Veggie Tacos",
    time: 25,
    spice: "medium",
    diet: ["none", "vegetarian", "vegan", "gluten-free"],
    need: ["tortillas", "onion", "bell pepper", "lime", "chili flakes"],
    steps: [
      "Char onion and pepper hard in a dry, hot pan.",
      "Warm tortillas directly over a flame or in a dry skillet.",
      "Build tacos, finish with lime and chili flakes.",
    ],
    blurb: "Needs almost nothing but rewards a hot enough pan.",
  },
];

const SPICE_MAP = {
  "Bring the heat": "spicy",
  "Keep it mild": "mild",
  "Medium's fine": "medium",
};
const TIME_MAP = {
  "15 min, I'm starving": 20,
  "30-45 min is fine": 45,
  "I don't mind a project": 999,
};
const DIET_MAP = {
  "No restrictions": "none",
  Vegetarian: "vegetarian",
  Vegan: "vegan",
  "Gluten-free": "gluten-free",
};

function rankRecipes(ingredients, profile) {
  const have = ingredients.map((i) => i.toLowerCase().trim()).filter(Boolean);

  return RECIPES.map((r) => {
    const matched = r.need.filter((n) => have.some((h) => n.includes(h) || h.includes(n)));
    const missing = r.need.filter((n) => !matched.includes(n));
    let score = matched.length * 2;
    if (profile.spice && r.spice === profile.spice) score += 3;
    if (profile.time && r.time <= profile.time) score += 2;
    const dietOk = !profile.diet || profile.diet === "none" || r.diet.includes(profile.diet);
    if (!dietOk) score -= 100;
    return { ...r, matched, missing, score, dietOk };
  })
    .filter((r) => r.dietOk)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

const palette = {
  ink: "#1B2420",
  paper: "#F3EEDD",
  paperDim: "#E8E1CB",
  turmeric: "#D9A441",
  herb: "#6E8F5C",
  rust: "#B5502F",
};

function ReceiptScreen({ onSubmit }) {
  const [text, setText] = useState("tomatoes, garlic, pasta, chicken thighs, chili flakes");
  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-md mx-auto">
      <div
        className="w-full p-6 pb-10 relative"
        style={{
          background: palette.paper,
          color: palette.ink,
          boxShadow: "0 12px 30px rgba(0,0,0,0.25)",
          fontFamily: "'Courier New', monospace",
        }}
      >
        <div className="text-center mb-4">
          <div className="text-xs tracking-[0.3em] opacity-60">PANTRY RECEIPT</div>
          <div className="text-lg font-bold tracking-wide mt-1">WHAT'S ON HAND</div>
          <div className="text-[10px] opacity-50 mt-1">no. 0417 — today's inventory</div>
        </div>
        <div className="border-t border-dashed my-3" style={{ borderColor: palette.ink }} />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          className="w-full bg-transparent outline-none text-sm resize-none"
          placeholder="comma-separated ingredients..."
          style={{ fontFamily: "'Courier New', monospace" }}
        />
        <div className="border-t border-dashed my-3" style={{ borderColor: palette.ink }} />
        <div className="text-[10px] opacity-50 text-center">thank you for shopping at your fridge</div>
        {/* torn edge */}
        <svg
          className="absolute left-0 right-0 -bottom-3 w-full"
          height="14"
          viewBox="0 0 400 14"
          preserveAspectRatio="none"
        >
          <polygon
            points="0,0 400,0 400,14 380,2 360,14 340,2 320,14 300,2 280,14 260,2 240,14 220,2 200,14 180,2 160,14 140,2 120,14 100,2 80,14 60,2 40,14 20,2 0,14"
            fill={palette.paper}
          />
        </svg>
      </div>
      <button
        onClick={() => onSubmit(text.split(","))}
        className="flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-sm transition-transform hover:scale-105"
        style={{ background: palette.turmeric, color: palette.ink }}
      >
        Ring up ingredients <ArrowRight size={16} />
      </button>
    </div>
  );
}

function ChatScreen({ onDone }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [step]);

  function pick(opt) {
    const next = [...answers, { q: QUESTIONS[step].id, a: opt }];
    setAnswers(next);
    if (step + 1 < QUESTIONS.length) {
      setStep(step + 1);
    } else {
      const profile = {
        spice: SPICE_MAP[next.find((x) => x.q === "spice")?.a],
        time: TIME_MAP[next.find((x) => x.q === "time")?.a],
        diet: DIET_MAP[next.find((x) => x.q === "diet")?.a],
      };
      onDone(profile);
    }
  }

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-4">
      <div className="flex items-center gap-2 text-sm opacity-70" style={{ color: palette.paper }}>
        <ChefHat size={16} /> sous-chef is building your taste profile
      </div>
      <div className="flex flex-col gap-3">
        {answers.map((ans, i) => (
          <React.Fragment key={i}>
            <div
              className="self-start max-w-[85%] px-4 py-2 rounded-2xl rounded-bl-sm text-sm"
              style={{ background: palette.paperDim, color: palette.ink }}
            >
              {QUESTIONS[i].prompt}
            </div>
            <div
              className="self-end max-w-[85%] px-4 py-2 rounded-2xl rounded-br-sm text-sm font-medium"
              style={{ background: palette.herb, color: palette.paper }}
            >
              {ans.a}
            </div>
          </React.Fragment>
        ))}
        {step < QUESTIONS.length && (
          <div
            className="self-start max-w-[85%] px-4 py-2 rounded-2xl rounded-bl-sm text-sm"
            style={{ background: palette.paperDim, color: palette.ink }}
          >
            {QUESTIONS[step].prompt}
          </div>
        )}
      </div>
      {step < QUESTIONS.length && (
        <div className="flex flex-wrap gap-2 mt-1">
          {QUESTIONS[step].options.map((opt) => (
            <button
              key={opt}
              onClick={() => pick(opt)}
              className="px-4 py-2 rounded-full text-sm font-medium border transition-transform hover:scale-105"
              style={{ borderColor: palette.turmeric, color: palette.paper }}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}

function RecipeCard({ recipe }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div
      onClick={() => setFlipped(!flipped)}
      className="cursor-pointer select-none rounded-md p-5 relative"
      style={{
        background: palette.paper,
        color: palette.ink,
        boxShadow: "0 10px 24px rgba(0,0,0,0.3)",
        minHeight: 260,
        transform: `rotate(${flipped ? 0 : -1.2}deg)`,
        transition: "transform 0.3s ease",
      }}
    >
      <div
        className="absolute -top-2 left-6 w-4 h-4 rounded-full"
        style={{ background: palette.rust, boxShadow: "inset 0 2px 4px rgba(0,0,0,0.4)" }}
      />
      {!flipped ? (
        <div className="flex flex-col h-full">
          <div className="text-[10px] tracking-[0.25em] opacity-50 mb-1">RECOMMENDED</div>
          <div className="text-xl font-serif font-bold leading-snug">{recipe.name}</div>
          <div className="text-sm italic opacity-70 mt-2">{recipe.blurb}</div>
          <div className="mt-auto pt-4 flex items-center justify-between text-xs opacity-70">
            <span>{recipe.time} min</span>
            <span className="flex items-center gap-1">
              <Sparkles size={12} /> tap to flip
            </span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col h-full text-sm">
          <div className="font-serif font-bold text-lg mb-2">{recipe.name}</div>
          <div className="mb-2">
            {recipe.need.map((n) => (
              <div key={n} className="flex items-center gap-2 mb-1">
                {recipe.matched.includes(n) ? (
                  <CheckCircle2 size={14} color={palette.herb} />
                ) : (
                  <CircleDashed size={14} color={palette.rust} />
                )}
                <span className={recipe.matched.includes(n) ? "" : "opacity-60"}>{n}</span>
              </div>
            ))}
          </div>
          <ol className="list-decimal list-inside space-y-1 opacity-90">
            {recipe.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export default function PantryChef() {
  const [stage, setStage] = useState("ingredients");
  const [ingredients, setIngredients] = useState([]);
  const [profile, setProfile] = useState(null);

  const results = profile ? rankRecipes(ingredients, profile) : [];

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center p-6 gap-8"
      style={{ background: `linear-gradient(180deg, ${palette.ink}, #0F1512)` }}
    >
      <div className="text-center">
        <div
          className="inline-flex items-center gap-2 text-xs tracking-[0.3em] px-3 py-1 rounded-full mb-3"
          style={{ background: "rgba(217,164,65,0.15)", color: palette.turmeric }}
        >
          <ChefHat size={12} /> PANTRY CHEF
        </div>
        <h1 className="font-serif text-2xl font-bold" style={{ color: palette.paper }}>
          Cook what you already have.
        </h1>
      </div>

      {stage === "ingredients" && (
        <ReceiptScreen
          onSubmit={(list) => {
            setIngredients(list);
            setStage("chat");
          }}
        />
      )}

      {stage === "chat" && (
        <ChatScreen
          onDone={(p) => {
            setProfile(p);
            setStage("results");
          }}
        />
      )}

      {stage === "results" && (
        <div className="w-full max-w-4xl flex flex-col gap-6 items-center">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full">
            {results.map((r) => (
              <RecipeCard key={r.name} recipe={r} />
            ))}
          </div>
          <button
            onClick={() => {
              setStage("ingredients");
              setProfile(null);
            }}
            className="flex items-center gap-2 text-sm opacity-70 hover:opacity-100"
            style={{ color: palette.paper }}
          >
            <RotateCcw size={14} /> start over
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// wiring in a real LLM later (not used yet, ingredients/profile are matched
// with plain rules above so the app fully works with zero API key).
// I don't have the money for an API key yet.
//
// async function askLLM(prompt) {
//   const response = await fetch("https://api.anthropic.com/v1/messages", {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({
//       model: "claude-sonnet-4-6",
//       max_tokens: 1000,
//       messages: [{ role: "user", content: prompt }],
//     }),
//   });
//   const data = await response.json();
//   return data.content.find((b) => b.type === "text")?.text ?? "";
// }
// ---------------------------------------------------------------------------
