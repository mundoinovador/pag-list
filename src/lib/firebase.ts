import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA1xj--RiCMgOOM6rEdBbenGoyXdqQdpbc",
  authDomain: "pag-list.firebaseapp.com",
  projectId: "pag-list",
  storageBucket: "pag-list.firebasestorage.app",
  messagingSenderId: "776349643050",
  appId: "1:776349643050:web:4ecb2c529e05f973c2ae53",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
