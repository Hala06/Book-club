import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiMessageCircle, FiX, FiType, FiEdit3 } from 'react-icons/fi';
import Thread from '../components/Thread';
import { EmptyState } from '../components/States';
import { chapterOf, markColor, segmentParagraph } from '../lib/marks';
import { loadReaderSettings, saveProgress, saveReaderSettings } from '../lib/progress';

const MAX_HIGHLIGHT = 800;

function useCoarsePointer() {
  const [coarse, setCoarse] = useState(() => window.matchMedia?.('(pointer: coarse)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)');
    if (!mq) return;
    const fn = (e) => setCoarse(e.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);
  return coarse;
}

function useIsDesktop() {
  const q = '(min-width: 1024px)';
  const [d, setD] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const fn = (e) => setD(e.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);
  return d;
}

// ── Reading settings popover ────────────────────────────────────
function Opt({ s, set, k, v, children }) {
  return (
    <button
      type="button"
      aria-pressed={s[k] === v}
      onClick={() => set({ ...s, [k]: v })}
      className={`flex-1 rounded-lg border px-3 py-2 text-sm ${s[k] === v ? 'border-accent bg-accent-soft text-ink' : 'border-rule text-ink-soft hover:bg-sunk'}`}
    >
      {children}
    </button>
  );
}

function Settings({ s, set, onClose }) {
  return (
    <div className="card absolute top-12 right-0 z-40 w-[min(320px,calc(100vw-2rem))] space-y-5 p-5 shadow-card" role="dialog" aria-label="Reading settings">
      <div className="flex items-center justify-between">
        <p className="font-medium">Reading settings</p>
        <button type="button" onClick={onClose} className="rounded-full p-1 text-ink-soft hover:bg-sunk" aria-label="Close settings"><FiX /></button>
      </div>
      <label className="block text-sm text-ink-soft">
        Text size <span className="float-right tabular-nums text-ink">{s.fontSize}px</span>
        <input type="range" min="15" max="26" value={s.fontSize} onChange={(e) => set({ ...s, fontSize: +e.target.value })} className="mt-2 w-full accent-[var(--accent)]" />
      </label>
      <label className="block text-sm text-ink-soft">
        Line spacing <span className="float-right tabular-nums text-ink">{s.lineHeight.toFixed(2)}</span>
        <input type="range" min="1.4" max="2.1" step="0.05" value={s.lineHeight} onChange={(e) => set({ ...s, lineHeight: +e.target.value })} className="mt-2 w-full accent-[var(--accent)]" />
      </label>
      <div className="space-y-2 text-sm text-ink-soft">
        Typeface
        <div className="flex gap-2"><Opt s={s} set={set} k="font" v="serif"><span className="font-serif">Serif</span></Opt><Opt s={s} set={set} k="font" v="sans">Sans</Opt></div>
      </div>
      <div className="space-y-2 text-sm text-ink-soft">
        Page
        <div className="flex gap-2"><Opt s={s} set={set} k="tone" v="paper">Paper</Opt><Opt s={s} set={set} k="tone" v="sepia">Sepia</Opt><Opt s={s} set={set} k="tone" v="night">Night</Opt></div>
      </div>
      <label className="flex items-center justify-between text-sm text-ink-soft">
        Show other members’ highlights
        <input type="checkbox" checked={s.showOthers} onChange={(e) => set({ ...s, showOthers: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
      </label>
    </div>
  );
}

export default function Reader({ club: data, base }) {
  const { club, book, threads, highlights, me, canPost, addHighlight, addComment } = data;
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const contentRef = useRef(null);
  const coarse = useCoarsePointer();
  const isDesktop = useIsDesktop();

  const [settings, setSettingsState] = useState(loadReaderSettings);
  const setSettings = (s) => { setSettingsState(s); saveReaderSettings(s); };
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selection, setSelection] = useState(null); // { text, rect }
  const [activeId, setActiveId] = useState(params.get('thread'));
  const [focusReplyId, setFocusReplyId] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(!!params.get('thread') || params.get('panel') === 'discussion');
  const [currentChapter, setCurrentChapter] = useState(book.chapters[0]?.id);
  const [busy, setBusy] = useState(false);

  // Threads in reading order
  const ordered = useMemo(() => {
    const full = book.chapters.map((c) => c.content).join('\n\n');
    const pos = (t) => {
      const p = full.indexOf((t.highlight.text || '').split(/\n+/)[0]);
      return p < 0 ? Number.MAX_SAFE_INTEGER : p;
    };
    return [...threads].sort((a, b) => pos(a) - pos(b));
  }, [threads, book]);

  const visibleHighlights = useMemo(
    () => (settings.showOthers ? highlights : highlights.filter((h) => h.userId === me?.uid)),
    [highlights, settings.showOthers, me],
  );

  // ── Jump to ?thread= or #ch- on load ─────────────────────────
  useEffect(() => {
    const id = params.get('thread');
    const hash = location.hash;
    requestAnimationFrame(() => {
      if (id) {
        document.querySelector(`mark[data-hid="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center' });
        document.getElementById(`thread-${id}`)?.scrollIntoView({ block: 'nearest' });
      } else if (hash) {
        document.getElementById(hash.slice(1))?.scrollIntoView();
      }
    });
    // only on first render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Track current chapter for the selector + "continue reading" ──
  // The current chapter is the last heading that has scrolled past the toolbar.
  useEffect(() => {
    let frame = 0;
    let last = null;
    const measure = () => {
      frame = 0;
      const heads = contentRef.current?.querySelectorAll('[data-chapter]') || [];
      let id = heads[0]?.getAttribute('data-chapter');
      for (const h of heads) if (h.getBoundingClientRect().top < 140) id = h.getAttribute('data-chapter');
      if (id && id !== last) {
        last = id;
        setCurrentChapter(id);
        saveProgress(club.roomId, id);
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
    window.addEventListener('scroll', onScroll, { passive: true });
    const t = setTimeout(measure, 300);
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(t);
    };
  }, [book, club.roomId]);

  // ── Text selection → highlight toolbar ───────────────────────
  useEffect(() => {
    let t;
    const onChange = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const sel = window.getSelection();
        const text = sel?.toString().trim();
        if (!sel || !text || sel.rangeCount === 0 || !contentRef.current?.contains(sel.anchorNode)) {
          setSelection(null);
          return;
        }
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        setSelection({ text, rect });
      }, 120);
    };
    document.addEventListener('selectionchange', onChange);
    return () => {
      clearTimeout(t);
      document.removeEventListener('selectionchange', onChange);
    };
  }, []);

  const openThread = useCallback(
    (id, { focusReply = false } = {}) => {
      setActiveId(id);
      setFocusReplyId(focusReply ? id : null);
      setSheetOpen(true);
      const next = new URLSearchParams(params);
      next.set('thread', id);
      next.delete('panel');
      setParams(next, { replace: true });
      setTimeout(() => document.getElementById(`thread-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
    },
    [params, setParams],
  );

  const makeHighlight = async (withComment) => {
    if (!selection) return;
    if (selection.text.length > MAX_HIGHLIGHT) {
      toast.error('That selection is long. Try a sentence or a short paragraph.');
      return;
    }
    setBusy(true);
    try {
      const h = await addHighlight(selection.text);
      window.getSelection()?.removeAllRanges();
      setSelection(null);
      if (withComment) openThread(h.id, { focusReply: true });
      else toast.success(club.isSample ? 'Highlighted (only in this tab)' : 'Highlighted');
    } catch (err) {
      toast.error(err?.code === 'PERMISSION_DENIED' ? 'You don’t have permission to highlight in this club.' : 'Couldn’t save the highlight. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const readStyle = {
    fontSize: settings.fontSize,
    lineHeight: settings.lineHeight,
    background: 'var(--read-bg)',
    color: 'var(--read-ink)',
  };

  const chapterLabel = (h) => chapterOf(book, h)?.title;
  const discussionCount = ordered.length;

  const panel = (
    <div className="space-y-4">
      {ordered.length ? (
        ordered.map((t) => (
          <Thread
            key={t.highlight.id}
            thread={t}
            chapterLabel={chapterLabel(t.highlight)}
            active={t.highlight.id === activeId}
            canPost={canPost}
            autoFocus={t.highlight.id === focusReplyId}
            onReply={addComment}
          />
        ))
      ) : (
        <EmptyState title="No threads yet">
          {coarse ? 'Press and hold' : 'Select'} any passage in the book, then choose <strong>Discuss</strong> to start the first thread.
        </EmptyState>
      )}
    </div>
  );

  return (
    <div className={`min-h-dvh tone-${settings.tone}`}>
      {/* ── Reader toolbar ─────────────────────────────────── */}
      <div className="sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <Link to={base} className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-sm text-ink-soft hover:bg-sunk hover:text-ink" aria-label="Back to club">
            <FiArrowLeft aria-hidden="true" /> <span className="hidden sm:inline">Club</span>
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-[1.05rem] leading-tight">{club.bookTitle}</p>
            {club.isSample && <p className="text-[11px] leading-tight text-ink-faint">Sample · not saved</p>}
          </div>
          <label className="sr-only" htmlFor="chapter-select">Jump to chapter</label>
          <select
            id="chapter-select"
            value={currentChapter}
            onChange={(e) => {
              document.getElementById(`ch-${e.target.value}`)?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="max-w-[9.5rem] truncate rounded-full border border-rule bg-raised px-3 py-1.5 text-sm text-ink sm:max-w-[14rem]"
          >
            {book.chapters.map((c, i) => (
              <option key={c.id} value={c.id}>{i + 1}. {c.title}</option>
            ))}
          </select>
          <div className="relative">
            <button type="button" onClick={() => setSettingsOpen((o) => !o)} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-sunk hover:text-ink" aria-label="Reading settings" aria-expanded={settingsOpen}>
              <FiType />
            </button>
            {settingsOpen && <Settings s={settings} set={setSettings} onClose={() => setSettingsOpen(false)} />}
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 px-0 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* ── Book text ─────────────────────────────────────── */}
        <article
          ref={contentRef}
          className={`mx-auto w-full max-w-[42rem] px-5 pt-10 pb-40 sm:rounded-b-2xl sm:px-12 lg:pb-24 ${settings.font === 'serif' ? 'font-serif' : 'font-sans'}`}
          style={readStyle}
          aria-label={`${club.bookTitle} text`}
        >
          <header className="mb-14 text-center">
            <h1 className="font-serif text-3xl leading-tight sm:text-4xl">{book.title}</h1>
            <p className="mt-2 font-serif text-lg italic opacity-70">{book.author}</p>
          </header>
          {book.chapters.map((ch, i) => (
            <section key={ch.id} className="mb-16">
              <h2 id={`ch-${ch.id}`} data-chapter={ch.id} className="mb-8 scroll-mt-20 text-center font-serif">
                <span className="block text-xs font-sans uppercase tracking-[0.2em] opacity-60">Chapter {i + 1}</span>
                <span className="mt-2 block text-[1.6em] leading-tight">{ch.title}</span>
              </h2>
              {ch.content.split('\n\n').map((para, pi) => (
                <p key={pi} className="mb-[1em] text-pretty hyphens-auto">
                  {segmentParagraph(para, visibleHighlights).map((seg, si) =>
                    seg.highlight ? (
                      <mark
                        key={si}
                        className="hl"
                        data-hid={seg.highlight.id}
                        data-active={seg.highlight.id === activeId}
                        style={{ background: markColor(seg.highlight.userId) }}
                        onClick={() => openThread(seg.highlight.id)}
                        title={`${seg.highlight.userName || 'Reader'} highlighted this`}
                      >
                        {seg.text}
                      </mark>
                    ) : (
                      <span key={si}>{seg.text}</span>
                    ),
                  )}
                </p>
              ))}
            </section>
          ))}
          <p className="pt-6 text-center text-sm opacity-60">End of the text in this club.</p>
        </article>

        {/* ── Discussion (desktop column) ───────────────────── */}
        {isDesktop && (
          <aside className="sticky top-14 h-[calc(100dvh-3.5rem)] overflow-y-auto py-8 pr-1" aria-label="Discussion">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-serif text-2xl">Discussion</h2>
              <span className="text-sm text-ink-faint">{discussionCount} {discussionCount === 1 ? 'thread' : 'threads'}</span>
            </div>
            {panel}
          </aside>
        )}
      </div>

      {/* ── Mobile: discussion button + bottom sheet ───────── */}
      {!isDesktop && (
        <>
          {!selection && (
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-paper/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
              <button type="button" onClick={() => setSheetOpen(true)} className="btn-primary w-full py-3 text-[0.95rem]">
                <FiMessageCircle aria-hidden="true" /> Discussion · {discussionCount}
              </button>
            </div>
          )}
          {sheetOpen && (
            <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Discussion">
              <button type="button" className="absolute inset-0 bg-black/35" aria-label="Close discussion" onClick={() => setSheetOpen(false)} />
              <div className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-3xl bg-paper shadow-card">
                <div className="flex items-center justify-between border-b border-rule px-5 py-4">
                  <h2 className="font-serif text-xl">Discussion <span className="text-sm font-sans text-ink-faint">· {discussionCount}</span></h2>
                  <button type="button" onClick={() => setSheetOpen(false)} className="rounded-full p-2 text-ink-soft hover:bg-sunk" aria-label="Close discussion"><FiX /></button>
                </div>
                <div className="overflow-y-auto px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{panel}</div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Selection actions ─────────────────────────────── */}
      {selection && canPost && (
        <div
          className={
            coarse || !isDesktop
              ? 'fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-raised px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-card'
              : 'fixed z-40 -translate-x-1/2 -translate-y-full'
          }
          style={coarse || !isDesktop ? undefined : { left: selection.rect.left + selection.rect.width / 2, top: Math.max(selection.rect.top - 10, 64) }}
          onMouseDown={(e) => e.preventDefault()}
        >
          <div className={coarse || !isDesktop ? 'flex gap-2' : 'flex gap-1 rounded-full border border-rule bg-raised p-1 shadow-card'}>
            <button type="button" disabled={busy} onClick={() => makeHighlight(false)} className={`btn-quiet ${coarse || !isDesktop ? 'flex-1 py-3' : 'border-0 py-2'}`}>
              <span className="h-3 w-3 rounded-sm" style={{ background: markColor(me?.uid) }} aria-hidden="true" /> Highlight
            </button>
            <button type="button" disabled={busy} onClick={() => makeHighlight(true)} className={`btn-primary ${coarse || !isDesktop ? 'flex-1 py-3' : 'py-2'}`}>
              <FiEdit3 aria-hidden="true" /> Discuss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
