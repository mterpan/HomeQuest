import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// We use environment variables for security and to avoid GitHub secret scanning warnings.
// These should be set in your deployment environment (e.g., GitHub Secrets, Vercel, etc.)
const envConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID
};

// For the AI Studio preview environment, we fall back to the config file if environment variables are not set.
// We use import.meta.glob to safely attempt to load the file without breaking the build if it's missing.
const localConfigs = import.meta.glob('../firebase-applet-config.json', { eager: true });
const localConfig = (localConfigs['../firebase-applet-config.json'] as any)?.default;

const finalConfig = envConfig.apiKey ? envConfig : (localConfig || {});

if (!finalConfig.apiKey) {
  console.warn("Firebase configuration not found in environment variables or config file.");
}

const app = initializeApp(finalConfig);
export const db = getFirestore(app, finalConfig.firestoreDatabaseId || finalConfig.projectId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);
export const logout = () => signOut(auth);
