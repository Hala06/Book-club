// Firebase setup: Auth (Google + email/password) and Realtime Database.
// Data model is unchanged from the original app:
//   rooms/{code}            room + bookData + participants
//   rooms/{code}/presence   who has the room open
//   rooms/{code}/highlights highlighted passages
//   rooms/{code}/comments   discussion, each comment points at a highlightId
//   users/{uid}/rooms       a user's club list

import { initializeApp } from 'firebase/app';
import {
  getAuth,
  connectAuthEmulator,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  getDatabase,
  connectDatabaseEmulator,
  ref,
  set,
  get,
  onValue,
  push,
  update,
  remove,
  onDisconnect,
  serverTimestamp,
} from 'firebase/database';

const env = import.meta.env;

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
  databaseURL: env.VITE_FIREBASE_DATABASE_URL,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);

export const usingEmulators = env.VITE_USE_EMULATORS === 'true';
if (usingEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectDatabaseEmulator(db, '127.0.0.1', 9000);
}

const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = async () => (await signInWithPopup(auth, googleProvider)).user;

export const logOut = () => signOut(auth);

export const signUpWithEmail = async (email, password, displayName) => {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName });
  return user;
};

export const signInWithEmail = async (email, password) =>
  (await signInWithEmailAndPassword(auth, email, password)).user;

export { ref, set, get, onValue, push, update, remove, onDisconnect, serverTimestamp };
