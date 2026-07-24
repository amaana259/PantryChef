import React, { useState, useRef, useEffect } from "react";
import { ChefHat, Sparkles, ArrowRight, RotateCcw, CheckCircle2, CircleDashed, Loader2 } from "lucide-react";

const palette = {
  ink: "#1B2420",
  paper: "#F3EEDD",
  paperDim: "#E8E1CB",
  turmeric: "#D9A441",
  herb: "#6E8F5C",
  rust: "#B5502F",
};

const QUESTIONS = [
  { id: "spice", prompt: "Spicy, mild, or somewhere in between?", options: ["Bring the heat", "Keep it mild", "Medium's fine"] },
  { id: "time", prompt: "How much time do you actually have tonight?", options: ["15 min, I'm starving", "30-45 min is fine", "I don't mind a project"] },
  { id: "diet", prompt: "Any dietary lines I shouldn't cross?", options: ["No restrictions", "Vegetarian", "Vegan", "Gluten-free"] },
];

const SPICE_MAP = { "Bring the heat": "spicy", "Keep it mild": "mild", "Medium's fine": "medium" };
const TIME_MAP = { "15 min, I'm starving": 20, "30-45 min is fine": 45, "I don't mind a project": 999 };
const DIET_MAP = { "No restrictions": "none", Vegetarian: "vegetarian", Vegan: "vegan", "Gluten-free": "gluten-free" };

// ---------------------------------------------------------------------------
// Backend calls
// ---------------------------------------------------------------------------
async function fetchSavedProfile() {
  const res = await fetch("/api/profile");
  if (!res.ok) return null;
  return res.json();
}

async function saveProfile(ingredients, profile) {
  await fetch("/api/profile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients, profile }),
  }).catch(() => {}); // best-effort, don't block the UI on this
}

async function getRecommendations(ingredients, profile) {
  const res = await fetch("/api/recommend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients, profile }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Something went wrong asking Claude for recipes.");
  return data.recipes ?? [];
}

// ---------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------
function ReceiptScreen({ initialText, onSubmit }) {
  const [text, setText] = useState(initialText || "");

  useEffect(() => {
    if (initialText) setText(initialText);
  }, [initialText]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, width: "100%", maxWidth: 420, margin: "0 auto" }}>
      <div style={{ width: "100%", padding: "24px 24px 40px", position: "relative", background: palette.paper, color: palette.ink, boxShadow: "0 12px 30px rgba(0,0,0,0.25)", fontFamily: "'Courier New', monospace" }}>
        <div style={{ textAlign: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.3em", opacity: 0.6 }}>PANTRY RECEIPT</div>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "0.05em", marginTop: 4 }}>WHAT'S ON HAND</div>
          <div style={{ fontSize: 10, opacity: 0.5, marginTop: 4 }}>no. 0417 — today's inventory</div>
        </div>
        <div style={{ borderTop: `1px dashed ${palette.ink}`, margin: "12px 0" }} />
        <textarea
          className="receipt-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder="comma-separated ingredients..."
          style={{ width: "100%", background: "transparent", outline: "none", border: "none", fontSize: 14, resize: "none" }}
        />
        <div style={{ borderTop: `1px dashed ${palette.ink}`, margin: "12px 0" }} />
        <div style={{ fontSize: 10, opacity: 0.5, textAlign: "center" }}>thank you for shopping at your fridge</div>
        <svg style={{ position: "absolute", left: 0, right: 0, bottom: -12, width: "100%" }} height="14" viewBox="0 0 400 14" preserveAspectRatio="none">
          <polygon points="0,0 400,0 400,14 380,2 360,14 340,2 320,14 300,2 280,14 260,2 240,14 220,2 200,14 180,2 160,14 140,2 120,14 100,2 80,14 60,2 40,14 20,2 0,14" fill={palette.paper} />
        </svg>
      </div>
      <button
        onClick={() => onSubmit(text.split(",").map((s) => s.trim()).filter(Boolean))}
        style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 24px", borderRadius: 999, fontWeight: 600, fontSize: 14, background: palette.turmeric, color: palette.ink }}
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
      onDone({
        spice: SPICE_MAP[next.find((x) => x.q === "spice")?.a],
        time: TIME_MAP[next.find((x) => x.q === "time")?.a],
        diet: DIET_MAP[next.find((x) => x.q === "diet")?.a],
      });
    }
  }

  return (
    <div style={{ width: "100%", maxWidth: 420, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, opacity: 0.7, color: palette.paper }}>
        <ChefHat size={16} /> sous-chef is building your taste profile
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {answers.map((ans, i) => (
          <React.Fragment key={i}>
            <div style={{ alignSelf: "flex-start", maxWidth: "85%", padding: "8px 16px", borderRadius: 16, borderBottomLeftRadius: 4, fontSize: 14, background: palette.paperDim, color: palette.ink }}>
              {QUESTIONS[i].prompt}
            </div>
            <div style={{ alignSelf: "flex-end", maxWidth: "85%", padding: "8px 16px", borderRadius: 16, borderBottomRightRadius: 4, fontSize: 14, fontWeight: 500, background: palette.herb, color: palette.paper }}>
              {ans.a}
            </div>
          </React.Fragment>
        ))}
        {step < QUESTIONS.length && (
          <div style={{ alignSelf: "flex-start", maxWidth: "85%", padding: "8px 16px", borderRadius: 16, borderBottomLeftRadius: 4, fontSize: 14, background: palette.paperDim, color: palette.ink }}>
            {QUESTIONS[step].prompt}
          </div>
        )}
      </div>
      {step < QUESTIONS.length && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
          {QUESTIONS[step].options.map((opt) => (
            <button
              key={opt}
              onClick={() => pick(opt)}
              style={{ padding: "8px 16px", borderRadius: 999, fontSize: 14, fontWeight: 500, background: "transparent", border: `1px solid ${palette.turmeric}`, color: palette.paper }}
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

function LoadingScreen() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, color: palette.paper }}>
      <Loader2 size={28} style={{ animation: "spin 1s linear infinite" }} />
      <div style={{ fontSize: 14, opacity: 0.8 }}>asking the sous-chef to think it over...</div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function ErrorScreen({ message, onRetry }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, color: palette.paper, textAlign: "center", maxWidth: 380 }}>
      <div style={{ fontSize: 14 }}>{message}</div>
      <button onClick={onRetry} style={{ padding: "10px 20px", borderRadius: 999, background: palette.rust, color: palette.paper, fontSize: 14, fontWeight: 600 }}>
        Try again
      </button>
    </div>
  );
}

function RecipeCard({ recipe }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div
      onClick={() => setFlipped(!flipped)}
      style={{ cursor: "pointer", userSelect: "none", borderRadius: 6, padding: 20, position: "relative", background: palette.paper, color: palette.ink, boxShadow: "0 10px 24px rgba(0,0,0,0.3)", minHeight: 280, transform: `rotate(${flipped ? 0 : -1.2}deg)`, transition: "transform 0.3s ease" }}
    >
      <div style={{ position: "absolute", top: -8, left: 24, width: 16, height: 16, borderRadius: "50%", background: palette.rust, boxShadow: "inset 0 2px 4px rgba(0,0,0,0.4)" }} />
      {!flipped ? (
        <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
          <div style={{ fontSize: 10, letterSpacing: "0.25em", opacity: 0.5, marginBottom: 4 }}>RECOMMENDED</div>
          <div style={{ fontSize: 20, fontFamily: "Georgia, serif", fontWeight: 700, lineHeight: 1.3 }}>{recipe.name}</div>
          <div style={{ fontSize: 13, fontStyle: "italic", opacity: 0.7, marginTop: 8 }}>{recipe.why_this_fits}</div>
          <div style={{ marginTop: "auto", paddingTop: 16, display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 12, opacity: 0.7 }}>
            <span>{recipe.time_minutes} min</span>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Sparkles size={12} /> tap to flip</span>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", height: "100%", fontSize: 14 }}>
          <div style={{ fontFamily: "Georgia, serif", fontWeight: 700, fontSize: 17, marginBottom: 8 }}>{recipe.name}</div>
          <div style={{ marginBottom: 8 }}>
            {(recipe.have || []).map((n) => (
              <div key={n} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <CheckCircle2 size={14} color={palette.herb} /> <span>{n}</span>
              </div>
            ))}
            {(recipe.need || []).map((n) => (
              <div key={n} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, opacity: 0.6 }}>
                <CircleDashed size={14} color={palette.rust} /> <span>{n}</span>
              </div>
            ))}
          </div>
          <ol style={{ paddingLeft: 18, margin: 0, opacity: 0.9, display: "flex", flexDirection: "column", gap: 4 }}>
            {(recipe.steps || []).map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------
export default function App() {
  const [stage, setStage] = useState("ingredients"); // ingredients | chat | loading | results | error
  const [ingredients, setIngredients] = useState([]);
  const [initialText, setInitialText] = useState("");
  const [recipes, setRecipes] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");

  // Prefill from whatever was saved last time.
  useEffect(() => {
    fetchSavedProfile().then((saved) => {
      if (saved?.ingredients?.length) setInitialText(saved.ingredients.join(", "));
    });
  }, []);

  async function handleProfileDone(profile) {
    setStage("loading");
    saveProfile(ingredients, profile); // fire-and-forget history save
    try {
      const recs = await getRecommendations(ingredients, profile);
      setRecipes(recs);
      setStage("results");
    } catch (err) {
      setErrorMsg(err.message);
      setStage("error");
    }
  }

  return (
    <div style={{ minHeight: "100vh", width: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, gap: 32, background: `linear-gradient(180deg, ${palette.ink}, #0F1512)` }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 11, letterSpacing: "0.3em", padding: "4px 12px", borderRadius: 999, marginBottom: 12, background: "rgba(217,164,65,0.15)", color: palette.turmeric }}>
          <ChefHat size={12} /> PANTRY CHEF
        </div>
        <h1 style={{ fontFamily: "Georgia, serif", fontSize: 24, fontWeight: 700, color: palette.paper, margin: 0 }}>
          Cook what you already have.
        </h1>
      </div>

      {stage === "ingredients" && (
        <ReceiptScreen
          initialText={initialText}
          onSubmit={(list) => {
            setIngredients(list);
            setStage("chat");
          }}
        />
      )}

      {stage === "chat" && <ChatScreen onDone={handleProfileDone} />}

      {stage === "loading" && <LoadingScreen />}

      {stage === "error" && <ErrorScreen message={errorMsg} onRetry={() => setStage("ingredients")} />}

      {stage === "results" && (
        <div style={{ width: "100%", maxWidth: 960, display: "flex", flexDirection: "column", gap: 24, alignItems: "center" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 24, width: "100%" }}>
            {recipes.map((r) => (
              <RecipeCard key={r.name} recipe={r} />
            ))}
          </div>
          <button
            onClick={() => setStage("ingredients")}
            style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, opacity: 0.7, background: "transparent", color: palette.paper }}
          >
            <RotateCcw size={14} /> start over
          </button>
        </div>
      )}
    </div>
  );
}
