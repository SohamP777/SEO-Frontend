// src/pages/Login.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';

// Define Vite env types
interface ImportMetaEnv {
  VITE_BACKEND_URL?: string;
  DEV?: boolean;
  PROD?: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

const Login: React.FC = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Get the backend URL from environment with proper fallbacks
  const getBackendUrl = () => {
    // Production URL
    const productionUrl = 'https://api.seosps.com';
    
    // Check if we're in production or development
    const isProduction = window.location.hostname !== 'localhost' && 
                        window.location.hostname !== '127.0.0.1';
    
    if (isProduction) {
      return productionUrl;
    }
    
    // For development, use environment variable or localhost
    const env = (import.meta as unknown as ImportMeta).env;
    return env.VITE_BACKEND_URL || 'https://ai-seo-backend-f57j.onrender.com';
  };

  const BACKEND_URL = getBackendUrl();

  // Handle Google OAuth callback
  useEffect(() => {
    const handleOAuthCallback = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');
        const success = urlParams.get('success');
        const errorParam = urlParams.get('error');
        const code = urlParams.get('code');
        const state = urlParams.get('state');
        
        console.log('🔍 Login: URL params:', { 
          token: !!token, 
          success, 
          error: errorParam,
          code: !!code,
          state: !!state
        });
        
        // If we have a code or state, we need to exchange it for a token
        if (code && state) {
          console.log('🔄 Exchanging code for token...');
          setGoogleLoading(true);
          
          try {
            // Exchange code for token
            const response = await fetch(`${BACKEND_URL}/api/auth/google/exchange`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
              },
              body: JSON.stringify({
                code,
                state,
                redirect_uri: window.location.origin + '/login'
              }),
            });
            
            console.log('📡 Exchange response status:', response.status);
            
            if (response.ok) {
              const data = await response.json();
              console.log('✅ Exchange successful:', data);
              
              if (data.token) {
                handleGoogleSuccess(data.token);
                return;
              }
            } else {
              const errorText = await response.text();
              console.error('❌ Exchange failed:', errorText);
              setError('Google authentication failed. Please try again.');
              setGoogleLoading(false);
              return;
            }
          } catch (exchangeError) {
            console.error('❌ Exchange error:', exchangeError);
            setError('Failed to authenticate with Google. Please try again.');
            setGoogleLoading(false);
            return;
          }
        }
        
        if (errorParam) {
          setError(decodeURIComponent(errorParam));
          window.history.replaceState({}, document.title, window.location.pathname);
          setGoogleLoading(false);
          return;
        }
        
        if (token && success === 'true') {
          console.log('✅ Token found in URL');
          handleGoogleSuccess(token);
        } else if (token) {
          // If we have a token but no success flag, try to use it directly
          console.log('🔑 Token found without success flag, attempting to use...');
          handleGoogleSuccess(token);
        }
      } catch (err) {
        console.error('Login useEffect error:', err);
        setError('An unexpected error occurred. Please try again.');
        setGoogleLoading(false);
      }
    };

    handleOAuthCallback();
  }, []);

  const handleGoogleSuccess = (token: string) => {
    try {
      console.log('🔄 Processing Google OAuth success...');
      
      // Save token
      localStorage.setItem('token', token);
      
      // Try to decode user info from token
      try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        const userData = JSON.parse(jsonPayload);
        console.log('👤 User data from token:', userData);
        
        localStorage.setItem('user', JSON.stringify({
          id: userData.user_id || userData.id || userData.sub,
          email: userData.email,
          name: userData.name || userData.full_name || userData.given_name || 'User',
          provider: 'google'
        }));
      } catch (e) {
        console.warn('Could not decode token, checking for user in response');
        // Try to get user info from localStorage if available
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          try {
            const userData = JSON.parse(storedUser);
            localStorage.setItem('user', JSON.stringify({
              ...userData,
              provider: 'google'
            }));
          } catch (err) {
            console.error('Failed to parse stored user:', err);
          }
        }
      }
      
      // Clear URL parameters
      window.history.replaceState({}, document.title, window.location.pathname);
      
      setGoogleLoading(false);
      
      // Redirect to dashboard
      navigate('/dashboard', { replace: true });
    } catch (error) {
      console.error('❌ Error processing Google OAuth:', error);
      setError('Google login failed. Please try again.');
      setGoogleLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setGoogleLoading(true);
    setError('');
    console.log('🔑 Redirecting to Google OAuth...');
    console.log('🌐 Backend URL:', BACKEND_URL);
    
    // Build the Google auth URL
    const googleAuthUrl = `${BACKEND_URL}/api/auth/google`;
    console.log('🌐 Redirecting to:', googleAuthUrl);
    
    // Redirect to Google OAuth
    window.location.href = googleAuthUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Validation
    if (!formData.email.trim()) {
      setError('Please enter your email address');
      return;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address');
      return;
    }
    
    if (!formData.password) {
      setError('Please enter your password');
      return;
    }
    
    setLoading(true);
    
    try {
      console.log('📧 Sending login request to:', `${BACKEND_URL}/api/auth/login`);
      
      const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          password: formData.password
        }),
      });
      
      console.log('📡 Response status:', response.status);
      
      let data;
      const responseText = await response.text();
      console.log('📄 Raw response:', responseText);
      
      try {
        data = JSON.parse(responseText);
        console.log('✅ Parsed response:', data);
      } catch (parseError) {
        console.error('❌ Failed to parse JSON:', parseError);
        setError('Server returned invalid response. Please try again.');
        setLoading(false);
        return;
      }
      
      if (response.ok && data.success !== false) {
        console.log('✅ Login successful!');
        
        const token = data.token || data.accessToken;
        
        if (token) {
          localStorage.setItem('token', token);
          localStorage.setItem('user', JSON.stringify(data.user || { 
            email: formData.email,
            name: data.user?.name || 'User',
            plan: data.user?.plan || 'free'
          }));
          
          navigate('/dashboard', { replace: true });
        } else {
          setError('Login failed: No token received from server');
        }
      } else {
        const errorMessage = data.message || data.error || 'Login failed. Please check your credentials.';
        setError(errorMessage);
      }
    } catch (error: any) {
      console.error('❌ Login error:', error);
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        setError('Unable to connect to server. Please check your connection.');
      } else {
        setError(error.message || 'An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#0a0a1a',
      padding: '20px',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{
        background: 'rgba(15, 15, 30, 0.85)',
        borderRadius: '20px',
        padding: '50px 40px',
        maxWidth: '450px',
        width: '100%',
        border: '1px solid rgba(255,255,255,0.05)',
        boxShadow: '0 20px 60px rgba(0,0,0,0.4)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ fontSize: '48px' }}>🚀</div>
          <h2 style={{ color: 'white', margin: '10px 0' }}>Welcome Back</h2>
          <p style={{ color: 'rgba(255,255,255,0.7)' }}>Log in to your AI SEO dashboard</p>
        </div>

        {error && (
          <div style={{
            background: 'rgba(239,68,68,0.1)',
            color: '#ef4444',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '20px',
            border: '1px solid rgba(239,68,68,0.2)',
            fontSize: '14px'
          }}>
            ⚠️ {error}
          </div>
        )}

        {googleLoading && (
          <div style={{
            background: 'rgba(59,130,246,0.1)',
            color: '#3b82f6',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '20px',
            border: '1px solid rgba(59,130,246,0.2)',
            textAlign: 'center'
          }}>
            🔄 Connecting to Google...
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ color: 'white', display: 'block', marginBottom: '8px', fontWeight: '500' }}>
              Email Address
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              placeholder="Enter your email"
              style={{
                width: '100%',
                padding: '14px 18px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '10px',
                color: 'white',
                fontSize: '16px',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.3s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
              onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
            />
          </div>

          <div style={{ marginBottom: '25px' }}>
            <label style={{ color: 'white', display: 'block', marginBottom: '8px', fontWeight: '500' }}>
              Password
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              placeholder="Enter your password"
              style={{
                width: '100%',
                padding: '14px 18px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '10px',
                color: 'white',
                fontSize: '16px',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.3s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
              onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '16px',
              background: 'linear-gradient(135deg, #3b82f6, #60a5fa)',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.6 : 1,
              transition: 'all 0.3s ease'
            }}
          >
            {loading ? 'Logging in...' : '→ Log In'}
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', margin: '20px 0' }}>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.1)' }}></div>
          <span style={{ padding: '0 20px', color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>
            or continue with
          </span>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.1)' }}></div>
        </div>

        <button
          onClick={handleGoogleLogin}
          disabled={googleLoading}
          style={{
            width: '100%',
            padding: '14px',
            background: 'white',
            border: 'none',
            borderRadius: '10px',
            cursor: googleLoading ? 'not-allowed' : 'pointer',
            opacity: googleLoading ? 0.6 : 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            fontSize: '16px',
            fontWeight: '500',
            color: '#333',
            transition: 'all 0.3s ease'
          }}
        >
          <svg viewBox="0 0 48 48" width="22" height="22">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          {googleLoading ? 'Connecting to Google...' : 'Continue with Google'}
        </button>

        <div style={{ textAlign: 'center', marginTop: '25px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '20px' }}>
          <p style={{ color: 'rgba(255,255,255,0.6)' }}>
            Don't have an account? <Link to="/signup" style={{ color: '#3b82f6', textDecoration: 'none', fontWeight: '500' }}>Sign Up</Link>
          </p>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '14px', marginTop: '10px' }}>
            <Link to="/" style={{ color: '#3b82f6', textDecoration: 'none' }}>← Back to Home</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;