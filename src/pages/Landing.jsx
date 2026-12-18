import { Link } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import BookCover from '../components/BookCover';
import { useAuth } from '../context/useAuth';
import { getBookById } from '../books';
import { markColor } from '../lib/marks';
import { buildSampleClub } from '../data/sampleClub';

const alice = getBookById('alice-in-wonderland');
const sample = buildSampleClub();

const steps = [
  {
    n: '1',
    title: 'Pick the book',
    body: 'Start a club with a public-domain classic, or paste in your own text.',
  },
  {
    n: '2',
    title: 'Invite your group',
    body: 'Share a six-letter code or a link. Everyone reads the same text.',
  },
  {
    n: '3',
    title: 'Talk in the margins',
    body: 'Highlight a line to start a thread. Friends see it, and reply, live.',
  },
];

function SamplePreview() {
  return (
    <Link
      to="/sample"
      className="group card relative block p-6 shadow-card transition-transform hover:-translate-y-0.5 sm:p-8"
      aria-label="Open the sample club: currently reading Alice's Adventures in Wonderland"
    >
      <span className="mb-4 inline-block rounded-full bg-accent-soft sm:absolute sm:top-4 sm:right-4 sm:mb-0 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
        Sample club
      </span>
      <div className="flex gap-5 sm:gap-6">
        <BookCover book={alice} className="w-24 shrink-0 sm:w-32" />
        <div className="min-w-0 pt-1">
          <p className="eyebrow">Currently reading</p>
          <p className="mt-2 font-serif text-2xl leading-tight sm:text-[1.7rem]">{alice.title}</p>
          <p className="mt-1 font-serif text-ink-soft italic">by {alice.author}</p>
          <p className="mt-4 text-sm text-ink-soft">{sample.highlights.length} threads · {sample.comments.length} comments</p>
        </div>
      </div>
      <div className="mt-6 rounded-xl bg-paper p-4">
        <p className="font-serif text-[1.02rem] leading-snug">
          “and what is the use of a book,” thought Alice “
          <mark className="hl" style={{ background: markColor('sample-mira') }}>without pictures or conversations?</mark>”
        </p>
        <p className="mt-3 text-sm text-ink-soft">
          <span className="font-medium text-ink">Mira</span> · Opening line and it is already a joke about the kind of book we are holding.
        </p>
      </div>
      <p className="mt-5 text-sm font-medium text-accent group-hover:underline">Open the sample club →</p>
    </Link>
  );
}

export default function Landing() {
  const { currentUser } = useAuth();
  return (
    <>
      <AppHeader />
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 sm:pt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pb-24">
          <div>
            <p className="eyebrow">A shared reading room</p>
            <h1 className="mt-4 font-serif text-[2.6rem] leading-[1.04] tracking-tight text-balance sm:text-6xl">
              Read the same book. Talk about it in the margins.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
              Book Club gives a small group one book and one place to talk about it. Highlight a passage and the conversation
              stays attached to it. Everyone in the club sees new highlights and replies the moment they’re posted.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/sample" className="btn-primary px-6 py-3 text-[0.95rem]">
                Open the sample club
              </Link>
              {currentUser ? (
                <Link to="/dashboard" className="btn-quiet px-6 py-3 text-[0.95rem]">
                  Your clubs
                </Link>
              ) : (
                <Link to="/signin?next=/dashboard" className="btn-quiet px-6 py-3 text-[0.95rem]">
                  Start a club
                </Link>
              )}
            </div>
            <p className="mt-4 text-sm text-ink-faint">The sample club needs no account. Its members and comments are made up.</p>
          </div>
          <SamplePreview />
        </section>

        <section className="border-t border-rule bg-raised/60" aria-labelledby="how-h">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <h2 id="how-h" className="font-serif text-3xl">How it works</h2>
            <ol className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8">
              {steps.map((s) => (
                <li key={s.n}>
                  <span className="font-serif text-4xl text-accent">{s.n}</span>
                  <h3 className="mt-3 text-lg font-medium">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm text-ink-faint sm:px-6">
          <p>Built with React and Firebase Realtime Database.</p>
          <p>
            Covers are public domain, via Wikimedia Commons: Charles Robinson (1907), Theodor von Holst (1831), and the
            1894 George Allen edition.
          </p>
        </div>
      </footer>
    </>
  );
}
