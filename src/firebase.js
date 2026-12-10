
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";


const firebaseConfig = {
  apiKey: "AIzaSyB32woDfKC3YgoxfiZzM-Vp91-gPSr0_H0",
  authDomain: "little-voices-43c50.firebaseapp.com",
  projectId: "little-voices-43c50",
  storageBucket: "little-voices-43c50.firebasestorage.app",
  messagingSenderId: "405902672441",
  appId: "1:405902672441:web:72630919a0d028d84e83e8"
};


const app = initializeApp(firebaseConfig);


export const auth = getAuth(app);


export const db = getFirestore(app);
