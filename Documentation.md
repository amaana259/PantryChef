### **Pantry Chef**

Tell PantryChef what's in your fridge and what you're in the mood for, and it recommends you what to actually cook, no more scrolling recipes online and discovering you're missing two ingredients halfway through.

### How it works

1. **Ingredients in**: type what you've got (receipt-style input).
2. **A few quick questions**: spice level, time budget, dietary restrictions. This builds a lightweight preference profile.
3. **Claude reasons over both**: your ingredients + your profile go to Claude, which proposes three real, cookable dishes, explains why each one fits, and lists exactly what you have vs. what you'd need to grab.
4. **History is remembered**: your last ingredients and profile are saved so you don't have to retype them every time.

### Architecture

- `frontend/`: React (Vite). Handles ingredient entry, the preference chat, and displaying results. No API key lives here.
- `backend/`: Express. Two jobs:
  - Stores your ingredient/profile history in a small JSON file (`backend/data/store.json`, gitignored), no database needed for a single-user personal project.
  - Holds the Anthropic API key server-side and proxies the actual recipe-generation call to Claude.

Recipes are **not** pulled from a hardcoded database; Claude generates them directly from your ingredients and preferences. That's a deliberate tradeoff: it keeps suggestions flexible instead of being capped to a fixed recipe list, at the cost of Claude occasionally proposing something slightly off (worth double-checking cook times/temperatures before you actually cook it).

NOTE: May add cuisine preferences later as well.

### Running it locally

```bash
# backend
cd backend
npm install
cp .env.example .env   # then paste in your Anthropic API key
npm start               # runs on http://localhost:5001

# frontend (separate terminal)
cd frontend
npm install
npm run dev             # runs on http://localhost:5173, proxies /api to the backend
```

### What's next

- Add options to let user enter cuisine preferences.
- Let Claude ask its own follow-up questions instead of a fixed 3-question script.
- Multi-user support (the store currently assumes a single person).
- Save/rate past recipes so recommendations improve over time.
