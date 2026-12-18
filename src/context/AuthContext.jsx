import { useEffect, useState } from 'react';
import { AuthContext } from './contexts';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase';


export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(auth.currentUser);
  const [loading, setLoading] = useState(true);

  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        setCurrentUser(user);
        setLoading(false);
      }),
    [],
  );

  return (
    <AuthContext.Provider value={{ currentUser, loading }}>{children}</AuthContext.Provider>
  );
}
