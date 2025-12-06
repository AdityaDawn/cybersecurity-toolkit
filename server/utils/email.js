import emailjs from '@emailjs/nodejs';

let emailjsInitialized = false;

// Initialize EmailJS (lazy initialization - called on first use)
function initializeEmailJS() {
  if (emailjsInitialized) return;
  
  const EMAILJS_PUBLIC_KEY = process.env.EMAILJS_PUBLIC_KEY;
  const EMAILJS_PRIVATE_KEY = process.env.EMAILJS_PRIVATE_KEY;
  
  if (!EMAILJS_PUBLIC_KEY) {
    console.warn('EmailJS not initialized - PUBLIC_KEY missing');
    return;
  }
  
  if (!EMAILJS_PRIVATE_KEY) {
    console.warn('EmailJS not initialized - PRIVATE_KEY missing (REQUIRED for server-side applications)');
    console.warn('Get your Private Key from: EmailJS Dashboard → Account → Security → Private Key');
    return;
  }
  
  try {
    emailjs.init({
      publicKey: EMAILJS_PUBLIC_KEY,
      privateKey: EMAILJS_PRIVATE_KEY, // REQUIRED for server-side applications
    });
    emailjsInitialized = true;
    console.log('EmailJS initialized successfully');
  } catch (initError) {
    console.error('EmailJS initialization error:', initError);
  }
}

export async function sendVerificationCode(email, code) {
  try {
    // Initialize EmailJS on first use (after env vars are loaded)
    initializeEmailJS();
    
    // Get environment variables (they're loaded by now)
    const EMAILJS_SERVICE_ID = process.env.EMAILJS_SERVICE_ID;
    const EMAILJS_TEMPLATE_ID = process.env.EMAILJS_TEMPLATE_ID;
    const EMAILJS_PUBLIC_KEY = process.env.EMAILJS_PUBLIC_KEY;
    const EMAILJS_PRIVATE_KEY = process.env.EMAILJS_PRIVATE_KEY;
    
    // Validate configuration
    if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY || !EMAILJS_PRIVATE_KEY) {
      const missing = [];
      if (!EMAILJS_SERVICE_ID) missing.push('EMAILJS_SERVICE_ID');
      if (!EMAILJS_TEMPLATE_ID) missing.push('EMAILJS_TEMPLATE_ID');
      if (!EMAILJS_PUBLIC_KEY) missing.push('EMAILJS_PUBLIC_KEY');
      if (!EMAILJS_PRIVATE_KEY) missing.push('EMAILJS_PRIVATE_KEY (REQUIRED for server-side)');
      
      console.error('EmailJS configuration missing:', missing.join(', '));
      throw new Error(`EmailJS configuration missing: ${missing.join(', ')}. Please check your .env file. For server-side applications, EMAILJS_PRIVATE_KEY is required. Get it from EmailJS Dashboard → Account → Security.`);
    }

    // EmailJS template parameters
    // Match your template variable names EXACTLY
    const templateParams = {
      to_email: email,  // This must be in the "To Email" field in EmailJS dashboard
      name: 'User',  // Used in template as {{name}}
      passcode: code,  // Changed from verification_code to passcode (matches your template)
    };

    // Log template params for debugging
    console.log('Sending email with template params:', {
      to_email: email,
      name: templateParams.name,
      passcode: templateParams.passcode
    });

    // Send email using EmailJS v5 API
    const response = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      templateParams
    );

    console.log('Email sent successfully:', response.status, response.text);
    return { success: true, data: response };
  } catch (error) {
    // Enhanced error logging - capture ALL error properties
    console.error('EmailJS error details:', {
      message: error.message,
      status: error.status,
      statusCode: error.statusCode,
      statusText: error.statusText,
      text: error.text,
      response: error.response,
      code: error.code,
      name: error.name,
      stack: error.stack,
    });
    
    // Log raw error for debugging
    console.error('Raw error object:', error);
    
    // Provide more helpful error messages
    if (error.message?.includes('configuration missing')) {
      throw error;
    } else if (error.status === 403 || error.status === 401 || error.statusCode === 403 || error.statusCode === 401) {
      const errorMsg = 'EmailJS authentication failed. ';
      const fixes = [
        '1. Verify EMAILJS_PRIVATE_KEY is set in your .env file (REQUIRED for server-side)',
        '2. Get your Private Key from: EmailJS Dashboard → Account → Security → Private Key',
        '3. Enable "Allow requests from non-browser applications" in EmailJS Dashboard → Account → Security',
        '4. Verify EMAILJS_PUBLIC_KEY is correct (EmailJS Dashboard → Account → General → Public Key)',
        '5. Restart your server after updating .env file'
      ];
      throw new Error(errorMsg + fixes.join('\n   '));
    } else if (error.status === 400 || error.statusCode === 400) {
      throw new Error('Invalid EmailJS request. Please check your Service ID, Template ID, and template variables.');
    } else if (error.status === 422 || error.statusCode === 422) {
      // Handle 422 - validation errors (like empty recipient)
      const errorText = error.text || error.message || 'Validation error';
      throw new Error(`EmailJS validation error: ${errorText}. Make sure "To Email" field in EmailJS template uses {{to_email}} and all template variables match.`);
    } else {
      // Include more error details in the message
      const errorDetails = error.text || error.message || error.code || 'Unknown error';
      throw new Error(`Failed to send verification email: ${errorDetails}`);
    }
  }
}
