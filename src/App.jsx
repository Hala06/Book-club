import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { ThemeProvider } from './context/ThemeProvider';
import Landing from './pages/Landing';
import { ClubSkeleton } from './components/States';

const SignIn = lazy(() => import('./pages/SignIn'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const SampleClubRoute = lazy(() => import('./pages/ClubRoutes').then((m) => ({ default: m.SampleClubRoute })));
const LiveClubRoute = lazy(() => import('./pages/ClubRoutes').then((m) => ({ default: m.LiveClubRoute })));

// Signed-out visitors are sent to sign in, then back to where they were going
// (so invite links survive the sign-in step).
function ProtectedRoute({ children }) {
  const { currentUser, loading } = useAuth();
  const location = useLocation();
  if (loading) return <ClubSkeleton />;
  if (!currentUser) {
    const next = encodeURIComponent(location.pathname + location.search + location.hash);
    return <Navigate to={`/signin?next=${next}`} replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Toaster
            position="bottom-center"
            toastOptions={{
              duration: 3000,
              style: { background: 'var(--ink)', color: 'var(--paper)', borderRadius: '999px', fontSize: '14px', padding: '8px 16px' },
            }}
          />
          <Suspense fallback={<ClubSkeleton />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/signin" element={<SignIn />} />
              <Route path="/sample" element={<SampleClubRoute view="home" />} />
              <Route path="/sample/read" element={<SampleClubRoute view="read" />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/room/:roomId" element={<ProtectedRoute><LiveClubRoute view="home" /></ProtectedRoute>} />
              <Route path="/room/:roomId/read" element={<ProtectedRoute><LiveClubRoute view="read" /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
