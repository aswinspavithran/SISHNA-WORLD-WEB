"use client";
// Firebase web config (public by design — data protection comes from Firestore rules).
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

export const firebaseConfig = {
  apiKey: "AIzaSyBiQDHJL16dSSyPQurlZ2PWvKGolam2DH8",
  authDomain: "sishna-world.firebaseapp.com",
  projectId: "sishna-world",
  storageBucket: "sishna-world.firebasestorage.app",
  messagingSenderId: "583659510398",
  appId: "1:583659510398:web:2a3e64e9117b21a388162f",
};

let app: FirebaseApp | null = null;
export function fbApp(): FirebaseApp {
  if (!app) app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return app;
}
export function fbAuth(): Auth {
  return getAuth(fbApp());
}
export function fbDb(): Firestore {
  return getFirestore(fbApp());
}
