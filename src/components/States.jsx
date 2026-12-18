import { Link } from 'react-router-dom';

export function ErrorState({ title, children, onRetry, back = { to: '/', label: 'Back to home' } }) {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center" role="alert">
      <p className="eyebrow mb-3">Something went wrong</p>
      <h1 className="font-serif text-3xl">{title}</h1>
      <div className="mt-3 text-ink-soft">{children}</div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {onRetry && (
          <button type="button" className="btn-primary" onClick={onRetry}>
            Try again
          </button>
        )}
        {back && (
          <Link className="btn-quiet" to={back.to}>
            {back.label}
          </Link>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-rule px-6 py-10 text-center">
      <p className="font-serif text-xl">{title}</p>
      <div className="mx-auto mt-2 max-w-sm text-sm text-ink-soft">{children}</div>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ClubSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16" aria-busy="true" aria-label="Loading club">
      <div className="grid gap-8 sm:grid-cols-[200px_1fr] sm:gap-12">
        <div className="skeleton mx-auto aspect-[2/3] w-40 sm:w-full" />
        <div className="space-y-4 pt-2">
          <div className="skeleton h-3 w-28" />
          <div className="skeleton h-10 w-3/4" />
          <div className="skeleton h-5 w-40" />
          <div className="skeleton mt-8 h-11 w-44 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function SlowNotice({ onRetry }) {
  return (
    <div className="mx-auto max-w-md px-6 pt-4 text-center text-sm text-ink-soft" role="status">
      Still connecting to the club… check your connection.{' '}
      <button type="button" className="btn-text" onClick={onRetry}>
        Retry
      </button>
    </div>
  );
}
