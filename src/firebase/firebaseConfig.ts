import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyC5mUQXJWbS2Iie3kKTR1rN22YzArnhb8s",
  authDomain: "cerebro-48f6e.firebaseapp.com",
  projectId: "cerebro-48f6e",
  storageBucket: "cerebro-48f6e.appspot.com",
  messagingSenderId: "524293393333",
  appId: "1:524293393333:web:711a38632c744cbdc067fc",
  measurementId: "G-J8BQEBVXXS"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
getAnalytics(app);