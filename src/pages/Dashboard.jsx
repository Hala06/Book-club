import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { nanoid } from 'nanoid';
import toast from 'react-hot-toast';
import { FiPlus, FiUpload, FiX } from 'react-icons/fi';
import AppHeader from '../components/AppHeader';
import BookCover from '../components/BookCover';
import { EmptyState } from '../components/States';
import { useAuth } from '../context/useAuth';
import { db, get, onValue, ref, set, update } from '../firebase';
import { getAllBooks } from '../books';
import { timeAgo } from '../lib/marks';

const library = getAllBooks();
const coverFor = (title) => library.find((b) => b.title === title);

// ── Start a club ──────────────────────────────────────────────
function CreateClub({ user, onClose }) {
  const navigate = useNavigate();
  const [choice, setChoice] = useState(library[0].id);
  const [custom, setCustom] = useState({ title: '', author: '', content: '' });
  const [busy, setBusy] = useState(false);

  const readFile = (file) => {
    if (!file) return;
    if (file.size > 2_000_000) return toast.error('That file is over 2 MB. Try a shorter text.');
    const reader = new FileReader();
    reader.onload = (e) => setCustom((c) => ({ ...c, content: String(e.target?.result || ''), title: c.title || file.name.replace(/\.txt$/i, '') }));
    reader.onerror = () => toast.error('Couldn’t read that file.');
    reader.readAsText(file);
  };

  const create = async () => {
    const book =
      choice === 'custom'
        ? {
            id: 'custom',
            title: custom.title.trim() || 'Untitled text',
            author: custom.author.trim() || user.displayName || 'Unknown',
            coverImage: null,
            chapters: [{ id: 'custom-1', title: custom.title.trim() || 'Text', content: custom.content }],
          }
        : library.find((b) => b.id === choice);
    if (choice === 'custom' && !custom.content.trim()) return toast.error('Paste some text or upload a .txt file first.');

    setBusy(true);
    try {
      const code = nanoid(6).toUpperCase();
      const now = Date.now();
      // Same room shape as the original app.
      await set(ref(db, `rooms/${code}`), {
        roomId: code,
        bookId: book.id,
        bookTitle: book.title,
        bookAuthor: book.author,
        bookData: book,
        createdBy: user.uid,
        createdByName: user.displayName || 'Reader',
        createdAt: now,
        participants: {
          [user.uid]: { name: user.displayName || 'Reader', email: user.email || null, photoURL: user.photoURL || null, joinedAt: now },
        },
      });
      await set(ref(db, `users/${user.uid}/rooms/${code}`), { bookTitle: book.title, lastAccessed: now });
      toast.success(`Club ${code} is ready`);
      navigate(`/room/${code}`);
    } catch (err) {
      toast.error(err?.code === 'PERMISSION_DENIED' ? 'You don’t have permission to create clubs.' : 'Couldn’t create the club. Try again.');
      setBusy(false);
    }
  };

  return (
    <section className="card mb-12 p-5 sm:p-8" aria-labelledby="create-h">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 id="create-h" className="font-serif text-2xl">Start a club</h2>
          <p className="mt-1 text-sm text-ink-soft">Choose what your group will read. You’ll get a code to share.</p>
        </div>
        <button type="button" onClick={onClose} className="rounded-full p-2 text-ink-soft hover:bg-sunk" aria-label="Close">
          <FiX />
        </button>
      </div>

      <fieldset>
        <legend className="sr-only">Book</legend>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {library.map((b) => (
            <label key={b.id} className={`cursor-pointer rounded-xl border p-3 transition-colors ${choice === b.id ? 'border-accent bg-accent-soft' : 'border-rule hover:bg-sunk'}`}>
              <input type="radio" name="book" value={b.id} checked={choice === b.id} onChange={() => setChoice(b.id)} className="sr-only" />
              <BookCover book={b} size="sm" className="w-full" />
              <span className="mt-3 block font-serif leading-tight">{b.title}</span>
              <span className="text-xs text-ink-soft">{b.author}</span>
            </label>
          ))}
          <label className={`flex cursor-pointer flex-col rounded-xl border border-dashed p-3 transition-colors ${choice === 'custom' ? 'border-accent bg-accent-soft' : 'border-rule hover:bg-sunk'}`}>
            <input type="radio" name="book" value="custom" checked={choice === 'custom'} onChange={() => setChoice('custom')} className="sr-only" />
            <span className="flex aspect-[2/3] items-center justify-center rounded-[3px] bg-sunk text-ink-faint">
              <FiUpload size={22} aria-hidden="true" />
            </span>
            <span className="mt-3 block font-serif leading-tight">Your own text</span>
            <span className="text-xs text-ink-soft">Paste or upload .txt</span>
          </label>
        </div>
      </fieldset>

      {choice === 'custom' && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <input className="field" placeholder="Title" value={custom.title} onChange={(e) => setCustom({ ...custom, title: e.target.value })} />
          <input className="field" placeholder="Author (optional)" value={custom.author} onChange={(e) => setCustom({ ...custom, author: e.target.value })} />
          <textarea
            className="field min-h-40 sm:col-span-2"
            placeholder="Paste the text your club will read…"
            value={custom.content}
            onChange={(e) => setCustom({ ...custom, content: e.target.value })}
          />
          <label className="btn-quiet w-fit cursor-pointer">
            <FiUpload aria-hidden="true" /> Upload .txt
            <input type="file" accept=".txt,text/plain" className="sr-only" onChange={(e) => readFile(e.target.files?.[0])} />
          </label>
          <p className="self-center text-xs text-ink-faint">The text is stored with this club only.</p>
        </div>
      )}

      <div className="mt-8 flex justify-end">
        <button type="button" className="btn-primary px-6 py-3" onClick={create} disabled={busy}>
          {busy ? 'Creating…' : 'Create club'}
        </button>
      </div>
    </section>
  );
}

// ── Join with a code ──────────────────────────────────────────
function JoinClub({ user }) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const join = async (e) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) return;
    setBusy(true);
    setError(null);
    try {
      const snap = await get(ref(db, `rooms/${c}`));
      if (!snap.exists()) {
        setError(`No club uses the code ${c}.`);
        return;
      }
      const now = Date.now();
      await update(ref(db), {
        [`rooms/${c}/participants/${user.uid}`]: { name: user.displayName || 'Reader', email: user.email || null, photoURL: user.photoURL || null, joinedAt: now },
        [`users/${user.uid}/rooms/${c}`]: { bookTitle: snap.val().bookTitle || '', lastAccessed: now },
      });
      navigate(`/room/${c}`);
    } catch (err) {
      setError(err?.code === 'PERMISSION_DENIED' ? 'You don’t have access to that club.' : 'Couldn’t reach the server. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={join} className="flex flex-col gap-2" aria-label="Join a club with a code">
      <div className="flex gap-2">
        <label htmlFor="join-code" className="sr-only">Club code</label>
        <input
          id="join-code"
          className="field w-36 py-2.5 font-mono tracking-widest uppercase"
          placeholder="CODE"
          maxLength={12}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
        />
        <button className="btn-quiet" disabled={busy || !code.trim()}>{busy ? 'Joining…' : 'Join'}</button>
      </div>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
    </form>
  );
}

export default function Dashboard() {
  const { currentUser } = useAuth();
  const [clubs, setClubs] = useState(null);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    return onValue(
      ref(db, `users/${currentUser.uid}/rooms`),
      (snap) => {
        const list = Object.entries(snap.val() || {}).map(([roomId, d]) => ({ roomId, ...d }));
        list.sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));
        setClubs(list);
        setError(null);
      },
      (err) => setError(err),
    );
  }, [currentUser]);

  const first = (currentUser?.displayName || '').split(' ')[0];

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
        <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">{first ? `Hi, ${first}` : 'Welcome'}</p>
            <h1 className="mt-2 font-serif text-4xl tracking-tight sm:text-5xl">Your clubs</h1>
          </div>
          <div className="flex flex-wrap items-start gap-3">
            <JoinClub user={currentUser} />
            {!creating && (
              <button type="button" className="btn-primary py-2.5" onClick={() => setCreating(true)}>
                <FiPlus aria-hidden="true" /> Start a club
              </button>
            )}
          </div>
        </div>

        {creating && <CreateClub user={currentUser} onClose={() => setCreating(false)} />}

        {error ? (
          <EmptyState title="Couldn’t load your clubs" action={<button className="btn-quiet" onClick={() => window.location.reload()}>Reload</button>}>
            {error.code === 'PERMISSION_DENIED' ? 'Your account doesn’t have access to this list.' : 'Check your connection and try again.'}
          </EmptyState>
        ) : clubs === null ? (
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5" aria-busy="true" aria-label="Loading your clubs">
            {[0, 1, 2].map((i) => (
              <div key={i}>
                <div className="skeleton aspect-[2/3] w-full" />
                <div className="skeleton mt-3 h-4 w-3/4" />
              </div>
            ))}
          </div>
        ) : clubs.length === 0 ? (
          <EmptyState
            title="You’re not in any clubs yet"
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <button className="btn-primary" onClick={() => setCreating(true)}>Start a club</button>
                <Link className="btn-quiet" to="/sample">See the sample club</Link>
              </div>
            }
          >
            Start one and share the code with friends, or enter a code someone sent you.
          </EmptyState>
        ) : (
          <ul className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
            {clubs.map((c) => {
              const b = coverFor(c.bookTitle);
              return (
                <li key={c.roomId}>
                  <Link to={`/room/${c.roomId}`} className="group block">
                    <BookCover book={b} title={c.bookTitle || 'Untitled'} author={b?.author} className="w-full transition-transform group-hover:-translate-y-1" />
                    <p className="mt-3 font-serif text-lg leading-tight group-hover:underline">{c.bookTitle || 'Untitled'}</p>
                    <p className="mt-1 text-xs text-ink-faint">
                      <span className="font-mono">{c.roomId}</span>
                      {c.lastAccessed ? ` · opened ${timeAgo(c.lastAccessed)}` : ''}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
