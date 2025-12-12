import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth";

// KONFIGURASI FIREBASE BENAR
const firebaseConfig = {
  apiKey: "AIzaSyDigaqYVLqNwsvRVUYTswRuh3B2bw4FoSg",
  authDomain: "fasum-air-dpr-tahap-5.firebaseapp.com",
  databaseURL: "https://fasum-air-dpr-tahap-5-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "fasum-air-dpr-tahap-5",
  storageBucket: "fasum-air-dpr-tahap-5.appspot.com", // ✔ PERBAIKAN PALING PENTING
  messagingSenderId: "100222818030",
  appId: "1:100222818030:web:d5cfb383264dbbf00145ff",
  measurementId: "G-WSSPQ45RTS"
};

// INIT FIREBASE
const app = initializeApp(firebaseConfig);

// MODULE EKSPOR
export const analytics = getAnalytics(app);
export const database = getDatabase(app);
export const auth = getAuth(app);

export default app;
