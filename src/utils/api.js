// Base API configuration for backend
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Helper function to make API requests to backend
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  };

  // Add body if provided (and stringify if it's an object)
  if (options.body) {
    if (typeof options.body === 'string') {
      config.body = options.body;
    } else {
      config.body = JSON.stringify(options.body);
    }
  }

  // Add auth token if available
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, config);
    
    // Clone response to read it as text if JSON parsing fails
    const responseClone = response.clone();
    let data;
    
    try {
      // Try to parse as JSON first
      data = await response.json();
    } catch (parseError) {
      // If JSON parsing fails, try to read as text
      try {
        const text = await responseClone.text();
        data = { error: text || 'Request failed' };
      } catch (textError) {
        // If both fail, create a generic error
        data = { error: `Request failed with status ${response.status}` };
      }
    }

    if (!response.ok) {
      throw new Error(data.error || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (error) {
    // Provide more helpful error messages
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error(`Failed to connect to server. Make sure the server is running on ${API_BASE_URL.replace('/api', '')}`);
    }
    // Re-throw with original message if it's already an Error
    if (error instanceof Error) {
      throw error;
    }
    throw new Error(error.message || 'Request failed');
  }
}

// Auth API functions
export const authAPI = {
  // Send verification code
  sendCode: async (email) => {
    return apiRequest('/auth/send-code', {
      method: 'POST',
      body: { email },
    });
  },

  // Verify code
  verifyCode: async (email, code) => {
    return apiRequest('/auth/verify-code', {
      method: 'POST',
      body: { email, code },
    });
  },

  // Set password
  setPassword: async (token, password) => {
    return apiRequest('/auth/set-password', {
      method: 'POST',
      body: { token, password },
    });
  },

  // Login
  login: async (email, password) => {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  },

  // Get current user
  getMe: async () => {
    return apiRequest('/auth/me', {
      method: 'GET',
    });
  },

  // Forgot password - send OTP
  forgotPassword: async (email) => {
    return apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });
  },

  // Verify reset code
  verifyResetCode: async (email, code) => {
    return apiRequest('/auth/verify-reset-code', {
      method: 'POST',
      body: { email, code },
    });
  },

  // Reset password
  resetPassword: async (token, password) => {
    return apiRequest('/auth/reset-password', {
      method: 'POST',
      body: { token, password },
    });
  },

  // Change email - send OTP to new email
  sendChangeEmailOTP: async (newEmail) => {
    return apiRequest('/auth/change-email/send-otp', {
      method: 'POST',
      body: { newEmail },
    });
  },

  // Change email - verify OTP and update email
  verifyChangeEmailOTP: async (newEmail, code) => {
    return apiRequest('/auth/change-email/verify', {
      method: 'POST',
      body: { newEmail, code },
    });
  },

  // Change password - send OTP to current email
  sendChangePasswordOTP: async (email) => {
    return apiRequest('/auth/change-password/send-otp', {
      method: 'POST',
      body: { email },
    });
  },

  // Change password - verify OTP and update password
  verifyChangePasswordOTP: async (email, code, newPassword) => {
    return apiRequest('/auth/change-password/verify', {
      method: 'POST',
      body: { email, code, newPassword },
    });
  },

  // Get tool usage history
  getHistory: async () => {
    return apiRequest('/auth/history', {
      method: 'GET',
    });
  },

  // Track tool usage
  trackToolUsage: async (toolId, input) => {
    return apiRequest('/auth/history/track', {
      method: 'POST',
      body: { toolId, input },
    });
  },
};

// API utilities for external services

/**
 * Check password against HaveIBeenPwned using k-Anonymity
 * @param {string} password - Password to check
 * @returns {Promise<{breached: boolean, count: number}>}
 */
export async function checkPasswordBreach(password) {
  try {
    // Hash password with SHA-1
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-1', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    
    // Get first 5 characters for k-Anonymity
    const hashPrefix = hashHex.substring(0, 5);
    const hashSuffix = hashHex.substring(5);
    
    // Call HaveIBeenPwned API
    const response = await fetch(`https://api.pwnedpasswords.com/range/${hashPrefix}`, {
      method: 'GET',
      headers: {
        'User-Agent': 'Cybersecurity-Toolkit'
      }
    });
    
    if (!response.ok) {
      throw new Error('API request failed');
    }
    
    const text = await response.text();
    const lines = text.split('\n');
    
    // Check if our hash suffix is in the results
    for (const line of lines) {
      const [suffix, count] = line.split(':');
      if (suffix === hashSuffix) {
        return {
          breached: true,
          count: parseInt(count.trim(), 10)
        };
      }
    }
    
    return {
      breached: false,
      count: 0
    };
  } catch (error) {
    console.error('Password breach check error:', error);
    throw error;
  }
}

/**
 * Get network information (IP, geolocation, ISP)
 * @returns {Promise<Object>}
 */
export async function getNetworkInfo() {
  try {
    const response = await fetch('https://ipapi.co/json/');
    if (!response.ok) {
      throw new Error('Failed to fetch network info');
    }
    return await response.json();
  } catch (error) {
    console.error('Network info error:', error);
    throw error;
  }
}

/**
 * Perform DNS lookup
 * @param {string} domain - Domain to lookup
 * @returns {Promise<Object>}
 */
export async function dnsLookup(domain) {
  try {
    // Using Cloudflare DNS over HTTPS
    const response = await fetch(`https://cloudflare-dns.com/dns-query?name=${domain}&type=A`, {
      headers: {
        'Accept': 'application/dns-json'
      }
    });
    
    if (!response.ok) {
      throw new Error('DNS lookup failed');
    }
    
    return await response.json();
  } catch (error) {
    console.error('DNS lookup error:', error);
    throw error;
  }
}

/**
 * Measure latency to a server
 * @param {string} url - URL to ping
 * @returns {Promise<number>} Latency in milliseconds
 */
export async function measureLatency(url) {
  const start = performance.now();
  try {
    await fetch(url, {
      method: 'HEAD',
      mode: 'no-cors',
      cache: 'no-cache'
    });
    return performance.now() - start;
  } catch (error) {
    return null;
  }
}

export default apiRequest;
