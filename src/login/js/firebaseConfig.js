// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyC5mUQXJWbS2Iie3kKTR1rN22YzArnhb8s",
  authDomain: "cerebro-48f6e.firebaseapp.com",
  projectId: "cerebro-48f6e",
  storageBucket: "cerebro-48f6e.appspot.com",
  messagingSenderId: "524293393333",
  appId: "1:524293393333:web:711a38632c744cbdc067fc",
  measurementId: "G-J8BQEBVXXS"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);  
const analytics = getAnalytics(app);

export { auth };