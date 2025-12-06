import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../utils/api';
import { useAuth } from '../contexts/AuthContext';

export function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Forgot password flow
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordStep, setForgotPasswordStep] = useState(1); // 1: email, 2: code, 3: new password
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [tempToken, setTempToken] = useState(null);
  const [codeResent, setCodeResent] = useState(false);
  const [emailNotRegistered, setEmailNotRegistered] = useState(false);

  const codeInputRefs = useRef([]);

  // Auto-focus first code input when step changes
  useEffect(() => {
    if (forgotPasswordStep === 2 && codeInputRefs.current[0]) {
      codeInputRefs.current[0].focus();
    }
  }, [forgotPasswordStep]);

  // Handle code input changes
  const handleCodeChange = (index, value) => {
    if (!/^\d*$/.test(value)) return; // Only allow digits

    const newCode = [...code];
    newCode[index] = value.slice(-1); // Only take last character
    setCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      codeInputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits are entered
    if (newCode.every(digit => digit !== '') && newCode.join('').length === 6) {
      handleVerifyResetCode(newCode.join(''));
    }
  };

  // Handle paste for code input
  const handleCodePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newCode = [...code];
    
    for (let i = 0; i < 6; i++) {
      newCode[i] = pastedData[i] || '';
    }
    
    setCode(newCode);
    
    // Focus the next empty input or the last one
    const nextEmptyIndex = newCode.findIndex(digit => !digit);
    const focusIndex = nextEmptyIndex === -1 ? 5 : nextEmptyIndex;
    codeInputRefs.current[focusIndex]?.focus();

    // Auto-submit if 6 digits
    if (pastedData.length === 6) {
      handleVerifyResetCode(pastedData);
    }
  };

  // Handle backspace in code input
  const handleCodeKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      codeInputRefs.current[index - 1]?.focus();
    }
  };

  // Handle login
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    setEmailNotRegistered(false);

    try {
      const response = await authAPI.login(email, password);
      login(response.token, response.user);
      setSuccess('Login successful! Redirecting...');
      
      setTimeout(() => {
        navigate('/');
      }, 1500);
    } catch (err) {
      if (err.message?.includes('not registered') || err.message?.includes('Email not registered')) {
        setEmailNotRegistered(true);
        setError('This email has not been registered yet.');
      } else {
        setError(err.message || 'Invalid email or password');
      }
    } finally {
      setLoading(false);
    }
  };

  // Forgot password - Step 1: Send OTP
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    setEmailNotRegistered(false);

    try {
      await authAPI.forgotPassword(email);
      setSuccess('Password reset code sent to your email!');
      setForgotPasswordStep(2);
    } catch (err) {
      if (err.message?.includes('not registered') || err.message?.includes('Email not registered')) {
        setEmailNotRegistered(true);
        setError('This email has not been registered yet.');
      } else {
        setError(err.message || 'Failed to send password reset code');
      }
    } finally {
      setLoading(false);
    }
  };

  // Forgot password - Step 2: Verify OTP
  const handleVerifyResetCode = async (codeValue = null) => {
    const codeToVerify = codeValue || code.join('');
    
    if (codeToVerify.length !== 6) {
      setError('Please enter the complete 6-digit code');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await authAPI.verifyResetCode(email, codeToVerify);
      setTempToken(response.token);
      setSuccess('Code verified! Please enter your new password.');
      setForgotPasswordStep(3);
    } catch (err) {
      setError(err.message || 'Invalid verification code');
      // Clear code inputs on error
      setCode(['', '', '', '', '', '']);
      codeInputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  // Forgot password - Step 3: Reset password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    // Validate password
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long');
      setLoading(false);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      const response = await authAPI.resetPassword(tempToken, newPassword);
      login(response.token, response.user);
      setSuccess('Password reset successfully! Redirecting...');
      
      setTimeout(() => {
        navigate('/');
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  // Resend code
  const handleResendCode = async () => {
    setLoading(true);
    setError('');
    setCodeResent(false);

    try {
      await authAPI.forgotPassword(email);
      setCodeResent(true);
      setSuccess('Code resent to your email!');
      setCode(['', '', '', '', '', '']);
      codeInputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.message || 'Failed to resend code');
    } finally {
      setLoading(false);
    }
  };

  // Reset forgot password flow
  const resetForgotPassword = () => {
    setShowForgotPassword(false);
    setForgotPasswordStep(1);
    setCode(['', '', '', '', '', '']);
    setNewPassword('');
    setConfirmNewPassword('');
    setTempToken(null);
    setCodeResent(false);
    setError('');
    setSuccess('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-8 shadow-2xl">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-neon-cyan mb-2">
              {showForgotPassword ? 'Reset Password' : 'Login'}
            </h1>
            <p className="text-slate-400">
              {showForgotPassword 
                ? forgotPasswordStep === 1 
                  ? 'Enter your email to receive a reset code'
                  : forgotPasswordStep === 2
                  ? 'Enter the verification code'
                  : 'Enter your new password'
                : 'Sign in to your account'}
            </p>
          </div>

          {/* Progress indicator for forgot password */}
          {showForgotPassword && (
            <div className="flex justify-center mb-8">
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((s) => (
                  <div key={s} className="flex items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                        forgotPasswordStep >= s
                          ? 'bg-neon-cyan text-slate-950'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {s}
                    </div>
                    {s < 3 && (
                      <div
                        className={`w-12 h-1 mx-1 transition-all ${
                          forgotPasswordStep > s ? 'bg-neon-cyan' : 'bg-slate-800'
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error/Success messages */}
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 p-3 bg-green-500/10 border border-green-500/50 rounded-lg text-green-400 text-sm">
              {success}
            </div>
          )}

          {/* Email not registered message */}
          {emailNotRegistered && (
            <div className="mb-4 p-4 bg-yellow-500/10 border border-yellow-500/50 rounded-lg">
              <p className="text-yellow-400 text-sm mb-3">
                This email has not been registered yet.
              </p>
              <Link
                to="/signup"
                className="block w-full py-2 bg-neon-cyan text-slate-950 font-semibold rounded-lg hover:bg-neon-cyan/90 transition-all text-center"
              >
                Go to Sign Up
              </Link>
            </div>
          )}

          {/* Login Form */}
          {!showForgotPassword && (
            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-neon-cyan focus:ring-2 focus:ring-neon-cyan/20 transition-all"
                  placeholder="you@example.com"
                  disabled={loading}
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-2">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-neon-cyan focus:ring-2 focus:ring-neon-cyan/20 transition-all"
                  placeholder="Enter your password"
                  disabled={loading}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-neon-cyan text-slate-950 font-semibold rounded-lg hover:bg-neon-cyan/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Logging in...' : 'Login'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForgotPassword(true);
                  setError('');
                  setSuccess('');
                  setEmailNotRegistered(false);
                }}
                disabled={loading}
                className="w-full py-2 text-slate-400 hover:text-neon-cyan transition-colors text-sm disabled:opacity-50"
              >
                Forgot Password?
              </button>
            </form>
          )}

          {/* Forgot Password Flow */}
          {showForgotPassword && (
            <>
              {/* Step 1: Email */}
              {forgotPasswordStep === 1 && (
                <form onSubmit={handleForgotPassword} className="space-y-6">
                  <div>
                    <label htmlFor="forgot-email" className="block text-sm font-medium text-slate-300 mb-2">
                      Email Address
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-neon-cyan focus:ring-2 focus:ring-neon-cyan/20 transition-all"
                      placeholder="you@example.com"
                      disabled={loading}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-neon-cyan text-slate-950 font-semibold rounded-lg hover:bg-neon-cyan/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Sending...' : 'Send Reset Code'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForgotPassword}
                    disabled={loading}
                    className="w-full py-2 text-slate-400 hover:text-neon-cyan transition-colors text-sm disabled:opacity-50"
                  >
                    ← Back to Login
                  </button>
                </form>
              )}

              {/* Step 2: Code */}
              {forgotPasswordStep === 2 && (
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-4 text-center">
                      Enter the 6-digit code sent to {email}
                    </label>
                    <div className="flex justify-center gap-2">
                      {code.map((digit, index) => (
                        <input
                          key={index}
                          ref={(el) => (codeInputRefs.current[index] = el)}
                          type="text"
                          inputMode="numeric"
                          maxLength="1"
                          value={digit}
                          onChange={(e) => handleCodeChange(index, e.target.value)}
                          onPaste={index === 0 ? handleCodePaste : undefined}
                          onKeyDown={(e) => handleCodeKeyDown(index, e)}
                          className="w-12 h-14 text-center text-2xl font-bold bg-slate-800 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-neon-cyan focus:ring-2 focus:ring-neon-cyan/20 transition-all"
                          disabled={loading}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => handleVerifyResetCode()}
                    disabled={loading || code.join('').length !== 6}
                    className="w-full py-3 bg-neon-cyan text-slate-950 font-semibold rounded-lg hover:bg-neon-cyan/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Verifying...' : 'Verify Code'}
                  </button>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={loading}
                    className="w-full py-2 text-slate-400 hover:text-neon-cyan transition-colors text-sm disabled:opacity-50"
                  >
                    {codeResent ? 'Code Resent!' : 'Resend Code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotPasswordStep(1);
                      setCode(['', '', '', '', '', '']);
                      setError('');
                      setSuccess('');
                    }}
                    disabled={loading}
                    className="w-full py-2 text-slate-400 hover:text-neon-cyan transition-colors text-sm disabled:opacity-50"
                  >
                    ← Back
                  </button>
                </div>
              )}

              {/* Step 3: New Password */}
              {forgotPasswordStep === 3 && (
                <form onSubmit={handleResetPassword} className="space-y-6">
                  <div>
                    <label htmlFor="newPassword" className="block text-sm font-medium text-slate-300 mb-2">
                      New Password
                    </label>
                    <input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={8}
                      className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-neon-cyan focus:ring-2 focus:ring-neon-cyan/20 transition-all"
                      placeholder="At least 8 characters"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label htmlFor="confirmNewPassword" className="block text-sm font-medium text-slate-300 mb-2">
                      Confirm New Password
                    </label>
                    <input
                      id="confirmNewPassword"
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      required
                      minLength={8}
                      className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-neon-cyan focus:ring-2 focus:ring-neon-cyan/20 transition-all"
                      placeholder="Confirm your new password"
                      disabled={loading}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-neon-cyan text-slate-950 font-semibold rounded-lg hover:bg-neon-cyan/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Resetting Password...' : 'Reset Password'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotPasswordStep(2);
                      setNewPassword('');
                      setConfirmNewPassword('');
                      setError('');
                      setSuccess('');
                    }}
                    disabled={loading}
                    className="w-full py-2 text-slate-400 hover:text-neon-cyan transition-colors text-sm disabled:opacity-50"
                  >
                    ← Back
                  </button>
                </form>
              )}
            </>
          )}
        </div>

        {/* Signup link */}
        {!showForgotPassword && (
          <p className="text-center mt-6 text-slate-400 text-sm">
            Don't have an account?{' '}
            <Link to="/signup" className="text-neon-cyan hover:underline">
              Sign up
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

