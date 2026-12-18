import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import AppHeader from '../components/AppHeader';
import { useAuth } from '../context/useAuth';
import { signInWithEmail, signInWithGoogle, signUpWithEmail } from '../firebase';

// Only allow in-app redirects after sign-in.
function safeNext(raw) {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/dashboard';
  return raw;
}

const MESSAGES = {
  'auth/invalid-credential': 'That email and password don’t match an account.',
  'auth/wrong-password': 'That email and password don’t match an account.',
  'auth/user-not-found': 'No account uses that email. Create one below.',
  'auth/email-already-in-use': 'An account already uses that email. Sign in instead.',
  'auth/weak-password': 'Use at least 6 characters for your password.',
  'auth/invalid-email': 'That email address doesn’t look right.',
  'auth/popup-closed-by-user': 'The Google window was closed before signing in.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
  'auth/network-request-failed': 'Couldn’t reach the server. Check your connection.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
};

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function SignIn() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [mode, setMode] = useState('signin');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (currentUser && !busy) return <Navigate to={next} replace />;

  const fail = (err) => setError(MESSAGES[err?.code] || 'Something went wrong. Please try again.');

  const google = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle();
      toast.success('Signed in');
      navigate(next, { replace: true });
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signup') await signUpWithEmail(form.email, form.password, form.name.trim());
      else await signInWithEmail(form.email, form.password);
      toast.success(mode === 'signup' ? 'Account created' : 'Signed in');
      navigate(next, { replace: true });
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const signup = mode === 'signup';
  const invite = next.startsWith('/room/');

  return (
    <>
      <AppHeader />
      <main className="mx-auto flex max-w-md flex-col px-4 py-12 sm:py-20">
        <h1 className="font-serif text-4xl tracking-tight">{signup ? 'Create your account' : 'Sign in'}</h1>
        <p className="mt-3 text-ink-soft">
          {invite
            ? 'Sign in to open the club you were invited to.'
            : signup
              ? 'Start a club, invite friends, and read together.'
              : 'Welcome back. Your clubs are waiting.'}
        </p>

        <button type="button" onClick={google} disabled={busy} className="btn-quiet mt-8 w-full py-3 text-[0.95rem]">
          <GoogleMark /> Continue with Google
        </button>

        <div className="my-6 flex items-center gap-3 text-xs text-ink-faint">
          <span className="h-px flex-1 bg-rule" /> or with email <span className="h-px flex-1 bg-rule" />
        </div>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {signup && (
            <label className="block text-sm font-medium">
              Your name
              <input
                className="field mt-1.5"
                autoComplete="name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="How friends will see you"
              />
            </label>
          )}
          <label className="block text-sm font-medium">
            Email
            <input
              className="field mt-1.5"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input
              className="field mt-1.5"
              type="password"
              autoComplete={signup ? 'new-password' : 'current-password'}
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>
          {error && (
            <p className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="btn-primary w-full py-3 text-[0.95rem]"
            disabled={busy || !form.email || !form.password || (signup && !form.name.trim())}
          >
            {busy ? 'One moment…' : signup ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-soft">
          {signup ? 'Already have an account?' : 'New here?'}{' '}
          <button type="button" className="btn-text" onClick={() => { setMode(signup ? 'signin' : 'signup'); setError(null); }}>
            {signup ? 'Sign in' : 'Create an account'}
          </button>
        </p>
        <p className="mt-10 text-center text-sm text-ink-faint">
          Just looking? <Link to="/sample" className="btn-text">Browse the sample club</Link>
        </p>
      </main>
    </>
  );
}
