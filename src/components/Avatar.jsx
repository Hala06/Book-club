import { useState } from 'react';
import { initials, markColor } from '../lib/marks';

export default function Avatar({ name, photoURL, uid, size = 32, online, className = '' }) {
  const [broken, setBroken] = useState(false);
  const style = { width: size, height: size, fontSize: size * 0.38 };
  return (
    <span className={`relative inline-flex shrink-0 ${className}`} title={name}>
      {photoURL && !broken ? (
        <img src={photoURL} alt="" style={style} className="rounded-full object-cover" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      ) : (
        <span style={{ ...style, background: markColor(uid || name) }} className="inline-flex items-center justify-center rounded-full font-medium text-ink" aria-hidden="true">
          {initials(name)}
        </span>
      )}
      {online && <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-raised bg-emerald-500" aria-label="reading now" />}
    </span>
  );
}
