import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "roamly-683e9.firebaseapp.com",
  projectId: "roamly-683e9",
  storageBucket: "roamly-683e9.firebasestorage.app",
  messagingSenderId: "442135354233",
  appId: "1:442135354233:web:2e8c15db7557de5ab42da8",
  measurementId: "G-SPB5WP7RX9",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const provider = new GoogleAuthProvider();

export { auth, provider };
