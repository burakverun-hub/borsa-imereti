import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyA1fzAOLI0oE7jSI5y5Z4ajhFQf36IUpCM",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "bimeborsazumrutistan.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "bimeborsazumrutistan",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "bimeborsazumrutistan.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "969795729978",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:969795729978:web:ade429ef78847b79201303",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-XSMBD4LHKZ",
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://bimeborsazumrutistan-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);
export const database = getDatabase(app);
