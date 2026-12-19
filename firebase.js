
import { initializeApp, getApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* =========================================
   FIREBASE CONFIGURATION
   School Management System
========================================= */

const firebaseConfig = {
  apiKey: "AIzaSyDeNZfK7CgCr2i0da0LH_LHCrofkbwEMG0",
  authDomain: "school-management-51c8b.firebaseapp.com",
  projectId: "school-management-51c8b",
  storageBucket: "school-management-51c8b.firebasestorage.app",
  messagingSenderId: "746331086396",
  appId: "1:746331086396:web:4c439362aff9a988812d39"
};

/* =========================================
   INITIALIZE FIREBASE
========================================= */

const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

/* =========================================
   FIREBASE AUTHENTICATION
========================================= */

export const auth = getAuth(app);
export const authReady = new Promise((resolve, reject) => {
  const unsubscribe = onAuthStateChanged(
    auth,
    user => {
      unsubscribe();
      resolve(user);
    },
    error => reject(error)
  );
});

/* =========================================
   FIRESTORE DATABASE
========================================= */

export const db = getFirestore(app);
