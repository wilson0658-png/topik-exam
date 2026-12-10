import { ExamAttempt } from '../types/topik';

const STORAGE_KEYS = {
  HISTORY: 'topik_exam_history_v1',
  MISTAKES: 'topik_mistake_ids_v1',
  BOOKMARKS: 'topik_bookmark_ids_v1',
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
