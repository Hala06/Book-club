# Book Club

A shared reading room for small groups. Everyone in a club reads the same text, highlights passages, and discusses them in threads attached to those passages. New highlights, replies, and who's reading now show up for everyone in real time.

**Try it without an account:** open `/sample`, a clearly labelled sample club with made-up members and comments. Nothing posted there is saved.

## Stack

- React 19 + Vite, React Router, Tailwind CSS v4
- Firebase Authentication (Google, email/password)
- Firebase Realtime Database (live listeners, presence with `onDisconnect`)
- Hosted on Vercel (`vercel.json` rewrites client-side routes to `index.html`)

## How it fits together

```
src/
  data/useClub.js      one club "shape" from two sources:
                         useFirebaseClub(roomId)  live Realtime Database data
                         useSampleClub()          bundled sample data, in-memory posts
  data/sampleClub.js   the sample club (fictional, never touches Firebase)
  lib/marks.js         draws stored highlights back into the text
  pages/ClubHome.jsx   current read, discussion preview, members, chapters
  pages/Reader.jsx     text with inline highlights + discussion panel / bottom sheet
  pages/Dashboard.jsx  your clubs, start a club, join with a code
```

The club page and reader don't know which source they're rendering. The public demo runs the exact same UI as a real club, isolated from real users' data.

### Data model (unchanged from v1)

```
rooms/{code}                 roomId, bookId, bookTitle, bookAuthor, bookData, createdBy, createdAt
rooms/{code}/participants    {uid: {name, email, photoURL, joinedAt}}
rooms/{code}/presence        {uid: {name, online, lastActive}}
rooms/{code}/highlights      {id: {userId, userName, text, startPos, endPos, color, timestamp}}
rooms/{code}/comments        {id: {highlightId, userId, userName, text, timestamp}}
users/{uid}/rooms/{code}     {bookTitle, lastAccessed}
```

Highlights are stored as plain text. `segmentParagraph()` finds each one in the paragraph it belongs to (splitting multi-paragraph highlights, skipping overlaps), so highlights created before the redesign render inline too.

## Running locally

```bash
npm install
npm run dev            # uses .env (real Firebase project)
```

### Against the Firebase emulators (recommended for testing)

Needs Java 11+.

```bash
npm run emulators                    # Auth :9099, Database :9000, UI :4000
node scripts/seed-emulator.mjs       # two test readers + a room in the v1 data format
npm run dev:emulator                 # app wired to the emulators via .env.emulator
```

`.env.emulator` points at a `demo-` project, so emulator mode cannot reach the real database. `database.rules.emulator.json` is only for the emulator; it is not the production rule set.

## Cover art

Covers in `public/covers` are public-domain editions from Wikimedia Commons. See `public/covers/CREDITS.md`. Books without a cover (including uploaded texts) get a generated typographic cover.
