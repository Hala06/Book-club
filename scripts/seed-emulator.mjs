// Seeds the LOCAL Firebase emulators (never the real project) with two
// test readers and one room written in the original app's data format.
// Usage: npm run emulators   (in one terminal)
//        node scripts/seed-emulator.mjs
import { books } from '../src/books.js';

const PROJECT = 'demo-bookclub';
const AUTH = 'http://127.0.0.1:9099';
const DB = `http://127.0.0.1:9000`;
const NS = `${PROJECT}-default-rtdb`;

// Emulator-only test accounts.
export const TEST_USERS = [
  { email: 'ada@bookclub.test', password: 'emulator-only-pass-1', displayName: 'Ada Test' },
  { email: 'ben@bookclub.test', password: 'emulator-only-pass-2', displayName: 'Ben Test' },
];

async function createUser(u) {
  const res = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...u, returnSecureToken: true }),
  });
  const json = await res.json();
  if (json.error?.message === 'EMAIL_EXISTS') {
    const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: u.email, password: u.password, returnSecureToken: true }),
    });
    return (await r.json()).localId;
  }
  if (!json.localId) throw new Error(JSON.stringify(json));
  await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-key`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: json.idToken, displayName: u.displayName }),
  });
  return json.localId;
}

async function put(path, value) {
  const res = await fetch(`${DB}/${path}.json?ns=${NS}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify(value),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
}

const [ada, ben] = await Promise.all(TEST_USERS.map(createUser));
const book = books.find((b) => b.id === 'frankenstein');
const full = book.chapters.map((c) => c.content).join('\n\n');
const t0 = Date.UTC(2026, 0, 3, 18, 0);
const hl = (id, userId, userName, text, color, ts) => {
  const startPos = full.indexOf(text);
  if (startPos < 0) throw new Error(`not in text: ${text}`);
  return { id, userId, userName, userPhoto: null, text, color, startPos, endPos: startPos + text.length, timestamp: ts };
};
const q1 = book.chapters[0].content.split('\n\n')[1].split('. ')[0];
const q2 = book.chapters[0].content.split('\n\n')[3].split('. ')[0];

await put('rooms/EMU001', {
  roomId: 'EMU001',
  bookId: book.id,
  bookTitle: book.title,
  bookAuthor: book.author,
  bookData: book,
  createdBy: ada,
  createdByName: 'Ada Test',
  createdAt: t0,
  participants: {
    [ada]: { name: 'Ada Test', email: TEST_USERS[0].email, photoURL: null, joinedAt: t0 },
    [ben]: { name: 'Ben Test', email: TEST_USERS[1].email, photoURL: null, joinedAt: t0 + 60000 },
  },
  highlights: {
    h1: hl('h1', ada, 'Ada Test', q1, 'var(--highlight-friend-1)', t0 + 120000),
    h2: hl('h2', ben, 'Ben Test', q2, 'var(--highlight-friend-2)', t0 + 180000),
  },
  comments: {
    c1: { id: 'c1', highlightId: 'h1', userId: ada, userName: 'Ada Test', userPhoto: null, text: 'Seeded comment in the original data format.', timestamp: t0 + 130000 },
    c2: { id: 'c2', highlightId: 'h1', userId: ben, userName: 'Ben Test', userPhoto: null, text: 'Seeded reply from a second account.', timestamp: t0 + 140000 },
  },
});
await put(`users/${ada}/rooms/EMU001`, { bookTitle: book.title, lastAccessed: t0 });
await put(`users/${ben}/rooms/EMU001`, { bookTitle: book.title, lastAccessed: t0 });
console.log('Seeded emulator: room EMU001 with', { ada, ben });
