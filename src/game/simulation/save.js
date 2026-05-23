import { createDefaultState, normaliseState } from "./state.js";

export const STORAGE_KEY = "playkemon-save-v1";

export function loadState(storage = globalThis.localStorage) {
  if (!storage) {
    return createDefaultState();
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultState();
    }

    return normaliseState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

export function saveState(state, storage = globalThis.localStorage) {
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(normaliseState(state)));
    return true;
  } catch {
    return false;
  }
}

export function resetState(storage = globalThis.localStorage) {
  try {
    if (storage) {
      storage.removeItem(STORAGE_KEY);
    }
  } catch {
    // A blocked storage backend should not prevent a fresh in-memory game.
  }

  return createDefaultState();
}
