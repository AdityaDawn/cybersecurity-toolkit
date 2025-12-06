import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { initializeDatabase, cleanupExpiredCodes, getDb } from './config/database.js';
import authRoutes from './routes/auth.js';
import { authenticateToken } from './middleware/auth.js';

// Get the directory of the current file
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables from root directory (parent of server directory)
// Try root directory first, then current directory
const rootEnvPath = join(__dirname, '..', '.env');
const localEnvPath = join(__dirname, '.env');

console.log('Loading environment variables...');
console.log('  Trying root .env:', rootEnvPath);
const rootResult = dotenv.config({ path: rootEnvPath });
if (rootResult.error) {
  console.log('  Root .env not found, trying local .env:', localEnvPath);
  dotenv.config({ path: localEnvPath });
} else {
  console.log('  Root .env loaded successfully');
}

// Log environment variable status
console.log('\n=== Environment Variables Status ===');
console.log('PORT:', process.env.PORT || 'Not set (default: 3000)');
console.log('FRONTEND_URL:', process.env.FRONTEND_URL || 'Not set (default: http://localhost:5173)');
console.log('FIREBASE_SERVICE_ACCOUNT_PATH:', process.env.FIREBASE_SERVICE_ACCOUNT_PATH || 'Not set');
console.log('EMAILJS_SERVICE_ID:', process.env.EMAILJS_SERVICE_ID ? '✓ Set' : '✗ Missing');
console.log('EMAILJS_TEMPLATE_ID:', process.env.EMAILJS_TEMPLATE_ID ? '✓ Set' : '✗ Missing');
console.log('EMAILJS_PUBLIC_KEY:', process.env.EMAILJS_PUBLIC_KEY ? '✓ Set' : '✗ Missing');
console.log('EMAILJS_PRIVATE_KEY:', process.env.EMAILJS_PRIVATE_KEY ? '✓ Set' : '✗ Missing (REQUIRED for server-side)');
console.log('=====================================\n');

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Middleware
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint (available immediately)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Diagnostic endpoint (available immediately, but may show errors if DB not ready)
app.get('/api/diagnostic', (req, res) => {
  try {
    const db = getDb();
    res.json({
      status: 'ok',
      firebase: 'connected',
      emailjs: {
        serviceId: process.env.EMAILJS_SERVICE_ID ? 'set' : 'missing',
        templateId: process.env.EMAILJS_TEMPLATE_ID ? 'set' : 'missing',
        publicKey: process.env.EMAILJS_PUBLIC_KEY ? 'set' : 'missing',
        privateKey: process.env.EMAILJS_PRIVATE_KEY ? 'set' : 'missing (REQUIRED)'
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      firebase: 'not connected',
      error: error.message,
      message: 'Database may still be initializing. Wait a moment and try again.'
    });
  }
});

// Initialize database and start server
async function startServer() {
  try {
    // Initialize database (async)
    await initializeDatabase();

    // Clean up expired codes every 30 minutes
    setInterval(async () => {
      const deleted = await cleanupExpiredCodes();
      if (deleted > 0) {
        console.log(`Cleaned up ${deleted} expired verification codes`);
      }
    }, 30 * 60 * 1000);

    // API routes (registered after database initialization)
    app.use('/api/auth', authRoutes);

    // Protected route example
    app.get('/api/protected', authenticateToken, (req, res) => {
      res.json({ 
        success: true, 
        message: 'This is a protected route',
        user: req.user 
      });
    });

    // Error handling middleware
    app.use((err, req, res, next) => {
      console.error('Error:', err);
      res.status(500).json({ error: 'Internal server error' });
    });

    // 404 handler
    app.use((req, res) => {
      res.status(404).json({ error: 'Route not found' });
    });

    // Start server
    const server = app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`Frontend URL: ${FRONTEND_URL}`);
      console.log('Environment:', process.env.NODE_ENV || 'development');
    });

    // Handle port already in use error
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`\n❌ Port ${PORT} is already in use!`);
        console.error('Another server is running on this port.');
        console.error('\nTo fix this:');
        console.error('1. Find and stop the other server process');
        console.error('2. Or change the PORT in your .env file');
        console.error('\nTo find the process using port 3000:');
        console.error('  Windows: netstat -ano | findstr :3000');
        console.error('  Then kill it: taskkill /PID <PID> /F');
        process.exit(1);
      } else {
        throw error;
      }
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
