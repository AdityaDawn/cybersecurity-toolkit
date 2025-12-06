import crypto from 'crypto';

// Generate a 6-digit verification code
export function generateVerificationCode() {
  return crypto.randomInt(100000, 999999).toString();
}
