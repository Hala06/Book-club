// ─────────────────────────────────────────────────────────────
// useClub: one shape for a club, from two interchangeable sources.
//
//   useFirebaseClub(roomId)  live data from Realtime Database,
//                            same paths/fields as the original app
//   useSampleClub()          bundled sample data; posts stay in
//                            memory and are never sent anywhere
//
// Both return:
//   { status: 'loading'|'slow'|'ready'|'not-found'|'error', error,
//     club, book, members, threads, highlights,
//     me, canPost, addHighlight(text), addComment(highlightId, text), retry() }
// ─────────────────────────────────────────────────────────────
import { useCallback, useEffect, useMemo, useState } from 'react';
import { nanoid } from 'nanoid';
import { db, ref, set, update, onValue, onDisconnect } from '../firebase';
import { getBookById } from '../books';
import { buildSampleClub } from './sampleClub';
import { markColor } from '../lib/marks';

const SLOW_AFTER_MS = 10000;

function buildThreads(highlights, comments) {
  const byHighlight = new Map(highlights.map((h) => [h.id, { highlight: h, comments: [] }]));
  for (const cm of comments) byHighlight.get(cm.highlightId)?.comments.push(cm);
  const threads = [...byHighlight.values()];
  for (const t of threads) {
    t.comments.sort((a, b) => (a.timestamp ?? a.order ?? 0) - (b.timestamp ?? b.order ?? 0));
    const last = t.comments.at(-1);
    t.lastActivity = Math.max(t.highlight.timestamp ?? 0, last?.timestamp ?? 0);
  }
  return threads;
}

function membersFrom(participants = {}, presence = {}, onlineIds = []) {
  return Object.entries(participants)
    .map(([uid, p]) => ({
      uid,
      name: p?.name || 'Reader',
      photoURL: p?.photoURL || null,
      sample: !!p?.sample,
      online: presence[uid]?.online === true || onlineIds.includes(uid),
    }))
    .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
}

// ── Live Firebase club ─────────────────────────────────────────
export function useFirebaseClub(roomId, user) {
  const [snapshot, setSnapshot] = useState({ status: 'loading' });
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!roomId || !user) return;
    setSnapshot({ status: 'loading' });
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);

    const unsubscribe = onValue(
      ref(db, `rooms/${roomId}`),
      (snap) => {
        clearTimeout(timer);
        setSlow(false);
        const v = snap.val();
        // A real room always has a book. A node holding only presence (left
        // behind by the old app visiting a bad link) is treated as not found.
        const real = v && (v.bookId || v.bookData);
        setSnapshot(real ? { status: 'ready', room: v } : { status: 'not-found' });
      },
      (error) => {
        clearTimeout(timer);
        setSnapshot({ status: 'error', error });
      },
    );

    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [roomId, user, attempt]);

  // Presence: same shape and lifecycle as the original app, but only for a
  // room that exists, so a mistyped link never creates a stray node.
  const ready = snapshot.status === 'ready';
  useEffect(() => {
    if (!ready || !roomId || !user) return;
    const presenceRef = ref(db, `rooms/${roomId}/presence/${user.uid}`);
    set(presenceRef, {
      name: user.displayName || 'Reader',
      photoURL: user.photoURL || null,
      lastActive: Date.now(),
      online: true,
    }).catch(() => {});
    onDisconnect(presenceRef).remove().catch(() => {});
    return () => {
      set(presenceRef, { online: false, lastActive: Date.now() }).catch(() => {});
    };
  }, [ready, roomId, user]);

  const room = snapshot.room;

  // Opening an invite link while signed in makes you a member, exactly like
  // "join by code" on the dashboard. Also keeps the dashboard list fresh.
  const isMember = !!(room && user && room.participants?.[user.uid]);
  useEffect(() => {
    if (!room || !user) return;
    const now = Date.now();
    const writes = { [`users/${user.uid}/rooms/${roomId}/bookTitle`]: room.bookTitle || '', [`users/${user.uid}/rooms/${roomId}/lastAccessed`]: now };
    if (!isMember) {
      writes[`rooms/${roomId}/participants/${user.uid}`] = {
        name: user.displayName || 'Reader',
        email: user.email || null,
        photoURL: user.photoURL || null,
        joinedAt: now,
      };
    }
    update(ref(db), writes).catch(() => {});
    // Only when the room first loads or membership changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!room, isMember, roomId, user]);

  const derived = useMemo(() => {
    if (!room) return null;
    // Rooms store a copy of the book (bookData). Older copies point at the
    // retired /books.png placeholder, so prefer the library's current cover.
    const libraryBook = getBookById(room.bookId);
    const stored = room.bookData || libraryBook || null;
    const book = stored && libraryBook?.coverImage ? { ...stored, coverImage: libraryBook.coverImage } : stored;
    const highlights = Object.entries(room.highlights || {}).map(([id, h]) => ({ ...h, id }));
    const comments = Object.entries(room.comments || {}).map(([id, c]) => ({ ...c, id }));
    return {
      club: {
        roomId,
        isSample: false,
        bookTitle: room.bookTitle || book?.title,
        bookAuthor: room.bookAuthor || book?.author,
        createdByName: room.createdByName,
        createdAt: room.createdAt,
      },
      book,
      highlights,
      threads: buildThreads(highlights, comments),
      members: membersFrom(room.participants, room.presence),
    };
  }, [room, roomId]);

  const addHighlight = useCallback(
    async (text) => {
      const fullText = derived.book.chapters.map((ch) => ch.content).join('\n\n');
      const startPos = fullText.indexOf(text);
      const id = nanoid();
      const highlight = {
        id,
        userId: user.uid,
        userName: user.displayName || 'Reader',
        userPhoto: user.photoURL || null,
        text,
        color: markColor(user.uid),
        startPos,
        endPos: startPos + text.length,
        timestamp: Date.now(),
      };
      await set(ref(db, `rooms/${roomId}/highlights/${id}`), highlight);
      return highlight;
    },
    [derived, roomId, user],
  );

  const addComment = useCallback(
    async (highlightId, text) => {
      const id = nanoid();
      await set(ref(db, `rooms/${roomId}/comments/${id}`), {
        id,
        highlightId,
        userId: user.uid,
        userName: user.displayName || 'Reader',
        userPhoto: user.photoURL || null,
        text,
        timestamp: Date.now(),
      });
    },
    [roomId, user],
  );

  const status = snapshot.status === 'loading' && slow ? 'slow' : snapshot.status;
  return {
    status,
    error: snapshot.error,
    ...(derived || {}),
    me: user ? { uid: user.uid, name: user.displayName || 'You' } : null,
    canPost: true,
    addHighlight,
    addComment,
    retry: () => setAttempt((n) => n + 1),
  };
}

// ── Sample club (no network) ───────────────────────────────────
export function useSampleClub() {
  const base = useMemo(() => buildSampleClub(), []);
  const [localHighlights, setLocalHighlights] = useState([]);
  const [localComments, setLocalComments] = useState([]);
  const me = useMemo(() => ({ uid: 'sample-visitor', name: 'You' }), []);

  const highlights = useMemo(() => [...base.highlights, ...localHighlights], [base, localHighlights]);
  const threads = useMemo(
    () => buildThreads(highlights, [...base.comments, ...localComments]),
    [base, highlights, localComments],
  );

  const addHighlight = useCallback(
    async (text) => {
      const h = { id: `local-${nanoid(6)}`, userId: me.uid, userName: 'You', text, timestamp: Date.now(), local: true };
      setLocalHighlights((xs) => [...xs, h]);
      return h;
    },
    [me],
  );

  const addComment = useCallback(
    async (highlightId, text) => {
      setLocalComments((xs) => [
        ...xs,
        { id: `local-${nanoid(6)}`, highlightId, userId: me.uid, userName: 'You', text, timestamp: Date.now(), local: true },
      ]);
    },
    [me],
  );

  return {
    status: 'ready',
    club: base,
    book: base.book,
    highlights,
    threads,
    members: membersFrom(base.participants, {}, base.online),
    me,
    canPost: true,
    addHighlight,
    addComment,
    retry: () => {},
  };
}
