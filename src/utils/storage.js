export const STORAGE_KEYS = {
  user: 'c172_amt_user',
  mastered: 'c172_amt_mastered',
  quizHistory: 'c172_amt_quiz_history',
  notes: 'c172_amt_notes',
  found3d: 'c172_amt_found3d'
};

export function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function loadArray(key) {
  const val = loadJSON(key, []);
  return Array.isArray(val) ? val : [];
}

export function loadPlainObject(key) {
  const val = loadJSON(key, {});
  return val && typeof val === 'object' && !Array.isArray(val) ? val : {};
}

export function loadNonNegInt(key) {
  const val = Number(loadJSON(key, 0));
  return Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
}

export function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function csvSafeCell(value) {
  let s = String(value ?? '');
  // Neutralize Excel / Google Sheets formula injection
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

export function exportQuizHistoryCSV(history) {
  const header = ['Date', 'Student', 'Mode', 'Category', 'Score', 'Total', 'Percent', 'Duration'];
  const rows = history.map((r) => [
    csvSafeCell(r.date),
    csvSafeCell(r.student),
    csvSafeCell(r.mode),
    csvSafeCell(r.category),
    csvSafeCell(r.score),
    csvSafeCell(r.total),
    csvSafeCell(r.percent),
    csvSafeCell(r.duration)
  ]);
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'cessna172_amt_evaluation_log.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
