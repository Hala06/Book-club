import { useEffect, useRef, useState } from 'react';
import Avatar from './Avatar';
import { markColor, timeAgo } from '../lib/marks';

function SampleTag() {
  return <span className="rounded bg-sunk px-1.5 py-px text-[10px] font-medium uppercase tracking-wider text-ink-faint">Sample</span>;
}

function LocalTag() {
  return <span className="rounded bg-sunk px-1.5 py-px text-[10px] font-medium whitespace-nowrap uppercase tracking-wider text-ink-faint">Not saved</span>;
}

function Meta({ item }) {
  if (item.sample) return <SampleTag />;
  if (item.local) return <LocalTag />;
  return <time className="text-xs text-ink-faint" dateTime={item.timestamp ? new Date(item.timestamp).toISOString() : undefined}>{timeAgo(item.timestamp)}</time>;
}

/**
 * One discussion thread = a highlighted passage + its comments.
 * `compact` shows a preview (used on the club page).
 */
export default function Thread({ thread, chapterLabel, active, compact, canPost, onReply, onOpenInBook, autoFocus }) {
  const { highlight, comments } = thread;
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  useEffect(() => {
    if (!autoFocus) return;
    const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 80);
    return () => clearTimeout(t);
  }, [autoFocus]);
  const shown = compact ? comments.slice(-1) : comments;

  const submit = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setSending(true);
    setError(null);
    try {
      await onReply(highlight.id, text);
      setDraft('');
    } catch (err) {
      setError(err?.code === 'PERMISSION_DENIED' ? 'You don’t have permission to post here.' : 'Couldn’t post. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <article
      id={`thread-${highlight.id}`}
      className={`card p-4 transition-shadow sm:p-5 ${active ? 'shadow-card ring-1 ring-accent/40' : ''}`}
      aria-label={`Discussion on “${highlight.text.slice(0, 60)}”`}
    >
      <div className="mb-3 flex items-center gap-2 text-xs text-ink-faint">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: markColor(highlight.userId) }} aria-hidden="true" />
        <span>
          <span className="font-medium text-ink-soft">{highlight.userName || 'Reader'}</span> highlighted
          {chapterLabel ? <> in {chapterLabel}</> : null}
        </span>
        <span className="ml-auto"><Meta item={highlight} /></span>
      </div>

      <blockquote
        className="border-l-[3px] pl-3 font-serif text-[1.05rem] leading-snug text-ink"
        style={{ borderColor: markColor(highlight.userId) }}
      >
        {compact && highlight.text.length > 180 ? `${highlight.text.slice(0, 180)}…` : highlight.text}
      </blockquote>

      {comments.length > 0 ? (
        <ol className="mt-4 space-y-3">
          {compact && comments.length > 1 && (
            <li className="text-xs text-ink-faint">{comments.length - 1} earlier {comments.length - 1 === 1 ? 'reply' : 'replies'}</li>
          )}
          {shown.map((c) => (
            <li key={c.id} className="flex gap-2.5">
              <Avatar name={c.userName} photoURL={c.userPhoto} uid={c.userId} size={26} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 text-xs">
                  <span className="font-medium text-ink">{c.userName || 'Reader'}</span>
                  <Meta item={c} />
                </div>
                <p className="mt-0.5 text-[0.94rem] leading-relaxed whitespace-pre-wrap text-ink-soft">{c.text}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm text-ink-faint">No comments yet. Start the conversation.</p>
      )}

      {compact ? (
        onOpenInBook && (
          <button type="button" className="btn-text mt-4" onClick={() => onOpenInBook(highlight.id)}>
            Read in context &amp; reply →
          </button>
        )
      ) : (
        canPost && (
          <form onSubmit={submit} className="mt-4">
            <label className="sr-only" htmlFor={`reply-${highlight.id}`}>Reply to this passage</label>
            <div className="flex items-end gap-2">
              <textarea
                id={`reply-${highlight.id}`}
                rows={1}
                value={draft}
                ref={inputRef}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e);
                }}
                placeholder="Add to the discussion…"
                className="field min-h-[44px] resize-y py-2.5 text-[0.95rem]"
              />
              <button type="submit" className="btn-primary h-[44px] shrink-0" disabled={!draft.trim() || sending}>
                {sending ? 'Posting…' : 'Post'}
              </button>
            </div>
            {error && <p className="mt-2 text-sm text-danger" role="alert">{error}</p>}
          </form>
        )
      )}
    </article>
  );
}
