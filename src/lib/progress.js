// Per-device reading position and reader preferences (localStorage only;
// nothing new is written to the database).
const key = (roomId) => `bookclub.progress.${roomId}`;

export function readProgress(roomId) {
  try {
    return localStorage.getItem(key(roomId));
  } catch {
    return null;
  }
}

export function saveProgress(roomId, chapterId) {
  try {
    localStorage.setItem(key(roomId), String(chapterId));
  } catch {
    /* storage unavailable */
  }
}

export const DEFAULT_READER = { fontSize: 19, lineHeight: 1.75, font: 'serif', tone: 'paper', showOthers: true };

export function loadReaderSettings() {
  try {
    return { ...DEFAULT_READER, ...JSON.parse(localStorage.getItem('bookclub.reader') || '{}') };
  } catch {
    return DEFAULT_READER;
  }
}

export function saveReaderSettings(s) {
  try {
    localStorage.setItem('bookclub.reader', JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}
