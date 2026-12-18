import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { logOut } from '../firebase';
import ThemeToggle from './ThemeToggle';

export function Logo() {
  return (
    <Link to="/" className="inline-flex items-center gap-2 font-serif text-xl tracking-tight text-ink">
      <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="var(--accent)" />
        <path d="M8 9.5c3-.9 5.7-.6 8 1v13c-2.3-1.6-5-1.9-8-1zM24 9.5c-3-.9-5.7-.6-8 1v13c2.3-1.6 5-1.9 8-1z" fill="var(--accent-ink)" />
      </svg>
      Book Club
    </Link>
  );
}

export default function AppHeader({ children }) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-30 border-b border-rule/70 bg-paper/90 backdrop-blur supports-[backdrop-filter]:bg-paper/75">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Logo />
        <div className="min-w-0 flex-1">{children}</div>
        <nav className="flex items-center gap-1 text-sm">
          {currentUser ? (
            <>
              <Link to="/dashboard" className="rounded-full px-3 py-1.5 text-ink-soft hover:bg-sunk hover:text-ink">
                Your clubs
              </Link>
              <button
                type="button"
                className="hidden rounded-full px-3 py-1.5 text-ink-soft hover:bg-sunk hover:text-ink sm:inline-flex"
                onClick={async () => {
                  await logOut();
                  navigate('/');
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <Link to="/signin" className="rounded-full px-3 py-1.5 text-ink-soft hover:bg-sunk hover:text-ink">
              Sign in
            </Link>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
