
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB32woDfKC3YgoxfiZzM-Vp91-gPSr0_H0",
  authDomain: "little-voices-43c50.firebaseapp.com",
  projectId: "little-voices-43c50",
  storageBucket: "little-voices-43c50.firebasestorage.app",
  messagingSenderId: "405902672441",
  appId: "1:405902672441:web:72630919a0d028d84e83e8"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication
export const auth = getAuth(app);

// Initialize Firestore Database
export const db = getFirestore(app);
