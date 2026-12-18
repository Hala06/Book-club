import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import SampleBanner from '../components/SampleBanner';
import { ClubSkeleton, ErrorState, SlowNotice } from '../components/States';
import { useAuth } from '../context/useAuth';
import { useFirebaseClub, useSampleClub } from '../data/useClub';
import ClubHome from './ClubHome';
import Reader from './Reader';

function Screen({ club, view, base }) {
  useEffect(() => {
    if (club.club?.bookTitle) document.title = `${club.club.bookTitle} · ${club.club.isSample ? 'Sample club' : 'Book Club'}`;
  }, [club.club?.bookTitle, club.club?.isSample]);

  if (view === 'read') return <Reader club={club} base={base} />;
  return <ClubHome club={club} base={base} />;
}

export function SampleClubRoute({ view }) {
  const club = useSampleClub();
  return (
    <>
      {view !== 'read' && <AppHeader />}
      <SampleBanner />
      <Screen club={club} view={view} base="/sample" />
    </>
  );
}

export function LiveClubRoute({ view }) {
  const { roomId } = useParams();
  const { currentUser } = useAuth();
  const club = useFirebaseClub(roomId, currentUser);
  const base = `/room/${roomId}`;

  let body;
  if (club.status === 'loading' || club.status === 'slow') {
    body = (
      <>
        {club.status === 'slow' && <SlowNotice onRetry={club.retry} />}
        <ClubSkeleton />
      </>
    );
  } else if (club.status === 'not-found') {
    body = (
      <ErrorState title={`No club with code ${roomId}`} back={{ to: '/dashboard', label: 'Your clubs' }}>
        Check the code or invite link. Codes are six characters, like <span className="font-mono">K7Q2XA</span>.
      </ErrorState>
    );
  } else if (club.status === 'error') {
    const denied = club.error?.code === 'PERMISSION_DENIED' || /permission/i.test(club.error?.message || '');
    body = (
      <ErrorState title={denied ? 'You can’t open this club' : 'We couldn’t load this club'} onRetry={club.retry} back={{ to: '/dashboard', label: 'Your clubs' }}>
        {denied ? 'Your account doesn’t have access to this room.' : 'The connection to the database failed. Check your internet connection and try again.'}
      </ErrorState>
    );
  } else if (!club.book) {
    body = (
      <ErrorState title="This club’s book is missing" back={{ to: '/dashboard', label: 'Your clubs' }}>
        The room exists, but its book text couldn’t be found.
      </ErrorState>
    );
  } else {
    return (
      <>
        {view !== 'read' && <AppHeader />}
        <Screen club={club} view={view} base={base} />
      </>
    );
  }
  return (
    <>
      <AppHeader />
      {body}
    </>
  );
}
