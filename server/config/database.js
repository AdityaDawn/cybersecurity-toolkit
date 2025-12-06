import admin from 'firebase-admin';
import { fileURLToPath } from 'url';
import { dirname, join, isAbsolute } from 'path';
import { readFileSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let db;
let auth;

// Initialize Firebase Admin
export async function initializeDatabase() {
  try {
    // Initialize Firebase Admin if not already initialized
    if (!admin.apps.length) {
      // Check if using service account file or environment variables
      if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
        // Parse the service account from environment variable (JSON string)
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount)
        });
      } else if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
        // Load from file path (resolve relative to server directory or use absolute path)
        let serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
        
        // If it's a relative path starting with ./, resolve it relative to server directory
        if (serviceAccountPath.startsWith('./') || serviceAccountPath.startsWith('../')) {
          // __dirname is server/config/, so go up one level to server/
          serviceAccountPath = join(__dirname, '..', serviceAccountPath.replace(/^\.\//, ''));
        } else if (!isAbsolute(serviceAccountPath)) {
          // If it's a relative path without ./, resolve from server directory
          serviceAccountPath = join(__dirname, '..', serviceAccountPath);
        }
        
        console.log('Loading Firebase service account from:', serviceAccountPath);
        try {
          const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
          admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
          });
        } catch (fileError) {
          console.error('Failed to load service account from:', serviceAccountPath);
          throw new Error(`Failed to load Firebase service account from ${serviceAccountPath}: ${fileError.message}`);
        }
      } else {
        // Try to load from default location (server directory)
        const defaultPath = join(__dirname, '..', 'firebase-service-account.json');
        try {
          const serviceAccount = JSON.parse(readFileSync(defaultPath, 'utf8'));
          admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
          });
        } catch (error) {
          // Try server directory
          const serverPath = join(__dirname, 'firebase-service-account.json');
          try {
            const serviceAccount = JSON.parse(readFileSync(serverPath, 'utf8'));
            admin.initializeApp({
              credential: admin.credential.cert(serviceAccount)
            });
          } catch (err) {
            throw new Error('Firebase service account not found. Please set FIREBASE_SERVICE_ACCOUNT_KEY or FIREBASE_SERVICE_ACCOUNT_PATH environment variable, or place firebase-service-account.json in the server or root directory.');
          }
        }
      }
    }

    // Get Firestore database
    db = admin.firestore();
    auth = admin.auth();

    console.log('Firebase initialized successfully');
    console.log('Firestore database connected');
  } catch (error) {
    console.error('Firebase initialization error:', error);
    throw error;
  }
}

// Get Firestore instance
export function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

// Get Auth instance
export function getAuth() {
  if (!auth) {
    throw new Error('Auth not initialized. Call initializeDatabase() first.');
  }
  return auth;
}

// Helper functions for Firestore operations

// Get a document
export async function getDoc(collection, docId) {
  const docRef = db.collection(collection).doc(docId);
  const doc = await docRef.get();
  if (!doc.exists) {
    return null;
  }
  return { id: doc.id, ...doc.data() };
}

// Get documents by query
export async function getDocs(collection, queryFn = null) {
  let query = db.collection(collection);
  if (queryFn) {
    query = queryFn(query);
  }
  const snapshot = await query.get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

// Create a document
export async function createDoc(collection, data, docId = null) {
  const collectionRef = db.collection(collection);
  if (docId) {
    await collectionRef.doc(docId).set(data);
    return { id: docId, ...data };
  } else {
    const docRef = await collectionRef.add(data);
    return { id: docRef.id, ...data };
  }
}

// Update a document
export async function updateDoc(collection, docId, data) {
  const docRef = db.collection(collection).doc(docId);
  await docRef.update(data);
  return { id: docId, ...data };
}

// Delete a document
export async function deleteDoc(collection, docId) {
  await db.collection(collection).doc(docId).delete();
}

// Clean up expired verification codes
export async function cleanupExpiredCodes() {
  try {
    const now = admin.firestore.Timestamp.now();
    const snapshot = await db.collection('verification_codes')
      .where('expires_at', '<', now)
      .get();
    
    const batch = db.batch();
    snapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
    return snapshot.size;
  } catch (error) {
    console.error('Error cleaning up expired codes:', error);
    return 0;
  }
}

export default {
  getDb,
  getAuth,
  getDoc,
  getDocs,
  createDoc,
  updateDoc,
  deleteDoc
};
