
import "server-only";

import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

let db;

export function obterFirestore() {
  if (db) {
    return db;
  }

  const firebaseConfig = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY
      ?.replace(/\\n/g, "\n")
      .trim(),
  };

  if (
    !firebaseConfig.projectId ||
    !firebaseConfig.clientEmail ||
    !firebaseConfig.privateKey
  ) {
    throw new Error(
      "As credenciais do Firebase Admin não foram configuradas."
    );
  }

  const app =
    getApps().length === 0
      ? initializeApp({
          credential: cert(firebaseConfig),
        })
      : getApps()[0];

  db = getFirestore(app);

  return db;
}
