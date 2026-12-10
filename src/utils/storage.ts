import { ExamAttempt, TopikQuestion } from '../types/topik';

const STORAGE_KEYS = {
  HISTORY: 'topik_exam_history_v1',
  MISTAKES: 'topik_mistake_ids_v1',
  BOOKMARKS: 'topik_bookmark_ids_v1',
  GEMINI_API_KEY: 'topik_gemini_api_key_v1',
  CUSTOM_QUESTIONS: 'topik_custom_questions_v1',
};

export function loadExamHistory(): ExamAttempt[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExamAttempt(attempt: ExamAttempt): ExamAttempt[] {
  const existing = loadExamHistory();
  const updated = [attempt, ...existing].slice(0, 30);
  try {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function clearExamHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.HISTORY);
  } catch {
    // Ignore
  }
}

export function loadMistakeIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MISTAKES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addMistakeIds(ids: string[]): string[] {
  const current = new Set(loadMistakeIds());
  ids.forEach((id) => current.add(id));
  const updated = Array.from(current);
  try {
    localStorage.setItem(STORAGE_KEYS.MISTAKES, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function removeMistakeId(id: string): string[] {
  const updated = loadMistakeIds().filter((item) => item !== id);
  try {
    localStorage.setItem(STORAGE_KEYS.MISTAKES, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function loadBookmarkIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleBookmarkId(id: string): string[] {
  const current = loadBookmarkIds();
  const exists = current.includes(id);
  const updated = exists ? current.filter((item) => item !== id) : [id, ...current];
  try {
    localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function loadGeminiApiKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.GEMINI_API_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveGeminiApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(STORAGE_KEYS.GEMINI_API_KEY, trimmed);
    } else {
      localStorage.removeItem(STORAGE_KEYS.GEMINI_API_KEY);
    }
  } catch {
    // Ignore
  }
}

export function clearGeminiApiKey(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.GEMINI_API_KEY);
  } catch {
    // Ignore
  }
}

export function loadCustomQuestions(): TopikQuestion[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_QUESTIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomQuestions(
  newQuestions: TopikQuestion[]
): TopikQuestion[] {
  const existing = loadCustomQuestions();
  const incomingIds = new Set(newQuestions.map((q) => q.id));
  const merged = [
    ...newQuestions,
    ...existing.filter((q) => !incomingIds.has(q.id)),
  ].slice(0, 200);
  try {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }
  return merged;
}
