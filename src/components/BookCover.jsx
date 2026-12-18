import { useState } from 'react';

// Cover art with a designed fallback. Covers in /public/covers are
// public-domain scans (see public/covers/CREDITS.md). Any book without
// one, or whose image fails to load, gets a typographic cover instead.
const PALETTES = [
  ['#2f4a3a', '#efe6d2'],
  ['#6b2d2a', '#f3e3cf'],
  ['#28374f', '#e9e2d0'],
  ['#5a4a2a', '#f4ead4'],
  ['#3e2f4f', '#ece2f0'],
];

function pick(seed = '') {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 33 + seed.charCodeAt(i)) >>> 0;
  return PALETTES[h % PALETTES.length];
}

const LEGACY_PLACEHOLDER = '/books.png';

export default function BookCover({ book, title, author, src, className = '', size = 'md' }) {
  const t = title || book?.title || 'Untitled';
  const a = author || book?.author || '';
  const url = src ?? (book?.coverImage && book.coverImage !== LEGACY_PLACEHOLDER ? book.coverImage : null);
  const [failed, setFailed] = useState(false);
  const [bg, fg] = pick(t);
  const titleSize = { sm: 'text-[11px]', md: 'text-lg', lg: 'text-2xl sm:text-3xl' }[size];

  return (
    <div
      className={`relative aspect-[2/3] overflow-hidden rounded-[3px] shadow-cover ${className}`}
      style={{ background: bg }}
    >
      {url && !failed ? (
        <img
          src={url}
          alt={`Cover of ${t}`}
          className="h-full w-full object-cover"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex h-full flex-col justify-between p-[9%]" style={{ color: fg }} role="img" aria-label={`Cover of ${t}`}>
          <div className="h-px w-1/3" style={{ background: fg, opacity: 0.6 }} />
          <div>
            <div className={`font-serif leading-[1.1] ${titleSize}`}>{t}</div>
            {a && size !== 'sm' && <div className="mt-2 text-[0.7rem] uppercase tracking-[0.16em] opacity-80">{a}</div>}
          </div>
          <div className="h-px w-1/3 self-end" style={{ background: fg, opacity: 0.6 }} />
        </div>
      )}
      {/* subtle spine shading so every cover reads as a book */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[6%] bg-gradient-to-r from-black/25 to-transparent" />
    </div>
  );
}
