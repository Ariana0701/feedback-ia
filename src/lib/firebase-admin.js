
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const firebaseConfig = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim(),
};

const app =
  getApps().length === 0
    ? initializeApp({
        credential: cert(firebaseConfig),
      })
    : getApps()[0];

const db = getFirestore(app);

export { db };
