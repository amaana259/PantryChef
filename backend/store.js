import { readFile, writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";

// Single-user, file-backed store. Good enough for a personal project /
// hackathon demo. If this ever needs multiple users, swap this module for a
// real database call and keep the same get/set function signatures.

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

const DEFAULT_STATE = {
  ingredients: [],
  profile: null,
  history: [], // past {timestamp, ingredients, profile, recipes} entries
};

async function ensureStore() {
  if (!existsSync(DATA_DIR)) await mkdir(DATA_DIR, { recursive: true });
  if (!existsSync(STORE_PATH)) {
    await writeFile(STORE_PATH, JSON.stringify(DEFAULT_STATE, null, 2));
  }
}

export async function readStore() {
  await ensureStore();
  const raw = await readFile(STORE_PATH, "utf-8");
  try {
    return JSON.parse(raw);
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export async function writeStore(next) {
  await ensureStore();
  await writeFile(STORE_PATH, JSON.stringify(next, null, 2));
  return next;
}

export async function saveProfile({ ingredients, profile }) {
  const store = await readStore();
  const next = {
    ...store,
    ingredients: ingredients ?? store.ingredients,
    profile: profile ?? store.profile,
  };
  return writeStore(next);
}

export async function appendHistory(entry) {
  const store = await readStore();
  const history = [...(store.history ?? []), { ...entry, timestamp: Date.now() }].slice(-20);
  return writeStore({ ...store, history });
}
