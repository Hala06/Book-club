import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiLink, FiMessageCircle, FiBookOpen } from 'react-icons/fi';
import BookCover from '../components/BookCover';
import Avatar from '../components/Avatar';
import Thread from '../components/Thread';
import { EmptyState } from '../components/States';
import { chapterOf } from '../lib/marks';
import { readProgress } from '../lib/progress';

export default function ClubHome({ club: data, base }) {
  const navigate = useNavigate();
  const { club, book, members, threads, me } = data;
  const isSample = club.isSample;

  const progressId = readProgress(club.roomId);
  const resumeChapter = book.chapters.find((c) => String(c.id) === String(progressId));
  const resumeIndex = resumeChapter ? book.chapters.indexOf(resumeChapter) : -1;

  const recent = useMemo(() => {
    const list = [...threads];
    if (isSample) list.sort((a, b) => (b.comments.length - a.comments.length));
    else list.sort((a, b) => b.lastActivity - a.lastActivity);
    return list.slice(0, 3);
  }, [threads, isSample]);

  const commentCount = threads.reduce((n, t) => n + t.comments.length, 0);
  const readingNow = members.filter((m) => m.online);
  const label = (h) => chapterOf(book, h)?.title;

  const openThread = (id) => navigate(`${base}/read?thread=${encodeURIComponent(id)}`);

  const copyInvite = async () => {
    const link = `${window.location.origin}/room/${club.roomId}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Invite link copied');
    } catch {
      toast(`Share this link: ${link}`);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      {/* ── Current read ─────────────────────────────────────── */}
      <section className="grid items-center gap-8 py-10 sm:grid-cols-[minmax(160px,220px)_1fr] sm:gap-12 sm:py-16" aria-labelledby="current-read">
        <BookCover book={book} title={club.bookTitle} author={club.bookAuthor} size="lg" className="mx-auto w-40 sm:w-full" />
        <div className="text-center sm:text-left">
          <p className="eyebrow">
            {isSample ? club.clubName : `Club ${club.roomId}`} · Currently reading
          </p>
          <h1 id="current-read" className="mt-3 font-serif text-4xl leading-[1.05] tracking-tight text-balance sm:text-5xl lg:text-6xl">
            {club.bookTitle}
          </h1>
          <p className="mt-3 font-serif text-xl text-ink-soft italic">by {club.bookAuthor}</p>

          <dl className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-ink-soft sm:justify-start">
            <div><dt className="sr-only">Length</dt><dd>{book.chapters.length} {book.chapters.length === 1 ? 'section' : 'chapters'}</dd></div>
            <div><dt className="sr-only">Discussion</dt><dd>{threads.length} {threads.length === 1 ? 'thread' : 'threads'} · {commentCount} {commentCount === 1 ? 'comment' : 'comments'}</dd></div>
            <div><dt className="sr-only">Members</dt><dd>{members.length} {members.length === 1 ? 'member' : 'members'}</dd></div>
          </dl>

          <div className="mt-8 flex flex-wrap justify-center gap-3 sm:justify-start">
            <Link to={`${base}/read${resumeChapter ? `#ch-${resumeChapter.id}` : ''}`} className="btn-primary w-full px-6 py-3 text-[0.95rem] sm:w-auto">
              <FiBookOpen aria-hidden="true" />
              {resumeIndex > 0 ? `Continue: ${resumeChapter.title}` : resumeChapter ? 'Continue reading' : 'Start reading'}
            </Link>
            <a href="#discussion" className="btn-quiet flex-1 px-5 py-3 text-[0.95rem] sm:flex-none sm:px-6">
              <FiMessageCircle aria-hidden="true" /> Discussion
            </a>
            {!isSample && (
              <button type="button" onClick={copyInvite} className="btn-quiet flex-1 px-5 py-3 text-[0.95rem] whitespace-nowrap sm:flex-none sm:px-6">
                <FiLink aria-hidden="true" /> Copy invite link
              </button>
            )}
          </div>
          {isSample && <p className="mt-4 text-sm text-ink-faint">{club.blurb}</p>}
        </div>
      </section>

      <div className="grid gap-12 border-t border-rule pt-10 lg:grid-cols-[1fr_300px] lg:gap-16">
        {/* ── Discussion ───────────────────────────────────────── */}
        <section id="discussion" aria-labelledby="discussion-h" className="scroll-mt-20">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 id="discussion-h" className="font-serif text-2xl sm:text-3xl">Discussion</h2>
            {threads.length > 0 && (
              <Link to={`${base}/read?panel=discussion`} className="btn-text">
                All {threads.length} in the book →
              </Link>
            )}
          </div>
          <p className="mb-6 max-w-prose text-[0.95rem] text-ink-soft">
            Conversations live next to the passages they’re about. Select any line while reading to highlight it and start a thread.
          </p>
          {recent.length ? (
            <div className="space-y-4">
              {recent.map((t) => (
                <Thread key={t.highlight.id} thread={t} compact chapterLabel={label(t.highlight)} onOpenInBook={openThread} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No discussion yet"
              action={<Link className="btn-primary" to={`${base}/read`}>Open the book</Link>}
            >
              Be the first: open the book, select a passage that caught your eye, and add a thought.
            </EmptyState>
          )}
        </section>

        {/* ── Members & chapters ───────────────────────────────── */}
        <aside className="space-y-10">
          <section aria-labelledby="members-h">
            <h2 id="members-h" className="eyebrow mb-4">
              Members{readingNow.length ? ` · ${readingNow.length} reading now` : ''}
            </h2>
            <ul className="space-y-3">
              {members.map((m) => (
                <li key={m.uid} className="flex items-center gap-3 text-sm">
                  <Avatar name={m.name} photoURL={m.photoURL} uid={m.uid} online={m.online} />
                  <span className="text-ink">{m.name}{me && m.uid === me.uid ? ' (you)' : ''}</span>
                  {m.sample && <span className="ml-auto text-[10px] font-medium uppercase tracking-wider text-ink-faint">Sample</span>}
                </li>
              ))}
            </ul>
            {!isSample && (
              <p className="mt-4 text-xs text-ink-faint">
                Invite friends with the code <span className="font-mono font-medium text-ink">{club.roomId}</span> or the invite link.
              </p>
            )}
          </section>

          <section aria-labelledby="chapters-h">
            <h2 id="chapters-h" className="eyebrow mb-4">Chapters</h2>
            <ol className="space-y-1 text-sm">
              {book.chapters.map((ch, i) => (
                <li key={ch.id}>
                  <Link to={`${base}/read#ch-${ch.id}`} className="flex gap-3 rounded-lg px-2 py-1.5 text-ink-soft hover:bg-sunk hover:text-ink">
                    <span className="w-5 text-right text-ink-faint tabular-nums">{i + 1}</span>
                    <span>{ch.title}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </main>
  );
}
