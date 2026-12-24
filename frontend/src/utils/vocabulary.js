export const LEVEL_TONES = {
  A0: 'green',
  A1: 'amber',
  A2: 'blue',
};

export const STATE_META = {
  NEW: { label: 'New', tone: 'outline' },
  LEARNING: { label: 'Learning', tone: 'amber' },
  DUE: { label: 'Due now', tone: 'red' },
  MASTERED: { label: 'Mastered', tone: 'green' },
};

export function formatCategoryLabel(category = '') {
  const text = String(category).replace(/[-_]+/g, ' ').trim();
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatWord(word) {
  if (!word) return '';
  return word.article ? `${word.article} ${word.german}` : word.german;
}

export function formatNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '0';
  return number.toLocaleString('en-US');
}
