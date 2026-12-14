import type { FormData } from "./schema";

/**
 * Local-only persistence. Nothing here makes a network request.
 * Answers and the rate card are kept in localStorage under separate keys so a
 * creator can clear deal data without losing their rate card.
 */
const ANSWERS_KEY = "amk.answers.v1";
const RATECARD_KEY = "amk.ratecard.v1";

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage disabled or full: the app still works, it just won't remember */
  }
}

export const store = {
  loadAnswers(): FormData | null {
    const raw = safeGet(ANSWERS_KEY);
    if (!raw) return null;
    try {
      const v = JSON.parse(raw);
      return v && typeof v === "object" && !Array.isArray(v) ? (v as FormData) : null;
    } catch {
      return null;
    }
  },
  saveAnswers(data: FormData) {
    safeSet(ANSWERS_KEY, JSON.stringify(data));
  },
  clearAnswers() {
    try { localStorage.removeItem(ANSWERS_KEY); } catch { /* ignore */ }
  },
  loadRateCard(): string | null {
    return safeGet(RATECARD_KEY);
  },
  saveRateCard(json: string) {
    safeSet(RATECARD_KEY, json);
  },
};

export function download(filename: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function readFile(file: File): Promise<string> {
  return file.text();
}
