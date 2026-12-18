import { Link } from 'react-router-dom';

export default function SampleBanner() {
  return (
    <div className="border-b border-rule bg-accent-soft text-[13px] text-ink">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 sm:px-6">
        <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-accent-ink">Sample</span>
        <span className="text-ink-soft">
          Demo club with made-up members and comments. Anything you post here stays in this tab and isn't saved.
        </span>
        <Link to="/signin?next=/dashboard" className="btn-text ml-auto">
          Start a real club →
        </Link>
      </div>
    </div>
  );
}
