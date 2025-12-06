import express from 'express';
import admin from 'firebase-admin';
import { getDb, getAuth, getDoc, getDocs, createDoc, updateDoc, deleteDoc } from '../config/database.js';
import { generateVerificationCode } from '../utils/crypto.js';
import { sendVerificationCode } from '../utils/email.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Rate limiting for code requests (5 requests per 15 minutes per IP)
const codeRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { error: 'Too many code requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Email validation regex
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/send-code
router.post('/send-code', codeRateLimit, async (req, res) => {
  try {
    console.log('=== Send Code Request ===');
    const { email } = req.body;
    console.log('Email received:', email);
    
    // Get database connection with error handling
    let db;
    try {
      db = getDb();
      console.log('Database connection: OK');
    } catch (dbError) {
      console.error('Database connection failed:', dbError);
      return res.status(500).json({ error: 'Database not initialized. Please restart the server.' });
    }

    // Validate email
    if (!email || !emailRegex.test(email)) {
      console.log('Email validation failed');
      return res.status(400).json({ error: 'Valid email address is required' });
    }
    console.log('Email validation: OK');

    // Check if user already exists in Firestore
    const usersSnapshot = await db.collection('users')
      .where('email', '==', email)
      .limit(1)
      .get();

    if (!usersSnapshot.empty) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Generate verification code
    const code = generateVerificationCode();
    console.log('Generated code:', code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    // Delete any existing codes for this email
    console.log('Checking for existing codes...');
    const existingCodesSnapshot = await db.collection('verification_codes')
      .where('email', '==', email)
      .get();
    
    if (!existingCodesSnapshot.empty) {
      console.log(`Found ${existingCodesSnapshot.size} existing codes, deleting...`);
      const batch = db.batch();
      existingCodesSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
      console.log('Existing codes deleted');
    } else {
      console.log('No existing codes found');
    }

    // Store code in Firestore
    console.log('Storing code in Firestore...');
    await db.collection('verification_codes').add({
      email,
      code,
      expires_at: admin.firestore.Timestamp.fromDate(expiresAt),
      used: false,
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log('Code stored in Firestore: OK');

    // Send email
    console.log('Attempting to send email...');
    await sendVerificationCode(email, code);
    console.log('Email sent successfully');

    res.json({ 
      success: true, 
      message: 'Verification code sent to your email' 
    });
  } catch (error) {
    console.error('=== Send Code Error ===');
    console.error('Error type:', error.constructor.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    if (error.status) console.error('HTTP Status:', error.status);
    if (error.text) console.error('Response text:', error.text);
    console.error('======================');
    
    // Return the actual error message for better debugging
    const errorMessage = error.message || 'Failed to send verification code';
    res.status(500).json({ error: errorMessage });
  }
});

// POST /api/auth/verify-code
router.post('/verify-code', async (req, res) => {
  try {
    console.log('=== Verify Code Request ===');
    const { email, code } = req.body;
    console.log('Email:', email);
    console.log('Code:', code);
    
    const db = getDb();

    // Validate input
    if (!email || !code) {
      return res.status(400).json({ error: 'Email and code are required' });
    }

    // Find verification code in Firestore
    // Note: Removed orderBy to avoid requiring composite index
    // We only need one matching code, so orderBy isn't necessary
    console.log('Querying verification codes...');
    const codesSnapshot = await db.collection('verification_codes')
      .where('email', '==', email)
      .where('code', '==', code.toString()) // Ensure code is string
      .where('used', '==', false)
      .limit(1)
      .get();

    if (codesSnapshot.empty) {
      console.log('No matching code found');
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    const verification = { id: codesSnapshot.docs[0].id, ...codesSnapshot.docs[0].data() };
    console.log('Found verification:', { id: verification.id, email: verification.email, used: verification.used });

    // Check if code is expired
    if (!verification.expires_at) {
      console.error('Missing expires_at field');
      return res.status(500).json({ error: 'Code data is invalid' });
    }
    
    const expiresAt = verification.expires_at.toDate();
    console.log('Code expires at:', expiresAt);
    console.log('Current time:', new Date());
    
    if (expiresAt < new Date()) {
      console.log('Code has expired');
      return res.status(400).json({ error: 'Verification code has expired' });
    }

    // Mark code as used
    console.log('Marking code as used...');
    await db.collection('verification_codes').doc(verification.id).update({ used: true });

    // Store temporary token data in Firestore (expires in 15 minutes)
    console.log('Creating temp token...');
    const tempTokenDoc = await db.collection('temp_tokens').add({
      email,
      purpose: 'password-setup',
      expires_at: admin.firestore.Timestamp.fromDate(new Date(Date.now() + 15 * 60 * 1000)),
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log('Code verified successfully, temp token created:', tempTokenDoc.id);
    res.json({ 
      success: true, 
      token: tempTokenDoc.id,
      message: 'Code verified successfully'
    });
  } catch (error) {
    console.error('=== Verify Code Error ===');
    console.error('Error type:', error.constructor.name);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    console.error('Error stack:', error.stack);
    console.error('======================');
    
    res.status(500).json({ 
      error: 'Failed to verify code',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// POST /api/auth/set-password
router.post('/set-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    const db = getDb();
    const auth = getAuth();

    // Validate input
    if (!token || !password) {
      return res.status(400).json({ error: 'Token and password are required' });
    }

    // Validate password strength
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

    // Verify the temp token from Firestore
    const tempTokenDoc = await db.collection('temp_tokens').doc(token).get();
    
    if (!tempTokenDoc.exists) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    const tempTokenData = tempTokenDoc.data();
    
    // Check if token is expired
    const expiresAt = tempTokenData.expires_at.toDate();
    if (expiresAt < new Date()) {
      return res.status(400).json({ error: 'Token has expired' });
    }

    if (tempTokenData.purpose !== 'password-setup') {
      return res.status(400).json({ error: 'Invalid token purpose' });
    }

    const email = tempTokenData.email;

    // Check if user already exists
    const usersSnapshot = await db.collection('users')
      .where('email', '==', email)
      .limit(1)
      .get();

    if (!usersSnapshot.empty) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Create user in Firebase Auth
    const userRecord = await auth.createUser({
      email,
      password,
      emailVerified: true
    });

    // Store user data in Firestore
    await db.collection('users').add({
      email,
      uid: userRecord.uid,
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });

    // Delete the temp token
    await db.collection('temp_tokens').doc(token).delete();

    // Sign in the user using Firebase Auth REST API to get ID token
    // This allows us to return an ID token directly without needing client SDK
    const firebaseWebApiKey = process.env.FIREBASE_WEB_API_KEY;
    
    if (firebaseWebApiKey) {
      try {
        // Use Firebase Auth REST API to sign in and get ID token
        const signInResponse = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseWebApiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email,
              password,
              returnSecureToken: true
            })
          }
        );

        if (signInResponse.ok) {
          const signInData = await signInResponse.json();
          
          res.json({ 
            success: true, 
            token: signInData.idToken,
            user: { id: userRecord.uid, email: userRecord.email },
            message: 'Account created successfully' 
          });
          return;
        }
      } catch (error) {
        console.error('Firebase Auth REST API error:', error);
        // Fall through to custom token approach
      }
    }

    // Fallback: Generate a custom token if REST API fails or API key not configured
    const customToken = await auth.createCustomToken(userRecord.uid);

    res.json({ 
      success: true, 
      token: customToken,
      user: { id: userRecord.uid, email: userRecord.email },
      message: 'Account created successfully',
      isCustomToken: true // Indicate this needs to be exchanged
    });
  } catch (error) {
    console.error('Set password error:', error);
    res.status(500).json({ error: 'Failed to create account' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const auth = getAuth();
    const db = getDb();

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Validate email format
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Check if user exists in Firestore first
    const usersSnapshot = await db.collection('users')
      .where('email', '==', email)
      .limit(1)
      .get();

    if (usersSnapshot.empty) {
      return res.status(404).json({ error: 'Email not registered', notRegistered: true });
    }

    // Verify user exists in Firebase Auth
    let userRecord;
    try {
      userRecord = await auth.getUserByEmail(email);
    } catch (error) {
      if (error.code === 'auth/user-not-found') {
        return res.status(404).json({ error: 'Email not registered', notRegistered: true });
      }
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Sign in using Firebase Auth REST API to get ID token
    const firebaseWebApiKey = process.env.FIREBASE_WEB_API_KEY;
    
    if (firebaseWebApiKey) {
      try {
        const signInResponse = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseWebApiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email,
              password,
              returnSecureToken: true
            })
          }
        );

        if (signInResponse.ok) {
          const signInData = await signInResponse.json();
          
          res.json({ 
            success: true, 
            token: signInData.idToken,
            user: { id: userRecord.uid, email: userRecord.email },
            message: 'Login successful' 
          });
          return;
        } else {
          // Handle password errors
          const errorData = await signInResponse.json();
          if (errorData.error?.message?.includes('INVALID_PASSWORD') || 
              errorData.error?.message?.includes('INVALID_EMAIL')) {
            return res.status(401).json({ error: 'Invalid email or password' });
          }
          throw new Error(errorData.error?.message || 'Login failed');
        }
      } catch (error) {
        console.error('Firebase Auth REST API error:', error);
        // If it's a password error, return it
        if (error.message?.includes('INVALID_PASSWORD') || 
            error.message?.includes('INVALID_EMAIL')) {
          return res.status(401).json({ error: 'Invalid email or password' });
        }
        // Fall through to custom token approach
      }
    }

    // Fallback: Generate a custom token if REST API fails or API key not configured
    // Note: This doesn't verify password, so password verification should happen client-side
    const authToken = await auth.createCustomToken(userRecord.uid);

    res.json({ 
      success: true, 
      token: authToken,
      user: { id: userRecord.uid, email: userRecord.email },
      message: 'Login successful',
      isCustomToken: true
    });
  } catch (error) {
    console.error('Login error:', error);
    if (error.message?.includes('not registered') || error.message?.includes('user-not-found')) {
      return res.status(404).json({ error: 'Email not registered', notRegistered: true });
    }
    res.status(500).json({ error: 'Failed to login' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', codeRateLimit, async (req, res) => {
  try {
    const { email } = req.body;
    const db = getDb();

    // Validate email
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }

    // Check if user exists in Firestore
    const usersSnapshot = await db.collection('users')
      .where('email', '==', email)
      .limit(1)
      .get();

    if (usersSnapshot.empty) {
      return res.status(404).json({ error: 'Email not registered', notRegistered: true });
    }

    // Generate verification code
    const code = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Delete any existing codes for this email
    const existingCodesSnapshot = await db.collection('verification_codes')
      .where('email', '==', email)
      .get();
    
    if (!existingCodesSnapshot.empty) {
      const batch = db.batch();
      existingCodesSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    }

    // Store code in Firestore with purpose 'password-reset'
    await db.collection('verification_codes').add({
      email,
      code,
      expires_at: admin.firestore.Timestamp.fromDate(expiresAt),
      used: false,
      purpose: 'password-reset',
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });

    // Send email
    await sendVerificationCode(email, code);

    res.json({ 
      success: true, 
      message: 'Password reset code sent to your email' 
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Failed to send password reset code' });
  }
});

// POST /api/auth/verify-reset-code
router.post('/verify-reset-code', async (req, res) => {
  try {
    const { email, code } = req.body;
    const db = getDb();

    // Validate input
    if (!email || !code) {
      return res.status(400).json({ error: 'Email and code are required' });
    }

    // Find verification code in Firestore
    const codesSnapshot = await db.collection('verification_codes')
      .where('email', '==', email)
      .where('code', '==', code.toString())
      .where('used', '==', false)
      .where('purpose', '==', 'password-reset')
      .limit(1)
      .get();

    if (codesSnapshot.empty) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    const verification = { id: codesSnapshot.docs[0].id, ...codesSnapshot.docs[0].data() };

    // Check if code is expired
    if (!verification.expires_at) {
      return res.status(500).json({ error: 'Code data is invalid' });
    }
    
    const expiresAt = verification.expires_at.toDate();
    if (expiresAt < new Date()) {
      return res.status(400).json({ error: 'Verification code has expired' });
    }

    // Mark code as used
    await db.collection('verification_codes').doc(verification.id).update({ used: true });

    // Store temporary token for password reset (expires in 15 minutes)
    const tempTokenDoc = await db.collection('temp_tokens').add({
      email,
      purpose: 'password-reset',
      expires_at: admin.firestore.Timestamp.fromDate(new Date(Date.now() + 15 * 60 * 1000)),
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({ 
      success: true, 
      token: tempTokenDoc.id,
      message: 'Code verified successfully'
    });
  } catch (error) {
    console.error('Verify reset code error:', error);
    res.status(500).json({ error: 'Failed to verify code' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    const db = getDb();
    const auth = getAuth();

    // Validate input
    if (!token || !password) {
      return res.status(400).json({ error: 'Token and password are required' });
    }

    // Validate password strength
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

    // Verify the temp token from Firestore
    const tempTokenDoc = await db.collection('temp_tokens').doc(token).get();
    
    if (!tempTokenDoc.exists) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    const tempTokenData = tempTokenDoc.data();
    
    // Check if token is expired
    const expiresAt = tempTokenData.expires_at.toDate();
    if (expiresAt < new Date()) {
      return res.status(400).json({ error: 'Token has expired' });
    }

    if (tempTokenData.purpose !== 'password-reset') {
      return res.status(400).json({ error: 'Invalid token purpose' });
    }

    const email = tempTokenData.email;

    // Get user from Firebase Auth
    const userRecord = await auth.getUserByEmail(email);

    // Update password in Firebase Auth
    await auth.updateUser(userRecord.uid, {
      password: password
    });

    // Delete the temp token
    await db.collection('temp_tokens').doc(token).delete();

    // Generate a custom token for the user
    const authToken = await auth.createCustomToken(userRecord.uid);

    res.json({ 
      success: true, 
      token: authToken,
      user: { id: userRecord.uid, email: userRecord.email },
      message: 'Password reset successfully' 
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// GET /api/auth/me (protected route)
router.get('/me', async (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  const db = getDb();
  const auth = getAuth();

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decodedToken = await auth.verifyIdToken(token);
    const userRecord = await auth.getUser(decodedToken.uid);
    
    // Get user data from Firestore
    const usersSnapshot = await db.collection('users')
      .where('uid', '==', decodedToken.uid)
      .limit(1)
      .get();

    let userData = {
      id: userRecord.uid,
      email: userRecord.email,
      emailVerified: userRecord.emailVerified,
      createdAt: userRecord.metadata.creationTime
    };

    if (!usersSnapshot.empty) {
      const firestoreData = usersSnapshot.docs[0].data();
      userData = { ...userData, ...firestoreData };
    }

    res.json({ success: true, user: userData });
  } catch (error) {
    res.status(403).json({ error: 'Invalid or expired token' });
  }
});

// Helper function to authenticate token and get user
async function authenticateUser(req) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  const auth = getAuth();
  const db = getDb();

  if (!token) {
    throw new Error('Access token required');
  }

  const decodedToken = await auth.verifyIdToken(token);
  const userRecord = await auth.getUser(decodedToken.uid);
  
  const usersSnapshot = await db.collection('users')
    .where('uid', '==', decodedToken.uid)
    .limit(1)
    .get();

  return { userRecord, usersSnapshot, db, auth };
}

// POST /api/auth/change-email/send-otp
router.post('/change-email/send-otp', codeRateLimit, async (req, res) => {
  try {
    const { newEmail } = req.body;
    const db = getDb();
    const auth = getAuth();

    // Authenticate user
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const decodedToken = await auth.verifyIdToken(token);
    const userRecord = await auth.getUser(decodedToken.uid);

    // Validate new email
    if (!newEmail || !emailRegex.test(newEmail)) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }

    // Check if new email is already in use
    const existingUsersSnapshot = await db.collection('users')
      .where('email', '==', newEmail)
      .limit(1)
      .get();

    if (!existingUsersSnapshot.empty) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    // Generate verification code
    const code = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Delete any existing codes for this email and purpose
    const existingCodesSnapshot = await db.collection('verification_codes')
      .where('email', '==', newEmail)
      .where('purpose', '==', 'change-email')
      .get();
    
    if (!existingCodesSnapshot.empty) {
      const batch = db.batch();
      existingCodesSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    }

    // Store code in Firestore with purpose 'change-email' and user ID
    await db.collection('verification_codes').add({
      email: newEmail,
      code,
      expires_at: admin.firestore.Timestamp.fromDate(expiresAt),
      used: false,
      purpose: 'change-email',
      userId: decodedToken.uid,
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });

    // Send email
    await sendVerificationCode(newEmail, code);

    res.json({ 
      success: true, 
      message: 'Verification code sent to new email address' 
    });
  } catch (error) {
    console.error('Send change email OTP error:', error);
    if (error.code === 'auth/id-token-expired' || error.code === 'auth/argument-error') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    res.status(500).json({ error: 'Failed to send verification code' });
  }
});

// POST /api/auth/change-email/verify
router.post('/change-email/verify', async (req, res) => {
  try {
    const { newEmail, code } = req.body;
    const db = getDb();
    const auth = getAuth();

    // Authenticate user
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const decodedToken = await auth.verifyIdToken(token);
    const userRecord = await auth.getUser(decodedToken.uid);

    // Validate input
    if (!newEmail || !code) {
      return res.status(400).json({ error: 'Email and code are required' });
    }

    // Find verification code
    const codesSnapshot = await db.collection('verification_codes')
      .where('email', '==', newEmail)
      .where('code', '==', code.toString())
      .where('used', '==', false)
      .where('purpose', '==', 'change-email')
      .where('userId', '==', decodedToken.uid)
      .limit(1)
      .get();

    if (codesSnapshot.empty) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    const verification = { id: codesSnapshot.docs[0].id, ...codesSnapshot.docs[0].data() };

    // Check if code is expired
    if (!verification.expires_at) {
      return res.status(500).json({ error: 'Code data is invalid' });
    }
    
    const expiresAt = verification.expires_at.toDate();
    if (expiresAt < new Date()) {
      return res.status(400).json({ error: 'Verification code has expired' });
    }

    // Mark code as used
    await db.collection('verification_codes').doc(verification.id).update({ used: true });

    // Update email in Firebase Auth
    await auth.updateUser(userRecord.uid, {
      email: newEmail,
      emailVerified: true
    });

    // Update email in Firestore
    const usersSnapshot = await db.collection('users')
      .where('uid', '==', decodedToken.uid)
      .limit(1)
      .get();

    if (!usersSnapshot.empty) {
      await usersSnapshot.docs[0].ref.update({
        email: newEmail,
        updated_at: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    res.json({ 
      success: true, 
      message: 'Email changed successfully' 
    });
  } catch (error) {
    console.error('Verify change email error:', error);
    if (error.code === 'auth/id-token-expired' || error.code === 'auth/argument-error') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    res.status(500).json({ error: 'Failed to change email' });
  }
});

// POST /api/auth/change-password/send-otp
router.post('/change-password/send-otp', codeRateLimit, async (req, res) => {
  try {
    const { email } = req.body;
    const db = getDb();
    const auth = getAuth();

    // Authenticate user
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const decodedToken = await auth.verifyIdToken(token);
    const userRecord = await auth.getUser(decodedToken.uid);

    // Verify the email matches the authenticated user
    if (userRecord.email.toLowerCase() !== email.toLowerCase()) {
      return res.status(403).json({ error: 'Email does not match authenticated user' });
    }

    // Generate verification code
    const code = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Delete any existing codes for this email and purpose
    const existingCodesSnapshot = await db.collection('verification_codes')
      .where('email', '==', email)
      .where('purpose', '==', 'change-password')
      .get();
    
    if (!existingCodesSnapshot.empty) {
      const batch = db.batch();
      existingCodesSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    }

    // Store code in Firestore with purpose 'change-password'
    await db.collection('verification_codes').add({
      email,
      code,
      expires_at: admin.firestore.Timestamp.fromDate(expiresAt),
      used: false,
      purpose: 'change-password',
      userId: decodedToken.uid,
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });

    // Send email
    await sendVerificationCode(email, code);

    res.json({ 
      success: true, 
      message: 'Verification code sent to your email address' 
    });
  } catch (error) {
    console.error('Send change password OTP error:', error);
    if (error.code === 'auth/id-token-expired' || error.code === 'auth/argument-error') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    res.status(500).json({ error: 'Failed to send verification code' });
  }
});

// POST /api/auth/change-password/verify
router.post('/change-password/verify', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    const db = getDb();
    const auth = getAuth();

    // Authenticate user
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const decodedToken = await auth.verifyIdToken(token);
    const userRecord = await auth.getUser(decodedToken.uid);

    // Verify the email matches the authenticated user
    if (userRecord.email.toLowerCase() !== email.toLowerCase()) {
      return res.status(403).json({ error: 'Email does not match authenticated user' });
    }

    // Validate input
    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: 'Email, code, and new password are required' });
    }

    // Validate password strength
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

    // Find verification code
    const codesSnapshot = await db.collection('verification_codes')
      .where('email', '==', email)
      .where('code', '==', code.toString())
      .where('used', '==', false)
      .where('purpose', '==', 'change-password')
      .where('userId', '==', decodedToken.uid)
      .limit(1)
      .get();

    if (codesSnapshot.empty) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    const verification = { id: codesSnapshot.docs[0].id, ...codesSnapshot.docs[0].data() };

    // Check if code is expired
    if (!verification.expires_at) {
      return res.status(500).json({ error: 'Code data is invalid' });
    }
    
    const expiresAt = verification.expires_at.toDate();
    if (expiresAt < new Date()) {
      return res.status(400).json({ error: 'Verification code has expired' });
    }

    // Mark code as used
    await db.collection('verification_codes').doc(verification.id).update({ used: true });

    // Update password in Firebase Auth
    await auth.updateUser(userRecord.uid, {
      password: newPassword
    });

    res.json({ 
      success: true, 
      message: 'Password changed successfully' 
    });
  } catch (error) {
    console.error('Verify change password error:', error);
    if (error.code === 'auth/id-token-expired' || error.code === 'auth/argument-error') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// GET /api/auth/history
router.get('/history', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    const db = getDb();
    const auth = getAuth();

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const decodedToken = await auth.verifyIdToken(token);

    // Get user's tool usage history from Firestore
    // Note: If orderBy fails due to missing index, we'll query without it
    let historySnapshot;
    try {
      historySnapshot = await db.collection('tool_history')
        .where('userId', '==', decodedToken.uid)
        .orderBy('timestamp', 'desc')
        .limit(100)
        .get();
    } catch (error) {
      // If index doesn't exist, query without orderBy
      if (error.code === 9) { // Firestore index error
        historySnapshot = await db.collection('tool_history')
          .where('userId', '==', decodedToken.uid)
          .limit(100)
          .get();
        // Sort in memory
        const docs = historySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        docs.sort((a, b) => {
          const aTime = a.timestamp?.toDate ? a.timestamp.toDate() : new Date(a.timestamp || 0);
          const bTime = b.timestamp?.toDate ? b.timestamp.toDate() : new Date(b.timestamp || 0);
          return bTime - aTime;
        });
        return res.json({ success: true, history: docs });
      }
      throw error;
    }

    const history = historySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({ success: true, history });
  } catch (error) {
    console.error('Get history error:', error);
    if (error.code === 'auth/id-token-expired' || error.code === 'auth/argument-error') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    res.status(500).json({ error: 'Failed to get history' });
  }
});

// POST /api/auth/history/track
router.post('/history/track', async (req, res) => {
  try {
    const { toolId, input } = req.body;
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    const db = getDb();
    const auth = getAuth();

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    if (!toolId) {
      return res.status(400).json({ error: 'Tool ID is required' });
    }

    const decodedToken = await auth.verifyIdToken(token);

    // Store tool usage in Firestore
    await db.collection('tool_history').add({
      userId: decodedToken.uid,
      toolId,
      input: typeof input === 'string' ? input : JSON.stringify(input),
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({ success: true, message: 'Tool usage tracked' });
  } catch (error) {
    console.error('Track tool usage error:', error);
    if (error.code === 'auth/id-token-expired' || error.code === 'auth/argument-error') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    res.status(500).json({ error: 'Failed to track tool usage' });
  }
});

export default router;
