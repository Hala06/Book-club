// Helpers for drawing highlights inside the reading text.

const MARKS = ['var(--mark-1)', 'var(--mark-2)', 'var(--mark-3)', 'var(--mark-4)', 'var(--mark-5)'];

// Same reader → same colour, on every device, without storing anything new.
export function markColor(userId = '') {
  let h = 0;
  for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) >>> 0;
  return MARKS[h % MARKS.length];
}

// Highlights are stored as plain text (original data model). A highlight
// that spans paragraphs is split so each paragraph can mark its own part.
function pieces(text) {
  return text.split(/\n+/).map((s) => s.trim()).filter((s) => s.length > 2);
}

/**
 * Split one paragraph into plain and highlighted runs.
 * Overlapping highlights keep the earliest one, so text is never duplicated.
 */
export function segmentParagraph(paragraph, highlights) {
  const ranges = [];
  for (const h of highlights) {
    for (const piece of pieces(h.text || '')) {
      const start = paragraph.indexOf(piece);
      if (start < 0) continue;
      const end = start + piece.length;
      if (ranges.some((r) => start < r.end && end > r.start)) continue;
      ranges.push({ start, end, highlight: h });
    }
  }
  if (!ranges.length) return [{ text: paragraph }];
  ranges.sort((a, b) => a.start - b.start);
  const out = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start > cursor) out.push({ text: paragraph.slice(cursor, r.start) });
    out.push({ text: paragraph.slice(r.start, r.end), highlight: r.highlight });
    cursor = r.end;
  }
  if (cursor < paragraph.length) out.push({ text: paragraph.slice(cursor) });
  return out;
}

// Which chapter a highlight belongs to (first chapter containing its text).
export function chapterOf(book, highlight) {
  const first = pieces(highlight.text || '')[0];
  if (!first || !book) return null;
  return book.chapters.find((c) => c.content.includes(first)) || null;
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function timeAgo(ts) {
  if (!ts) return '';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d > 300 ? 'numeric' : undefined });
}
