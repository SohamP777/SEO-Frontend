// UrlAnalyzer.tsx - Complete file with fix for AI Manual Guide

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface AnalysisResult {
  url: string;
  domain: string;
  issues: string[];
  goodFindings: string[];
  recommendations: string[];
  issueCount: number;
  scanId: string;
  platform?: string;
  needsCredentials?: boolean;
  status?: string;
  analysisCompleted: boolean;
  initialScore?: number;
}

interface AIAnalysisData {
  aeo: {
    score: number;
    featured_snippet_ready: boolean;
    recommendations: string[];
    issues: string[];
    goodFindings: string[];
  };
  geo: {
    score: number;
    local_seo_ready: boolean;
    recommendations: string[];
    issues: string[];
    goodFindings: string[];
  };
  aio: {
    score: number;
    ai_friendly: boolean;
    recommendations: string[];
    issues: string[];
    goodFindings: string[];
  };
}

interface AutomationResult {
  automationId: string;
  url: string;
  domain: string;
  status: string;
  createdAt: string;
  completedAt?: string;
  message?: string;
  fixesApplied?: string[];
  fixedCount?: number;
  error?: string;
  isCustomSite?: boolean;
  guideData?: any;
  newScore?: number;
  remainingIssues?: number;
  criticalRemaining?: number;
  recommendations?: string[];
  remainingIssuesList?: string[];
}

interface FixRequest {
  url: string;
  scanId: string;
  optimizationType: string;
  platform?: string;
  credentials?: any;
  fixType?: 'auto_fix' | 'ai_guide';
}

const BACKEND_URL = (import.meta as any).env?.VITE_BACKEND_URL || 'https://ai-seo-backend-4e7z.onrender.com';

const UrlAnalyzer: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [url, setUrl] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isFixing, setIsFixing] = useState<boolean>(false);
  const [showAnalysis, setShowAnalysis] = useState<boolean>(false);
  const [showResults, setShowResults] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [automationResult, setAutomationResult] = useState<AutomationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pollingRef, setPollingRef] = useState<NodeJS.Timeout | null>(null);
  const [showCredentialModal, setShowCredentialModal] = useState<boolean>(false);
  const [pendingScanId, setPendingScanId] = useState<string | null>(null);
  const [hasActiveSubscription, setHasActiveSubscription] = useState<boolean>(false);
  const [trialData, setTrialData] = useState<any>(null);
  const [, setIsAuthenticated] = useState<boolean>(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState<boolean>(false);
  const [pendingFixAction, setPendingFixAction] = useState<{ type: string; fixType?: 'auto_fix' | 'ai_guide' } | null>(null);
  
  const [aiAnalysis, setAIAnalysis] = useState<AIAnalysisData | null>(null);
  const [activeTab, setActiveTab] = useState<'seo' | 'aeo' | 'geo' | 'aio'>('seo');
  const [selectedOptimizationType, setSelectedOptimizationType] = useState<string>('seo');
  const [isFixingInProgress, setIsFixingInProgress] = useState<boolean>(false);
  
  const [selectedFixType, setSelectedFixType] = useState<'auto_fix' | 'ai_guide'>('auto_fix');
  const [showFixTypeSelector, setShowFixTypeSelector] = useState<boolean>(false);
  
  const [credentials, setCredentials] = useState({
    wordpress: {
      siteUrl: '',
      username: '',
      password: '',
      apiKey: ''
    },
    shopify: {
      storeUrl: '',
      apiKey: '',
      accessToken: ''
    },
    custom: {
      host: '',
      username: '',
      password: '',
      port: '21',
      rootPath: '/public_html'
    }
  });
  
  const [fixingProgress, setFixingProgress] = useState<number>(0);
  const [currentStepText, setCurrentStepText] = useState<string>('');

  const fixingSteps = [
    { text: "🔐 Analyzing SEO issues...", progress: 10, time: 8000 },
    { text: "📝 Preparing optimization strategy...", progress: 25, time: 10000 },
    { text: "🖼️ Processing images and media...", progress: 40, time: 12000 },
    { text: "📊 Optimizing content structure...", progress: 55, time: 10000 },
    { text: "🔗 Fixing links and navigation...", progress: 70, time: 10000 },
    { text: "⚡ Improving page speed...", progress: 85, time: 12000 },
    { text: "✅ Applying final optimizations...", progress: 100, time: 8000 }
  ];

  // ========== TOKEN REFRESH HELPER ==========
  const refreshToken = async (): Promise<string | null> => {
    try {
      const currentToken = localStorage.getItem('token');
      if (!currentToken) return null;
      
      const response = await fetch(`${BACKEND_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${currentToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        console.log('❌ Token refresh failed:', response.status);
        return null;
      }
      
      const data = await safeParseJSON(response);
      if (data.token) {
        localStorage.setItem('token', data.token);
        console.log('✅ Token refreshed successfully');
        return data.token;
      }
      return null;
    } catch (error) {
      console.error('Token refresh error:', error);
      return null;
    }
  };

  // ========== SAFE JSON PARSING ==========
  const safeParseJSON = async (response: Response) => {
    const rawText = await response.text();
    const cleanText = rawText.replace(/^\uFEFF/, '').trim();
    if (!cleanText) {
      throw new Error('Empty response received from server');
    }
    try {
      return JSON.parse(cleanText);
    } catch (error) {
      console.error('Failed to parse JSON. Raw response:', rawText);
      throw new Error('Invalid JSON response from server');
    }
  };

  // ========== CHECK AUTHENTICATION ==========
  const checkAuthentication = () => {
    const token = localStorage.getItem('token');
    setIsAuthenticated(!!token);
    return !!token;
  };

  // ========== CHECK SUBSCRIPTION STATUS ==========
  const checkSubscriptionStatus = async (): Promise<{ hasSubscription: boolean; trialData?: any }> => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setHasActiveSubscription(false);
        return { hasSubscription: false };
      }

      const response = await fetch(`${BACKEND_URL}/api/payment/subscription/status`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        if (response.status === 401) {
          console.log('🔄 Token expired, attempting refresh...');
          const newToken = await refreshToken();
          if (newToken) {
            const retryResponse = await fetch(`${BACKEND_URL}/api/payment/subscription/status`, {
              headers: {
                'Authorization': `Bearer ${newToken}`
              }
            });
            if (retryResponse.ok) {
              const data = await retryResponse.json();
              const hasSubscription = data.has_active_subscription === true;
              setHasActiveSubscription(hasSubscription);
              return { 
                hasSubscription, 
                trialData: data.free_trial || null 
              };
            }
          }
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setHasActiveSubscription(false);
          return { hasSubscription: false };
        }
        setHasActiveSubscription(false);
        return { hasSubscription: false };
      }

      const data = await safeParseJSON(response);
      const hasSubscription = data.has_active_subscription === true;
      setHasActiveSubscription(hasSubscription);
      
      return { 
        hasSubscription, 
        trialData: data.free_trial || null 
      };
      
    } catch (error) {
      console.error('Error checking subscription:', error);
      setHasActiveSubscription(false);
      return { hasSubscription: false };
    }
  };

  // ========== START FREE TRIAL ==========
  const startFreeTrial = async (): Promise<boolean> => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setShowLoginPrompt(true);
        return false;
      }

      console.log('🔄 Starting free trial...');
      
      const response = await fetch(`${BACKEND_URL}/api/payment/start-free-trial`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('📥 Free trial response status:', response.status);

      const data = await safeParseJSON(response);
      console.log('📦 Free trial response data:', data);

      if (data.success === true) {
        if (data.token) {
          console.log('🔄 Updating token with new one from trial response');
          localStorage.setItem('token', data.token);
          
          if (data.user) {
            localStorage.setItem('user', JSON.stringify(data.user));
          }
        }
        
        setHasActiveSubscription(true);
        if (data.trialData) {
          setTrialData(data.trialData);
        }
        setError(null);
        console.log('✅ Free trial started successfully!');
        return true;
      } else {
        if (data.requires_relogin) {
          console.log('🔄 Re-login required, redirecting...');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setShowLoginPrompt(true);
          return false;
        }
        
        const errorMsg = data.message || data.error || 'Failed to start free trial. Please try again.';
        setError(errorMsg);
        console.error('❌ Free trial failed:', errorMsg);
        return false;
      }
      
    } catch (error) {
      console.error('❌ Error starting free trial:', error);
      setError(error instanceof Error ? error.message : 'Failed to start free trial. Please try again.');
      return false;
    }
  };

  // ========== CHECK SUBSCRIPTION & TRIAL STATUS ==========
  const checkSubscriptionAndTrialStatus = async () => {
    const result = await checkSubscriptionStatus();
    if (result.trialData) {
      setTrialData(result.trialData);
    }
    return result;
  };

  // ========== RENDER FREE TRIAL BANNER ==========
  const renderTrialBanner = () => {
    if (!trialData) return null;
    
    if (hasActiveSubscription) {
      return (
        <div style={{
          background: 'rgba(16,185,129,0.15)',
          border: '1px solid #10b981',
          borderRadius: '12px',
          padding: '12px 20px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <span style={{ color: '#10b981', fontSize: '14px' }}>
            ✅ <strong>Premium Active</strong> - Your subscription is active!
          </span>
          <span style={{ color: '#94a3b8', fontSize: '12px' }}>
            {trialData.plan?.toUpperCase() || 'Professional'}
          </span>
        </div>
      );
    }

    if (trialData.is_expired || trialData.free_trial_used) {
      return (
        <div style={{
          background: 'rgba(239,68,68,0.15)',
          border: '1px solid #ef4444',
          borderRadius: '12px',
          padding: '12px 20px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <span style={{ color: '#ef4444', fontSize: '14px' }}>
            ⚠️ <strong>Trial Expired</strong> - {trialData.message || 'Your free trial has ended. Subscribe to continue with SEOSPS'}
          </span>
          <a 
            href="/pricing" 
            style={{
              background: '#ef4444',
              color: 'white',
              padding: '6px 16px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontSize: '14px',
              fontWeight: '500'
            }}
          >
            Subscribe Now
          </a>
        </div>
      );
    }

    if (trialData.days_remaining > 0) {
      const isUrgent = trialData.days_remaining <= 3;
      const bgColor = isUrgent ? 'rgba(245,158,11,0.15)' : 'rgba(30,144,255,0.15)';
      const borderColor = isUrgent ? '#f59e0b' : '#1e90ff';
      const textColor = isUrgent ? '#f59e0b' : '#1e90ff';
      const buttonBg = isUrgent ? '#f59e0b' : '#1e90ff';

      return (
        <div style={{
          background: bgColor,
          border: `1px solid ${borderColor}`,
          borderRadius: '12px',
          padding: '12px 20px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <span style={{ color: textColor, fontSize: '14px' }}>
            {isUrgent ? '⏰' : '🎉'} <strong>Free Trial</strong> - {isUrgent 
              ? `Only ${trialData.days_remaining} day${trialData.days_remaining > 1 ? 's' : ''} left!` 
              : `${trialData.days_remaining} days remaining`}
          </span>
          <a 
            href="/pricing" 
            style={{
              background: buttonBg,
              color: 'white',
              padding: '6px 16px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontSize: '14px',
              fontWeight: '500'
            }}
          >
            {isUrgent ? 'Subscribe Now' : 'Upgrade'}
          </a>
        </div>
      );
    }

    return null;
  };

  // ========== RENDER LOGIN PROMPT MODAL ==========
  const LoginPromptModal = () => (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1001,
      backdropFilter: 'blur(5px)'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #1a1a2e, #16213e)',
        borderRadius: '20px',
        padding: '40px',
        maxWidth: '450px',
        width: '90%',
        border: '1px solid rgba(30,144,255,0.3)',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '48px', marginBottom: '15px' }}>🔐</div>
        <h3 style={{ color: '#1e90ff', marginBottom: '10px' }}>Login Required</h3>
        <p style={{ color: '#94a3b8', marginBottom: '20px', fontSize: '14px' }}>
          Please login or sign up to start your 7-day free trial and fix your SEO issues.
        </p>
        <div style={{ display: 'flex', gap: '12px', flexDirection: 'column' }}>
          <button
            onClick={() => {
              setShowLoginPrompt(false);
              sessionStorage.setItem('pendingAnalysis', JSON.stringify({
                result: analysisResult,
                aiAnalysis: aiAnalysis,
                url: url,
                scanId: analysisResult?.scanId,
                optimizationType: selectedOptimizationType,
                fixType: pendingFixAction?.fixType || 'auto_fix',
                timestamp: Date.now()
              }));
              navigate('/login', { 
                state: { 
                  from: 'analyzer',
                  scanId: analysisResult?.scanId,
                  url: url,
                  returnTo: '/analyzer'
                } 
              });
            }}
            style={{
              width: '100%',
              padding: '14px',
              background: 'linear-gradient(135deg, #1e90ff, #3b82f6)',
              border: 'none',
              borderRadius: '10px',
              color: 'white',
              fontWeight: 'bold',
              fontSize: '16px',
              cursor: 'pointer'
            }}
          >
            Login / Sign Up
          </button>
          <button
            onClick={() => setShowLoginPrompt(false)}
            style={{
              width: '100%',
              padding: '14px',
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '10px',
              color: '#94a3b8',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );

  // ========== EFFECTS ==========
  useEffect(() => {
    checkAuthentication();
    checkSubscriptionAndTrialStatus();

    const pending = sessionStorage.getItem('pendingAnalysis');
    if (pending && !analysisResult && !isAnalyzing) {
      try {
        const data = JSON.parse(pending);
        if (Date.now() - data.timestamp < 30 * 60 * 1000) {
          setAnalysisResult(data.result);
          if (data.aiAnalysis) {
            setAIAnalysis(data.aiAnalysis);
          }
          setUrl(data.url);
          setShowAnalysis(true);
          if (hasActiveSubscription) {
            setShowFixTypeSelector(true);
          }
          console.log('✅ Restored analysis result from sessionStorage');
          sessionStorage.removeItem('pendingAnalysis');
        } else {
          sessionStorage.removeItem('pendingAnalysis');
        }
      } catch (e) {
        console.error('Failed to restore analysis:', e);
        sessionStorage.removeItem('pendingAnalysis');
      }
    }
    
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment_status');
    const scanId = urlParams.get('scan_id');
    const sessionId = urlParams.get('session_id');
    
    if (paymentStatus === 'success' && (scanId || sessionId)) {
      const pending = sessionStorage.getItem('pendingAnalysis');
      if (pending) {
        try {
          const data = JSON.parse(pending);
          setPendingScanId(data.scanId);
          setAnalysisResult(data.result);
          if (data.aiAnalysis) {
            setAIAnalysis(data.aiAnalysis);
          }
          setUrl(data.url);
          setShowAnalysis(true);
          checkSubscriptionStatus().then((subscriptionStatus) => {
            if (subscriptionStatus) {
              setShowFixTypeSelector(true);
              setShowCredentialModal(true);
            }
          });
          sessionStorage.removeItem('pendingAnalysis');
        } catch (e) {
          console.error('Failed to parse pending analysis:', e);
          sessionStorage.removeItem('pendingAnalysis');
        }
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    
    if (location.state?.paymentSuccess) {
      if (location.state.scanId) {
        setPendingScanId(location.state.scanId);
      }
      checkSubscriptionStatus().then((hasSubscription) => {
        if (hasSubscription) {
          setShowFixTypeSelector(true);
          setShowCredentialModal(true);
        }
      });
      navigate(location.pathname, { replace: true });
    }
  }, [location]);

  useEffect(() => {
    const checkTrial = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        setIsAuthenticated(true);
        const result = await checkSubscriptionStatus();
        if (result.trialData) {
          setTrialData(result.trialData);
        }
      } else {
        setIsAuthenticated(false);
      }
    };
    
    checkTrial();
    const interval = setInterval(checkTrial, 3600000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (pollingRef) clearInterval(pollingRef);
    };
  }, [pollingRef]);

  // ========== HELPER FUNCTIONS ==========
  const validateUrl = (urlString: string): boolean => {
    try {
      const urlPattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
      return urlPattern.test(urlString);
    } catch {
      return false;
    }
  };

  const formatUrl = (urlString: string): string => {
    try {
      let formattedUrl = urlString.trim();
      if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
        formattedUrl = `https://${formattedUrl}`;
      }
      return formattedUrl;
    } catch {
      return urlString;
    }
  };

  const extractDomain = (url: string): string => {
    return url.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  };

  const getAuthToken = (): string | null => {
    return localStorage.getItem('token');
  };

  const startFixingProgress = () => {
    let stepIndex = 0;
    setFixingProgress(0);
    
    const runStep = () => {
      if (stepIndex < fixingSteps.length) {
        setCurrentStepText(fixingSteps[stepIndex].text);
        setFixingProgress(fixingSteps[stepIndex].progress);
        stepIndex++;
        setTimeout(runStep, fixingSteps[stepIndex - 1].time);
      }
    };
    
    runStep();
  };

  // ========== SAVE SCAN TO DATABASE ==========
  const saveScanToDatabase = async (scanData: {
    url: string;
    score: number;
    issuesFound: number;
    issuesFixed: number;
    criticalIssues: number;
    recommendations: string[];
    issues: string[];
    fixedIssues: string[];
    trafficPotential: string;
    beforeScore: number;
  }): Promise<string | null> => {
    try {
      const token = getAuthToken();
      if (!token) {
        console.log('⚠️ No token found, scan will not be saved to database');
        return null;
      }

      console.log('💾 Saving scan to database...');
      
      const response = await fetch(`${BACKEND_URL}/api/seo/save-scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(scanData)
      });

      if (!response.ok) {
        console.log('⚠️ Failed to save scan:', response.status);
        return null;
      }

      const data = await safeParseJSON(response);
      console.log('✅ Scan saved successfully:', data);
      
      // Return the scan ID from the response
      return data.data?.id || data.id || null;
      
    } catch (error) {
      console.error('❌ Error saving scan:', error);
      return null;
    }
  };

  // ========== ANALYZE WEBSITE ==========
  const analyzeWebsite = async () => {
    try {
      const trimmedUrl = url.trim();
      if (!trimmedUrl) {
        setError('Please enter your website URL');
        return;
      }
      
      if (!validateUrl(trimmedUrl)) {
        setError('Please enter a valid URL (e.g., example.com)');
        return;
      }
      
      const formattedUrl = formatUrl(trimmedUrl);
      setIsAnalyzing(true);
      setError(null);
      setShowAnalysis(false);
      setShowResults(false);
      setAnalysisResult(null);
      setAIAnalysis(null);
      setShowFixTypeSelector(false);
      
      console.log('📤 Sending analysis request to:', `${BACKEND_URL}/api/seo/analyze`);
      
      const response = await fetch(`${BACKEND_URL}/api/seo/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: formattedUrl })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Server error:', errorText);
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await safeParseJSON(response);
      console.log('📦 Full API response:', JSON.stringify(data, null, 2));

      if (data.data?.status === 'completed' || data.status === 'completed') {
        console.log('✅ Analysis already completed in response');
        processRealAnalysisData(data, formattedUrl);
        return;
      }

      let automationId: string | null = null;
      
      if (data.data?.automationId) {
        automationId = data.data.automationId;
      } else if (data.automationId) {
        automationId = data.automationId;
      } else if (data.id) {
        automationId = data.id;
      } else if (data.data?.id) {
        automationId = data.data.id;
      }

      if (!automationId) {
        if (data.data?.fixes_applied || data.fixes_applied || data.data?.issues || data.issues) {
          console.log('✅ Processing analysis data directly');
          processRealAnalysisData(data, formattedUrl);
          return;
        }
        throw new Error('No analysis ID received from server');
      }

      console.log('✅ Analysis started with ID:', automationId);
      startPollingForAnalysisResults(automationId, formattedUrl);

    } catch (error) {
      console.error('❌ Analysis error:', error);
      setError(error instanceof Error ? error.message : 'Failed to analyze website. Please try again.');
      setIsAnalyzing(false);
    }
  };

  // ========== PROCESS REAL BACKEND DATA ==========
  const processRealAnalysisData = (data: any, analyzedUrl: string) => {
    console.log('🔄 Processing analysis data:', data);
    
    const result = data.data || data;
    
    let items = result.fixes_applied || result.fixes || result.issues || result.issues_found || [];
    
    if (!Array.isArray(items)) {
      if (typeof items === 'string') {
        items = items.split(',').map((s: string) => s.trim());
      } else if (items && typeof items === 'object') {
        items = Object.values(items).filter((v: any) => typeof v === 'string');
      } else {
        items = [];
      }
    }
    
    if (Array.isArray(items)) {
      items = items.filter((item: string) => {
        return item && typeof item === 'string' && item.length < 500;
      });
    }
    
    if (items.length === 0) {
      items = ['No critical SEO issues found on your website'];
    }
    
    const goodFindings: string[] = [];
    const actualIssues: string[] = [];
    
    for (const item of items) {
      const trimmedItem = item.trim();
      if (trimmedItem.startsWith('⚠️') || trimmedItem.startsWith('❌') || trimmedItem.startsWith('🔴')) {
        actualIssues.push(trimmedItem);
      } else {
        if (!trimmedItem.startsWith('✅') && !trimmedItem.startsWith('🟢')) {
          goodFindings.push(`✅ ${trimmedItem}`);
        } else {
          goodFindings.push(trimmedItem);
        }
      }
    }
    
    let platform = 'custom';
    const domain = result.domain || extractDomain(analyzedUrl);
    const domainLower = domain.toLowerCase();
    
    if (domainLower.includes('shopify') || domainLower.includes('myshopify')) {
      platform = 'shopify';
    } else if (domainLower.includes('wordpress') || domainLower.includes('wp')) {
      platform = 'wordpress';
    }
    
    if (result.platform) {
      const backendPlatform = result.platform.toLowerCase();
      if (backendPlatform === 'wordpress' || backendPlatform === 'shopify') {
        platform = backendPlatform;
      }
    }
    
    // ✅ FIX: Use a REAL scan ID if available, otherwise generate one
    let scanId = result.scanId || result.automationId || result.id;
    
    // If no real scan ID, generate a temporary one
    if (!scanId) {
      scanId = `scan_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
      console.log('⚠️ No scan ID from backend, generated temporary:', scanId);
    }
    
    const analysis: AnalysisResult = {
      url: analyzedUrl,
      domain: domain,
      issues: actualIssues,
      goodFindings: goodFindings,
      recommendations: result.recommendations || [],
      issueCount: actualIssues.length,
      scanId: scanId,
      platform: platform,
      needsCredentials: platform !== 'custom',
      status: 'completed',
      analysisCompleted: true,
      initialScore: result.initialScore || result.score || result.seo_score || 50
    };
    
    setAnalysisResult(analysis);
    
    const aeoData = result.aeo || result.AEO || null;
    const geoData = result.geo || result.GEO || null;
    const aioData = result.aio || result.AIO || null;
    
    let parsedAIAnalysis: AIAnalysisData | null = null;
    
    if (aeoData || geoData || aioData) {
      console.log('✅ Using REAL AEO/GEO/AIO data from backend');
      parsedAIAnalysis = {
        aeo: aeoData || { 
          score: 0, 
          featured_snippet_ready: false, 
          recommendations: [], 
          issues: ['No AEO data available from backend'], 
          goodFindings: [] 
        },
        geo: geoData || { 
          score: 0, 
          local_seo_ready: false, 
          recommendations: [], 
          issues: ['No GEO data available from backend'], 
          goodFindings: [] 
        },
        aio: aioData || { 
          score: 0, 
          ai_friendly: false, 
          recommendations: [], 
          issues: ['No AIO data available from backend'], 
          goodFindings: [] 
        }
      };
      setAIAnalysis(parsedAIAnalysis);
    } else {
      console.warn('⚠️ No AEO/GEO/AIO data from backend');
      setAIAnalysis(null);
    }
    
    setShowAnalysis(true);
    setIsAnalyzing(false);
    
    // ✅ CRITICAL FIX: Save scan to database if user is authenticated
    const token = getAuthToken();
    if (token) {
      console.log('💾 Attempting to save scan to database with ID:', scanId);
      
      // Save the scan to database so it can be used for guide generation
      saveScanToDatabase({
        url: analyzedUrl,
        score: analysis.initialScore || 50,
        issuesFound: actualIssues.length,
        issuesFixed: 0,
        criticalIssues: actualIssues.filter(i => i.includes('❌') || i.includes('Critical')).length,
        recommendations: result.recommendations || [],
        issues: actualIssues,
        fixedIssues: [],
        trafficPotential: 'Medium',
        beforeScore: 50
      }).then((savedScanId) => {
        if (savedScanId) {
          console.log('✅ Scan saved to database with ID:', savedScanId);
          // Update the analysis result with the real scan ID
          setAnalysisResult(prev => prev ? { ...prev, scanId: savedScanId } : null);
          // Also update the pending data
          sessionStorage.setItem('pendingAnalysis', JSON.stringify({
            result: { ...analysis, scanId: savedScanId },
            aiAnalysis: parsedAIAnalysis,
            url: analyzedUrl,
            scanId: savedScanId,
            timestamp: Date.now()
          }));
        } else {
          console.log('⚠️ Scan not saved to database - guide may not work');
        }
      });
    } else {
      console.log('⚠️ User not authenticated - scan not saved to database');
    }
    
    sessionStorage.setItem('pendingAnalysis', JSON.stringify({
      result: analysis,
      aiAnalysis: parsedAIAnalysis,
      url: analyzedUrl,
      scanId: scanId,
      timestamp: Date.now()
    }));
  };

  // ========== START POLLING FOR ANALYSIS RESULTS ==========
  const startPollingForAnalysisResults = (id: string, analyzedUrl: string) => {
    if (pollingRef) clearInterval(pollingRef);
    
    let pollCount = 0;
    const maxPolls = 60;
    
    const poll = async () => {
      pollCount++;
      
      try {
        console.log(`🔍 Polling analysis result (attempt ${pollCount}) for ID: ${id}`);
        
        const response = await fetch(`${BACKEND_URL}/api/seo/result/${id}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        });

        console.log('📥 Response status:', response.status);

        if (response.status === 404) {
          console.log('⏳ Analysis not found yet, waiting...');
          return;
        }

        if (!response.ok) {
          const errorText = await response.text();
          console.error('❌ Response error:', response.status, errorText);
          throw new Error(`Server error: ${response.status} - ${errorText}`);
        }

        const data = await safeParseJSON(response);
        console.log('📦 Parsed response:', JSON.stringify(data, null, 2));
        
        const result = data.data || data;
        const status = result.status || data.status || result.state || '';
        
        const isCompleted = status === 'completed' || status === 'done' || status === 'finished' || status === 'success';
        const isFailed = status === 'failed' || status === 'error';
        
        if (isCompleted) {
          console.log('✅ Analysis completed! Processing results...');
          processRealAnalysisData(data, analyzedUrl);
          if (pollingRef) clearInterval(pollingRef);
          setIsAnalyzing(false);
          return;
        }
        
        if (isFailed) {
          console.error('❌ Analysis failed:', result.error || result.message);
          throw new Error(result.error || result.message || 'Analysis failed');
        }
        
        const hasData = result.fixes_applied || result.issues || result.fixes || result.issues_found || result.data;
        if (hasData) {
          console.log('✅ Analysis data found, processing even without explicit completion status');
          processRealAnalysisData(data, analyzedUrl);
          if (pollingRef) clearInterval(pollingRef);
          setIsAnalyzing(false);
          return;
        }
        
        if (pollCount >= maxPolls) {
          console.log('⚠️ Max polling attempts reached, checking for any available data...');
          if (result && Object.keys(result).length > 0) {
            processRealAnalysisData(data, analyzedUrl);
          } else {
            throw new Error('Analysis timed out. Please try again.');
          }
          if (pollingRef) clearInterval(pollingRef);
          setIsAnalyzing(false);
          return;
        }
        
        console.log(`⏳ Analysis still in progress (attempt ${pollCount}/${maxPolls})...`);
        
      } catch (error) {
        console.error('❌ Polling error:', error);
        if (pollCount >= maxPolls) {
          setError(error instanceof Error ? error.message : 'Failed to get analysis results');
          setIsAnalyzing(false);
          if (pollingRef) clearInterval(pollingRef);
        }
      }
    };

    const interval = setInterval(poll, 3000);
    setPollingRef(interval);
    poll();
  };

  // ========== FIXED: GENERATE AI MANUAL GUIDE ==========
  const generateAIManualGuide = async (scanId: string, optimizationType: string) => {
    try {
      const token = getAuthToken();
      if (!token) {
        setShowLoginPrompt(true);
        return;
      }

      // ✅ CRITICAL FIX: Validate scanId
      if (!scanId || scanId.startsWith('scan_') && scanId.includes('_')) {
        console.log('⚠️ Invalid or temporary scanId detected:', scanId);
        
        // Try to get the real scan ID from the analysis result
        if (analysisResult?.scanId && !analysisResult.scanId.startsWith('scan_')) {
          scanId = analysisResult.scanId;
          console.log('✅ Using real scanId from analysisResult:', scanId);
        } else {
          // Show error to user
          setError('⚠️ Please run a new scan to generate an AI Manual Guide. The current scan was not saved to the database.');
          setIsFixing(false);
          return;
        }
      }

      setIsFixing(true);
      startFixingProgress();

      console.log('📋 Generating AI guide for scanId:', scanId);
      console.log('📋 URL:', analysisResult?.url);
      console.log('📋 Issues:', analysisResult?.issues);
      console.log('📋 Score:', analysisResult?.initialScore);

      const response = await fetch(`${BACKEND_URL}/api/seo/generate-guide`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          scanId: scanId,
          optimizationType: optimizationType,
          url: analysisResult?.url || '',
          issues: analysisResult?.issues || [],
          score: analysisResult?.initialScore || 0
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate AI guide');
      }

      const data = await response.json();
      console.log('📦 AI Guide API Response:', data);

      // Extract guide data from response
      let guideDataToPass = data.guideData || data.data || data;
      
      // If the response has recommendations directly, use that
      if (data.recommendations && !guideDataToPass.recommendations) {
        guideDataToPass = {
          recommendations: data.recommendations,
          estimatedTimeline: data.estimatedTimeline || '2-4 weeks',
          effortLevel: data.effortLevel || 'Medium',
          guideSource: data.guideSource || 'manual',
          generatedAt: data.generatedAt || new Date().toISOString(),
          scanId: scanId
        };
      }

      // ✅ FIX: Ensure guide data has recommendations even if empty
      if (!guideDataToPass.recommendations || guideDataToPass.recommendations.length === 0) {
        console.warn('⚠️ No recommendations in guide data, using fallback');
        guideDataToPass = {
          recommendations: [
            {
              title: '✅ Your Website is Already Optimized!',
              description: 'No critical SEO issues found. Keep monitoring your website regularly for best results.',
              priority: 'Low',
              actionItems: [
                '📊 Continue monitoring your website regularly',
                '🔍 Check keyword rankings monthly',
                '📝 Update content periodically',
                '🔗 Build quality backlinks',
                '📈 Track organic traffic growth',
                '🔄 Run monthly SEO scans to catch new issues'
              ],
              source: 'manual-fallback'
            }
          ],
          estimatedTimeline: '2-4 weeks',
          effortLevel: 'Medium',
          guideSource: 'manual-fallback',
          generatedAt: new Date().toISOString(),
          scanId: scanId
        };
      }

      console.log('📋 Final guide data to pass to dashboard:', guideDataToPass);

      // ✅ Navigate to dashboard with guide data
      navigate('/dashboard', { 
        state: { 
          guideData: guideDataToPass,
          scanId: scanId,
          url: analysisResult?.url || '',
          guideGenerated: true,
          guideSource: guideDataToPass.guideSource || 'manual',
          fromAnalyzer: true
        } 
      });

      setIsFixing(false);
      setShowFixTypeSelector(false);

    } catch (error) {
      console.error('Error generating AI guide:', error);
      setError(error instanceof Error ? error.message : 'Failed to generate AI manual guide');
      setIsFixing(false);
    }
  };

  // ========== HANDLE FIX REQUEST ==========
  const handleFixRequest = async (optimizationType: string = 'seo', fixType?: 'auto_fix' | 'ai_guide') => {
    if (!analysisResult || !analysisResult.scanId) {
      setError('No analysis data available. Please run analysis again.');
      return;
    }
    
    setSelectedOptimizationType(optimizationType);
    setIsFixingInProgress(true);
    
    const fixTypeToUse = fixType || selectedFixType;
    setPendingFixAction({ type: optimizationType, fixType: fixTypeToUse });
    
    try {
      const token = getAuthToken();
      if (!token) {
        setShowLoginPrompt(true);
        setIsFixingInProgress(false);
        return;
      }

      setIsAuthenticated(true);

      console.log('🔍 Checking subscription/trial status...');
      const status = await checkSubscriptionStatus();
      console.log('📊 Subscription status:', status);
      
      if (!status.hasSubscription && (!status.trialData || status.trialData.is_expired || status.trialData.free_trial_used)) {
        console.log('🔄 No active subscription/trial, starting free trial...');
        const trialStarted = await startFreeTrial();
        
        if (trialStarted) {
          console.log('✅ Trial started successfully, refreshing token...');
          
          const newToken = localStorage.getItem('token');
          if (newToken) {
            const updatedStatus = await checkSubscriptionStatus();
            if (updatedStatus.hasSubscription || (updatedStatus.trialData && !updatedStatus.trialData.is_expired)) {
              setHasActiveSubscription(true);
              if (updatedStatus.trialData) {
                setTrialData(updatedStatus.trialData);
              }
              setShowFixTypeSelector(true);
              setIsFixingInProgress(false);
              return;
            }
          }
        }
        
        setIsFixingInProgress(false);
        return;
      }
      
      const updatedStatus = await checkSubscriptionStatus();
      if (!updatedStatus.hasSubscription && (!updatedStatus.trialData || updatedStatus.trialData.is_expired || updatedStatus.trialData.free_trial_used)) {
        setError('Trial expired. Please subscribe to continue.');
        setIsFixingInProgress(false);
        navigate('/pricing');
        return;
      }
      
      setHasActiveSubscription(true);
      if (updatedStatus.trialData) {
        setTrialData(updatedStatus.trialData);
      }
      
      setShowFixTypeSelector(true);
      
      // ========== CRITICAL: Handle AI Guide ==========
      if (fixTypeToUse === 'ai_guide') {
        console.log('📋 Generating AI Manual Guide...');
        await generateAIManualGuide(analysisResult.scanId, optimizationType);
        return;
      }
      
      setShowCredentialModal(true);
      
    } catch (error) {
      console.error('❌ Error in fix request:', error);
      setError(error instanceof Error ? error.message : 'Failed to process fix request');
    } finally {
      setIsFixingInProgress(false);
    }
  };

  // ========== START FIX WITH CREDENTIALS ==========
  const startFixWithCredentials = async () => {
    setShowCredentialModal(false);
    
    const scanIdToUse = pendingScanId || analysisResult?.scanId;
    
    if (!scanIdToUse) {
      setError('No analysis data available. Please run analysis again.');
      return;
    }
    
    if (selectedFixType === 'ai_guide') {
      await generateAIManualGuide(scanIdToUse, selectedOptimizationType);
      return;
    }
    
    if (analysisResult?.platform === 'wordpress') {
      if (!credentials.wordpress.siteUrl || !credentials.wordpress.username || !credentials.wordpress.password) {
        setError('Please enter all WordPress credentials');
        setShowCredentialModal(true);
        return;
      }
    } else if (analysisResult?.platform === 'shopify') {
      if (!credentials.shopify.storeUrl || !credentials.shopify.apiKey || !credentials.shopify.accessToken) {
        setError('Please enter all Shopify credentials');
        setShowCredentialModal(true);
        return;
      }
    } else if (analysisResult?.platform === 'custom') {
      if (!credentials.custom.host || !credentials.custom.username || !credentials.custom.password) {
        setError('Please enter all FTP/SFTP credentials (Host, Username, Password)');
        setShowCredentialModal(true);
        return;
      }
    }
    
    await startRealFixProcess(scanIdToUse, selectedOptimizationType, 'auto_fix');
  };

  // ========== START REAL FIX PROCESS ==========
  const startRealFixProcess = async (scanId: string, optimizationType: string, fixType: 'auto_fix' | 'ai_guide' = 'auto_fix') => {
    if (!analysisResult) {
      setError('No analysis data available. Please run analysis again.');
      return;
    }
    
    setShowAnalysis(false);
    setIsFixing(true);
    startFixingProgress();
    
    try {
      const formattedUrl = formatUrl(url);
      const token = getAuthToken();
      
      const requestBody: FixRequest = {
        url: formattedUrl,
        scanId: scanId,
        optimizationType: optimizationType,
        platform: analysisResult.platform || 'custom',
        fixType: fixType
      };
      
      if (fixType === 'auto_fix') {
        if (analysisResult.platform === 'wordpress') {
          requestBody.credentials = {
            siteUrl: credentials.wordpress.siteUrl,
            username: credentials.wordpress.username,
            password: credentials.wordpress.password,
            apiKey: credentials.wordpress.apiKey
          };
        } else if (analysisResult.platform === 'shopify') {
          requestBody.credentials = {
            storeUrl: credentials.shopify.storeUrl,
            apiKey: credentials.shopify.apiKey,
            accessToken: credentials.shopify.accessToken
          };
        } else if (analysisResult.platform === 'custom') {
          requestBody.credentials = {
            host: credentials.custom.host,
            username: credentials.custom.username,
            password: credentials.custom.password,
            port: credentials.custom.port || '21',
            rootPath: credentials.custom.rootPath || '/public_html'
          };
        }
      }
      
      console.log(`📤 Starting REAL fix process for ${optimizationType} with fixType: ${fixType}`);
      
      const response = await fetch(`${BACKEND_URL}/api/seo/automate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Fix request error:', errorText);
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await safeParseJSON(response);
      console.log('📦 Fix response:', data);
      
      if (data.data?.status === 'completed' || data.status === 'completed') {
        console.log('✅ Fix already completed in response');
        processFixResults(data);
        return;
      }
      
      const automationId = data.data?.automationId || data.automationId || data.data?.id || data.id;
      if (automationId) {
        startPollingForFixResults(automationId);
      } else if (data.data?.fixes_applied || data.fixes_applied || data.data?.fixes || data.fixes) {
        processFixResults(data);
      } else {
        throw new Error('No fix ID received from server');
      }
      
    } catch (error) {
      console.error('Fix error:', error);
      setError(error instanceof Error ? error.message : 'Failed to start fixing process');
      setIsFixing(false);
    }
  };

  // ========== PROCESS REAL FIX RESULTS ==========
  const processFixResults = (data: any) => {
    console.log('🔄 Processing fix results:', data);
    
    const result = data.data || data;
    
    let fixesApplied = result.fixes_applied || result.fixes || result.applied_fixes || [];
    
    if (Array.isArray(fixesApplied)) {
      fixesApplied = fixesApplied.filter((f: string) => 
        f && typeof f === 'string' && f.length < 500
      );
    }
    
    const fixedCount = result.fixed_count || result.fixedCount || fixesApplied.length;
    
    const recommendations = result.recommendations || [];
    
    if (result.aeo || result.AEO || result.geo || result.GEO || result.aio || result.AIO) {
      const updatedAIAnalysis: AIAnalysisData = {
        aeo: {
          ...(aiAnalysis?.aeo || { score: 0, featured_snippet_ready: false, issues: [], goodFindings: [] }),
          recommendations: result.aeo?.recommendations || result.AEO?.recommendations || []
        },
        geo: {
          ...(aiAnalysis?.geo || { score: 0, local_seo_ready: false, issues: [], goodFindings: [] }),
          recommendations: result.geo?.recommendations || result.GEO?.recommendations || []
        },
        aio: {
          ...(aiAnalysis?.aio || { score: 0, ai_friendly: false, issues: [], goodFindings: [] }),
          recommendations: result.aio?.recommendations || result.AIO?.recommendations || []
        }
      };
      setAIAnalysis(updatedAIAnalysis);
    }
    
    if (analysisResult) {
      const updatedAnalysis = {
        ...analysisResult,
        initialScore: result.newScore || result.score || analysisResult.initialScore || 85,
        issues: result.remaining_issues || result.remainingIssues || analysisResult.issues
      };
      setAnalysisResult(updatedAnalysis);
    }
    
    setAutomationResult({ 
      ...result, 
      fixesApplied, 
      fixedCount,
      newScore: result.newScore || result.score || 85,
      recommendations: recommendations,
      isCustomSite: analysisResult?.platform === 'custom',
      guideData: result.guideData || null
    });
    setShowResults(true);
    setIsFixing(false);
    setFixingProgress(100);
    setShowFixTypeSelector(false);
    
    sessionStorage.removeItem('pendingAnalysis');
  };

  // ========== RESET ANALYSIS ==========
  const resetAnalysis = () => {
    setAnalysisResult(null);
    setAIAnalysis(null);
    setShowAnalysis(false);
    setShowResults(false);
    setAutomationResult(null);
    setUrl('');
    setError(null);
    setShowCredentialModal(false);
    setPendingScanId(null);
    setActiveTab('seo');
    setSelectedOptimizationType('seo');
    setIsFixingInProgress(false);
    setSelectedFixType('auto_fix');
    setShowFixTypeSelector(false);
    sessionStorage.removeItem('pendingAnalysis');
    console.log('🔄 Analysis reset, ready for new website');
  };

  // ========== START POLLING FOR FIX RESULTS ==========
  const startPollingForFixResults = (id: string) => {
    if (pollingRef) clearInterval(pollingRef);
    
    let pollCount = 0;
    const maxPolls = 60;
    
    const poll = async () => {
      pollCount++;
      
      try {
        console.log(`🔍 Polling fix result (attempt ${pollCount}) for ID: ${id}`);
        
        const token = getAuthToken();
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
        };
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch(`${BACKEND_URL}/api/seo/result/${id}`, {
          method: 'GET',
          headers: headers
        });

        if (response.status === 404) {
          console.log('⏳ Fix result not found yet, waiting...');
          return;
        }

        if (!response.ok) {
          throw new Error(`Failed to fetch result: ${response.status}`);
        }

        const data = await safeParseJSON(response);
        console.log('📦 Fix polling response:', JSON.stringify(data, null, 2));
        
        const result = data.data || data;
        const status = result.status || result.state || '';
        
        const isCompleted = status === 'completed' || status === 'done' || status === 'finished' || status === 'success';
        const isFailed = status === 'failed' || status === 'error';
        
        if (isCompleted) {
          console.log('✅ Fix completed! Processing results...');
          processFixResults(data);
          if (pollingRef) clearInterval(pollingRef);
          setIsFixing(false);
          return;
        }
        
        if (isFailed) {
          console.error('❌ Fix failed:', result.error || result.message);
          throw new Error(result.error || result.message || 'Fix process failed');
        }
        
        if (result.fixes_applied || result.fixes || result.applied_fixes) {
          console.log('✅ Fix data found, processing even without explicit completion status');
          processFixResults(data);
          if (pollingRef) clearInterval(pollingRef);
          setIsFixing(false);
          return;
        }
        
        if (pollCount >= maxPolls) {
          console.log('⚠️ Max polling attempts reached for fix');
          if (result.data || result) {
            processFixResults(data);
          } else {
            throw new Error('Fix process timed out. Please try again.');
          }
          if (pollingRef) clearInterval(pollingRef);
          setIsFixing(false);
          return;
        }
        
        console.log(`⏳ Fix still in progress (attempt ${pollCount}/${maxPolls})...`);
        
      } catch (error) {
        console.error('Polling error:', error);
        setError(error instanceof Error ? error.message : 'Failed to get fix results');
        setIsFixing(false);
        if (pollingRef) clearInterval(pollingRef);
      }
    };

    const interval = setInterval(poll, 3000);
    setPollingRef(interval);
    poll();
  };

  // ========== PROGRESS BAR ==========
  const ProgressBar = ({ progress, stepText, color }: { progress: number; stepText: string; color: string }) => (
    <div style={{ marginTop: '20px', width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <span style={{ fontSize: '14px', color: '#cbd5e1' }}>{stepText}</span>
        <span style={{ fontSize: '14px', fontWeight: 'bold', color: color }}>{progress}%</span>
      </div>
      <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
        <div style={{ width: `${progress}%`, height: '100%', background: color, borderRadius: '4px', transition: 'width 0.5s ease-in-out' }} />
      </div>
    </div>
  );

  const openDashboard = () => {
    navigate('/dashboard');
  };

  // ========== STYLES ==========
  const styles: { [key: string]: React.CSSProperties } = {
    tabsContainer: {
      marginTop: '25px'
    },
    tabsHeader: {
      display: 'flex',
      gap: '10px',
      marginBottom: '20px',
      flexWrap: 'wrap',
      borderBottom: '1px solid rgba(255,255,255,0.1)',
      paddingBottom: '15px'
    },
    tabButton: {
      padding: '10px 20px',
      borderRadius: '8px',
      border: '1px solid',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '500',
      transition: 'all 0.2s ease',
      background: 'transparent'
    },
    aiCard: {
      padding: '20px',
      background: 'rgba(16,185,129,0.08)',
      borderRadius: '12px',
      border: '1px solid rgba(16,185,129,0.3)'
    },
    aiHeader: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      marginBottom: '15px'
    },
    aiIcon: {
      fontSize: '32px'
    },
    aiTitle: {
      margin: 0,
      fontSize: '18px'
    },
    aiSubtitle: {
      color: '#94a3b8',
      fontSize: '13px',
      margin: '5px 0 0 0'
    },
    scoreGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
      gap: '15px',
      marginBottom: '20px'
    },
    scoreCard: {
      background: 'rgba(0,0,0,0.2)',
      padding: '15px',
      borderRadius: '8px'
    },
    scoreLabel: {
      color: '#94a3b8',
      fontSize: '12px'
    },
    scoreValue: {
      fontSize: '28px',
      fontWeight: 'bold',
      marginTop: '5px'
    },
    section: {
      marginBottom: '12px',
      padding: '12px',
      background: 'rgba(255,255,255,0.03)',
      borderRadius: '8px'
    },
    sectionTitle: {
      fontSize: '14px',
      fontWeight: 'bold',
      marginBottom: '8px'
    },
    item: {
      padding: '4px 0',
      fontSize: '13px',
      color: '#cbd5e1',
      borderBottom: '1px solid rgba(255,255,255,0.03)'
    },
    fixButton: {
      width: '100%',
      padding: '12px',
      marginTop: '15px',
      border: 'none',
      borderRadius: '8px',
      color: 'white',
      fontWeight: 'bold',
      cursor: 'pointer',
      fontSize: '16px',
      transition: 'all 0.2s ease'
    },
    seoCard: {
      padding: '20px',
      background: 'rgba(30,144,255,0.08)',
      borderRadius: '12px',
      border: '1px solid rgba(30,144,255,0.3)'
    },
    messageBox: {
      marginTop: '15px',
      padding: '12px 16px',
      background: 'linear-gradient(135deg, rgba(30, 144, 255, 0.1), rgba(16, 185, 129, 0.05))',
      borderRadius: '8px',
      textAlign: 'center',
      border: '1px solid rgba(30, 144, 255, 0.2)'
    },
    messageText: {
      color: '#1e90ff',
      margin: 0,
      fontSize: '13px'
    },
    buttonDisabled: {
      opacity: 0.6,
      cursor: 'not-allowed'
    },
    subscribeBadge: {
      display: 'inline-block',
      padding: '2px 12px',
      background: 'rgba(245,158,11,0.15)',
      borderRadius: '20px',
      fontSize: '12px',
      color: '#f59e0b',
      marginLeft: '8px'
    },
    activeBadge: {
      display: 'inline-block',
      padding: '2px 12px',
      background: 'rgba(16,185,129,0.15)',
      borderRadius: '20px',
      fontSize: '12px',
      color: '#10b981',
      marginLeft: '8px'
    },
    fixTypeSelector: {
      display: 'flex',
      gap: '12px',
      marginTop: '15px',
      padding: '15px',
      background: 'rgba(255,255,255,0.05)',
      borderRadius: '10px',
      border: '1px solid rgba(255,255,255,0.1)'
    },
    fixTypeOption: {
      flex: 1,
      padding: '12px 16px',
      borderRadius: '8px',
      border: '2px solid rgba(255,255,255,0.1)',
      cursor: 'pointer',
      textAlign: 'center',
      transition: 'all 0.2s ease',
      background: 'transparent',
      color: '#94a3b8'
    },
    fixTypeOptionSelected: {
      borderColor: '#1e90ff',
      background: 'rgba(30,144,255,0.1)',
      color: 'white'
    },
    fixTypeLabel: {
      fontSize: '14px',
      fontWeight: 'bold',
      display: 'block',
      marginBottom: '4px'
    },
    fixTypeDesc: {
      fontSize: '11px',
      color: '#94a3b8',
      display: 'block'
    },
    paidBadge: {
      display: 'inline-block',
      padding: '2px 10px',
      background: 'rgba(245,158,11,0.2)',
      borderRadius: '12px',
      fontSize: '10px',
      color: '#f59e0b',
      marginTop: '4px'
    },
    credentialInput: {
      width: '100%',
      padding: '12px',
      marginBottom: '12px',
      background: 'rgba(255,255,255,0.05)',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: '8px',
      color: 'white',
      fontSize: '14px',
      outline: 'none',
      transition: 'border-color 0.2s ease'
    },
    credentialInputFirst: {
      width: '100%',
      padding: '12px',
      marginBottom: '12px',
      marginTop: '15px',
      background: 'rgba(255,255,255,0.05)',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: '8px',
      color: 'white',
      fontSize: '14px',
      outline: 'none',
      transition: 'border-color 0.2s ease'
    },
    credentialSecureNote: {
      color: '#64748b',
      fontSize: '12px',
      marginTop: '10px',
      textAlign: 'center'
    }
  };

  // ========== RENDER FIX TYPE SELECTOR ==========
  const renderFixTypeSelector = () => {
    if (!hasActiveSubscription || !showFixTypeSelector) return null;
    
    return (
      <div style={styles.fixTypeSelector}>
        <div 
          style={{
            ...styles.fixTypeOption,
            ...(selectedFixType === 'auto_fix' ? styles.fixTypeOptionSelected : {})
          }}
          onClick={() => setSelectedFixType('auto_fix')}
        >
          <span style={styles.fixTypeLabel}>🔧 Auto-Fix</span>
          <span style={styles.fixTypeDesc}>Automatically fix issues with credentials</span>
          <span style={{ fontSize: '10px', color: '#10b981', display: 'block', marginTop: '4px' }}>
            {trialData?.days_remaining > 0 ? `✅ ${trialData.days_remaining} days left` : '✅ Active'}
          </span>
        </div>
        <div 
          style={{
            ...styles.fixTypeOption,
            ...(selectedFixType === 'ai_guide' ? styles.fixTypeOptionSelected : {})
          }}
          onClick={() => setSelectedFixType('ai_guide')}
        >
          <span style={styles.fixTypeLabel}>📋 AI Manual Guide</span>
          <span style={styles.fixTypeDesc}>Get AI-powered implementation guide</span>
          <span style={styles.paidBadge}>View in Dashboard</span>
        </div>
      </div>
    );
  };

  // ===== CREDENTIAL INPUT COMPONENTS =====
  const renderCustomWebsiteCredentials = () => (
    <>
      <div style={{
        background: 'rgba(30,144,255,0.08)',
        border: '1px solid rgba(30,144,255,0.2)',
        borderRadius: '10px',
        padding: '12px 15px',
        marginBottom: '15px',
        marginTop: '10px'
      }}>
        <p style={{ color: '#94a3b8', fontSize: '12px', margin: 0 }}>
          📌 <strong style={{ color: '#1e90ff' }}>Enter your FTP/SFTP credentials</strong>
        </p>
        <p style={{ color: '#64748b', fontSize: '11px', margin: '5px 0 0 0' }}>
          Get these from your hosting provider (GoDaddy, Bluehost, HostGator, AWS, etc.)
        </p>
      </div>

      <input
        type="text"
        placeholder="🌐 FTP/SFTP Host (e.g., ftp.yourdomain.com or IP address)"
        value={credentials.custom.host}
        onChange={(e) => setCredentials({
          ...credentials,
          custom: { ...credentials.custom, host: e.target.value }
        })}
        style={styles.credentialInput}
      />
      
      <input
        type="text"
        placeholder="👤 FTP/SFTP Username"
        value={credentials.custom.username}
        onChange={(e) => setCredentials({
          ...credentials,
          custom: { ...credentials.custom, username: e.target.value }
        })}
        style={styles.credentialInput}
      />
      
      <input
        type="password"
        placeholder="🔒 FTP/SFTP Password"
        value={credentials.custom.password}
        onChange={(e) => setCredentials({
          ...credentials,
          custom: { ...credentials.custom, password: e.target.value }
        })}
        style={styles.credentialInput}
      />
      
      <div style={{ display: 'flex', gap: '10px' }}>
        <input
          type="text"
          placeholder="🔢 Port (FTP: 21, SFTP: 22)"
          value={credentials.custom.port}
          onChange={(e) => setCredentials({
            ...credentials,
            custom: { ...credentials.custom, port: e.target.value }
          })}
          style={{
            flex: 1,
            padding: '12px',
            marginBottom: '12px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px',
            color: 'white',
            fontSize: '14px'
          }}
        />
        
        <input
          type="text"
          placeholder="📁 Root Path (e.g., /public_html)"
          value={credentials.custom.rootPath}
          onChange={(e) => setCredentials({
            ...credentials,
            custom: { ...credentials.custom, rootPath: e.target.value }
          })}
          style={{
            flex: 2,
            padding: '12px',
            marginBottom: '12px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px',
            color: 'white',
            fontSize: '14px'
          }}
        />
      </div>
      
      <p style={styles.credentialSecureNote}>
        🔒 Credentials are encrypted and stored securely. We only use them to fix your SEO issues.
      </p>
    </>
  );

  const renderWordPressCredentials = () => (
    <>
      <input
        type="text"
        placeholder="WordPress Site URL (e.g., https://yoursite.com)"
        value={credentials.wordpress.siteUrl}
        onChange={(e) => setCredentials({
          ...credentials,
          wordpress: { ...credentials.wordpress, siteUrl: e.target.value }
        })}
        style={styles.credentialInputFirst}
      />
      <input
        type="text"
        placeholder="WordPress Username"
        value={credentials.wordpress.username}
        onChange={(e) => setCredentials({
          ...credentials,
          wordpress: { ...credentials.wordpress, username: e.target.value }
        })}
        style={styles.credentialInput}
      />
      <input
        type="password"
        placeholder="WordPress Password"
        value={credentials.wordpress.password}
        onChange={(e) => setCredentials({
          ...credentials,
          wordpress: { ...credentials.wordpress, password: e.target.value }
        })}
        style={styles.credentialInput}
      />
      <input
        type="text"
        placeholder="WordPress API Key (Optional)"
        value={credentials.wordpress.apiKey}
        onChange={(e) => setCredentials({
          ...credentials,
          wordpress: { ...credentials.wordpress, apiKey: e.target.value }
        })}
        style={styles.credentialInput}
      />
      <p style={styles.credentialSecureNote}>
        🔒 Credentials are encrypted and stored securely.
      </p>
    </>
  );

  const renderShopifyCredentials = () => (
    <>
      <input
        type="text"
        placeholder="Shopify Store URL (e.g., mystore.myshopify.com)"
        value={credentials.shopify.storeUrl}
        onChange={(e) => setCredentials({
          ...credentials,
          shopify: { ...credentials.shopify, storeUrl: e.target.value }
        })}
        style={styles.credentialInputFirst}
      />
      <input
        type="text"
        placeholder="Shopify API Key"
        value={credentials.shopify.apiKey}
        onChange={(e) => setCredentials({
          ...credentials,
          shopify: { ...credentials.shopify, apiKey: e.target.value }
        })}
        style={styles.credentialInput}
      />
      <input
        type="password"
        placeholder="Shopify Access Token"
        value={credentials.shopify.accessToken}
        onChange={(e) => setCredentials({
          ...credentials,
          shopify: { ...credentials.shopify, accessToken: e.target.value }
        })}
        style={styles.credentialInput}
      />
      <p style={styles.credentialSecureNote}>
        🔒 Credentials are encrypted and stored securely.
      </p>
    </>
  );

  // ========== RENDER AEO DETAILS ==========
  const renderAEODetails = (aeoData: any) => {
    if (!aeoData) return (
      <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', textAlign: 'center' }}>
        <p style={{ color: '#94a3b8' }}>No AEO data available from backend</p>
      </div>
    );
    
    const hasIssues = aeoData.issues && aeoData.issues.length > 0 && 
      !aeoData.issues[0]?.includes('No AEO data available');
    
    return (
      <div style={styles.aiCard}>
        <div style={styles.aiHeader}>
          <span style={styles.aiIcon}>🤖</span>
          <div>
            <h4 style={{ ...styles.aiTitle, color: '#10b981' }}>Answer Engine Optimization (AEO)</h4>
            <p style={styles.aiSubtitle}>Optimize for AI-powered search answers</p>
          </div>
        </div>
        
        <div style={styles.scoreGrid}>
          <div style={styles.scoreCard}>
            <div style={styles.scoreLabel}>AEO Score</div>
            <div style={{ ...styles.scoreValue, color: '#10b981' }}>{aeoData.score || 0}%</div>
          </div>
          <div style={styles.scoreCard}>
            <div style={styles.scoreLabel}>Featured Snippet Ready</div>
            <div style={styles.scoreValue}>{aeoData.featured_snippet_ready ? '✅ Yes' : '❌ No'}</div>
          </div>
        </div>

        {aeoData.goodFindings && aeoData.goodFindings.length > 0 && aeoData.goodFindings[0] !== '' && (
          <div style={styles.section}>
            <div style={{ ...styles.sectionTitle, color: '#10b981' }}>✅ What's Working</div>
            {aeoData.goodFindings.map((finding: string, i: number) => (
              <div key={i} style={styles.item}>• {finding}</div>
            ))}
          </div>
        )}

        {hasIssues && (
          <div style={styles.section}>
            <div style={{ ...styles.sectionTitle, color: '#f59e0b' }}>⚠️ Issues Found</div>
            {aeoData.issues.map((issue: string, i: number) => (
              <div key={i} style={{ ...styles.item, color: '#f59e0b' }}>• {issue}</div>
            ))}
          </div>
        )}

        {renderFixTypeSelector()}

        {hasIssues && (
          <div style={{ marginTop: '15px' }}>
            {hasActiveSubscription ? (
              <button 
                onClick={() => {
                  setSelectedOptimizationType('aeo');
                  setShowFixTypeSelector(true);
                  if (selectedFixType === 'ai_guide') {
                    handleFixRequest('aeo', 'ai_guide');
                  } else {
                    setShowCredentialModal(true);
                  }
                }} 
                disabled={isFixingInProgress}
                style={{ 
                  ...styles.fixButton, 
                  background: isFixingInProgress ? '#64748b' : 'linear-gradient(135deg, #10b981, #059669)',
                  ...(isFixingInProgress ? styles.buttonDisabled : {})
                }}
              >
                {isFixingInProgress ? '⏳ Processing...' : selectedFixType === 'ai_guide' ? '📋 Generate AI Guide' : '🔧 BOOST MY AEO '}
              </button>
            ) : (
              <div>
                <button 
                  onClick={() => handleFixRequest('aeo')} 
                  style={{ 
                    ...styles.fixButton, 
                    background: 'linear-gradient(135deg, #f59e0b, #d97706)'
                  }}
                >
                   Fix {aeoData.issues.length} AEO Issues
                </button>
                <p style={{ color: '#94a3b8', fontSize: '12px', marginTop: '8px', textAlign: 'center' }}>
                  🔒 Sign up/login to start your 7-day free trial and fix all issues
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // ========== RENDER GEO DETAILS ==========
  const renderGEODetails = (geoData: any) => {
    if (!geoData) return (
      <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', textAlign: 'center' }}>
        <p style={{ color: '#94a3b8' }}>No GEO data available from backend</p>
      </div>
    );
    
    const hasIssues = geoData.issues && geoData.issues.length > 0 && 
      !geoData.issues[0]?.includes('No GEO data available');
    
    return (
      <div style={{ ...styles.aiCard, borderColor: 'rgba(139,92,246,0.3)' }}>
        <div style={styles.aiHeader}>
          <span style={styles.aiIcon}>🌐</span>
          <div>
            <h4 style={{ ...styles.aiTitle, color: '#8b5cf6' }}>Generative Engine Optimization (GEO)</h4>
            <p style={styles.aiSubtitle}>Optimize for AI-driven search engines</p>
          </div>
        </div>
        
        <div style={styles.scoreGrid}>
          <div style={styles.scoreCard}>
            <div style={styles.scoreLabel}>GEO Score</div>
            <div style={{ ...styles.scoreValue, color: '#8b5cf6' }}>{geoData.score || 0}%</div>
          </div>
          <div style={styles.scoreCard}>
            <div style={styles.scoreLabel}>Local SEO Ready</div>
            <div style={styles.scoreValue}>{geoData.local_seo_ready ? '✅ Yes' : '❌ No'}</div>
          </div>
        </div>

        {geoData.goodFindings && geoData.goodFindings.length > 0 && geoData.goodFindings[0] !== '' && (
          <div style={styles.section}>
            <div style={{ ...styles.sectionTitle, color: '#10b981' }}>✅ What's Working</div>
            {geoData.goodFindings.map((finding: string, i: number) => (
              <div key={i} style={styles.item}>• {finding}</div>
            ))}
          </div>
        )}

        {hasIssues && (
          <div style={styles.section}>
            <div style={{ ...styles.sectionTitle, color: '#f59e0b' }}>⚠️ Issues Found</div>
            {geoData.issues.map((issue: string, i: number) => (
              <div key={i} style={{ ...styles.item, color: '#f59e0b' }}>• {issue}</div>
            ))}
          </div>
        )}

        {renderFixTypeSelector()}

        {hasIssues && (
          <div style={{ marginTop: '15px' }}>
            {hasActiveSubscription ? (
              <button 
                onClick={() => {
                  setSelectedOptimizationType('geo');
                  setShowFixTypeSelector(true);
                  if (selectedFixType === 'ai_guide') {
                    handleFixRequest('geo', 'ai_guide');
                  } else {
                    setShowCredentialModal(true);
                  }
                }} 
                disabled={isFixingInProgress}
                style={{ 
                  ...styles.fixButton, 
                  background: isFixingInProgress ? '#64748b' : 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
                  ...(isFixingInProgress ? styles.buttonDisabled : {})
                }}
              >
                {isFixingInProgress ? '⏳ Processing...' : selectedFixType === 'ai_guide' ? '📋 Generate AI Guide' : '🔧 BOOST MY GEO'}
              </button>
            ) : (
              <div>
                <button 
                  onClick={() => handleFixRequest('geo')} 
                  style={{ 
                    ...styles.fixButton, 
                    background: 'linear-gradient(135deg, #f59e0b, #d97706)'
                  }}
                >
                   Fix {geoData.issues.length} GEO Issues
                </button>
                <p style={{ color: '#94a3b8', fontSize: '12px', marginTop: '8px', textAlign: 'center' }}>
                  🔒 Sign up/login to start your 7-day free trial and fix all issues
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // ========== RENDER AIO DETAILS ==========
  const renderAIODetails = (aioData: any) => {
    if (!aioData) return (
      <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', textAlign: 'center' }}>
        <p style={{ color: '#94a3b8' }}>No AIO data available from backend</p>
      </div>
    );
    
    const hasIssues = aioData.issues && aioData.issues.length > 0 && 
      !aioData.issues[0]?.includes('No AIO data available');
    
    return (
      <div style={{ ...styles.aiCard, borderColor: 'rgba(245,158,11,0.3)' }}>
        <div style={styles.aiHeader}>
          <span style={styles.aiIcon}>⚡</span>
          <div>
            <h4 style={{ ...styles.aiTitle, color: '#f59e0b' }}>Artificial Intelligence Optimization (AIO)</h4>
            <p style={styles.aiSubtitle}>Make your content AI-friendly</p>
          </div>
        </div>
        
        <div style={styles.scoreGrid}>
          <div style={styles.scoreCard}>
            <div style={styles.scoreLabel}>AIO Score</div>
            <div style={{ ...styles.scoreValue, color: '#f59e0b' }}>{aioData.score || 0}%</div>
          </div>
          <div style={styles.scoreCard}>
            <div style={styles.scoreLabel}>AI-Friendly Content</div>
            <div style={styles.scoreValue}>{aioData.ai_friendly ? '✅ Yes' : '❌ No'}</div>
          </div>
        </div>

        {aioData.goodFindings && aioData.goodFindings.length > 0 && aioData.goodFindings[0] !== '' && (
          <div style={styles.section}>
            <div style={{ ...styles.sectionTitle, color: '#10b981' }}>✅ What's Working</div>
            {aioData.goodFindings.map((finding: string, i: number) => (
              <div key={i} style={styles.item}>• {finding}</div>
            ))}
          </div>
        )}

        {hasIssues && (
          <div style={styles.section}>
            <div style={{ ...styles.sectionTitle, color: '#f59e0b' }}>⚠️ Issues Found</div>
            {aioData.issues.map((issue: string, i: number) => (
              <div key={i} style={{ ...styles.item, color: '#f59e0b' }}>• {issue}</div>
            ))}
          </div>
        )}

        {renderFixTypeSelector()}

        {hasIssues && (
          <div style={{ marginTop: '15px' }}>
            {hasActiveSubscription ? (
              <button 
                onClick={() => {
                  setSelectedOptimizationType('aio');
                  setShowFixTypeSelector(true);
                  if (selectedFixType === 'ai_guide') {
                    handleFixRequest('aio', 'ai_guide');
                  } else {
                    setShowCredentialModal(true);
                  }
                }} 
                disabled={isFixingInProgress}
                style={{ 
                  ...styles.fixButton, 
                  background: isFixingInProgress ? '#64748b' : 'linear-gradient(135deg, #f59e0b, #d97706)',
                  ...(isFixingInProgress ? styles.buttonDisabled : {})
                }}
              >
                {isFixingInProgress ? '⏳ Processing...' : selectedFixType === 'ai_guide' ? '📋 Generate AI Guide' : '🔧 BOOST MY AIO'}
              </button>
            ) : (
              <div>
                <button 
                  onClick={() => handleFixRequest('aio')} 
                  style={{ 
                    ...styles.fixButton, 
                    background: 'linear-gradient(135deg, #f59e0b, #d97706)'
                  }}
                >
                  Fix {aioData.issues.length} AIO Issues
                </button>
                <p style={{ color: '#94a3b8', fontSize: '12px', marginTop: '8px', textAlign: 'center' }}>
                  🔒 Sign up/login to start your 7-day free trial and start boosting your Ranking & Traffic
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // ========== RENDER AI ANALYSIS TABS ==========
  const renderAIAnalysisTabs = () => {
    if (!aiAnalysis) {
      return (
        <div style={{ marginTop: '25px', padding: '30px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', textAlign: 'center' }}>
          <p style={{ color: '#94a3b8' }}>No AEO/GEO/AIO data available from backend. Please run analysis again.</p>
        </div>
      );
    }
    
    const tabs = [
      { id: 'seo', label: '🔍 SEO', color: '#1e90ff' },
      { id: 'aeo', label: '🤖 AEO', color: '#10b981' },
      { id: 'geo', label: '🌐 GEO', color: '#8b5cf6' },
      { id: 'aio', label: '⚡ AIO', color: '#f59e0b' }
    ];
    
    return (
      <div style={styles.tabsContainer}>
        <div style={styles.tabsHeader}>
          {tabs.map((tab) => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                ...styles.tabButton,
                background: activeTab === tab.id ? tab.color : 'transparent',
                borderColor: tab.color,
                color: activeTab === tab.id ? 'white' : tab.color
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        
        {activeTab === 'seo' && renderAnalysisResults()}
        {activeTab === 'aeo' && renderAEODetails(aiAnalysis.aeo)}
        {activeTab === 'geo' && renderGEODetails(aiAnalysis.geo)}
        {activeTab === 'aio' && renderAIODetails(aiAnalysis.aio)}
      </div>
    );
  };

  // ========== RENDER ANALYSIS RESULTS - SEO ONLY ==========
  const renderAnalysisResults = () => {
    if (!analysisResult) return null;

    const hasIssues = analysisResult.issueCount > 0;
    const hasGoodFindings = analysisResult.goodFindings && analysisResult.goodFindings.length > 0;

    return (
      <div style={styles.seoCard}>
        <div style={styles.aiHeader}>
          <span style={styles.aiIcon}>🔍</span>
          <div>
            <h4 style={{ ...styles.aiTitle, color: '#1e90ff' }}>Search Engine Optimization (SEO)</h4>
            <p style={styles.aiSubtitle}>Traditional search engine optimization</p>
          </div>
        </div>
        
        <div style={styles.scoreGrid}>
          <div style={styles.scoreCard}>
            <div style={styles.scoreLabel}>SEO Score</div>
            <div style={{ ...styles.scoreValue, color: '#1e90ff' }}>{analysisResult.initialScore || 50}%</div>
          </div>
          <div style={styles.scoreCard}>
            <div style={styles.scoreLabel}>Issues Found</div>
            <div style={{ ...styles.scoreValue, color: hasIssues ? '#ef4444' : '#10b981' }}>
              {analysisResult.issueCount}
            </div>
          </div>
          <div style={styles.scoreCard}>
            <div style={styles.scoreLabel}>Platform</div>
            <div style={{ ...styles.scoreValue, fontSize: '16px', color: '#cbd5e1' }}>
              {analysisResult.platform === 'custom' ? 'Custom Website' : analysisResult.platform === 'wordpress' ? 'WordPress' : 'Shopify'}
            </div>
          </div>
        </div>

        {hasGoodFindings && (
          <div style={styles.section}>
            <div style={{ ...styles.sectionTitle, color: '#10b981' }}>✅ What's Working</div>
            {analysisResult.goodFindings.map((finding: string, i: number) => (
              <div key={i} style={styles.item}>• {finding}</div>
            ))}
          </div>
        )}

        {analysisResult.issues.length > 0 && (
          <div style={styles.section}>
            <div style={{ ...styles.sectionTitle, color: '#ef4444' }}>⚠️ Issues Found</div>
            {analysisResult.issues.map((issue: string, i: number) => (
              <div key={i} style={{ ...styles.item, color: '#f59e0b' }}>• {issue}</div>
            ))}
          </div>
        )}

        <div style={styles.messageBox}>
          <p style={styles.messageText}>
            🚀 "Stay with SEOSPS — continuous SEO monitoring, automatic fixes, and ranking growth, all working for you 24/7."
          </p>
        </div>

        {renderFixTypeSelector()}
        
        {analysisResult.issueCount > 0 && (
          <div style={{ marginTop: '15px' }}>
            {hasActiveSubscription ? (
              <button 
                onClick={() => {
                  setSelectedOptimizationType('seo');
                  setShowFixTypeSelector(true);
                  if (selectedFixType === 'ai_guide') {
                    handleFixRequest('seo', 'ai_guide');
                  } else {
                    setShowCredentialModal(true);
                  }
                }} 
                disabled={isFixingInProgress}
                style={{ 
                  ...styles.fixButton, 
                  background: isFixingInProgress ? '#64748b' : 'linear-gradient(135deg, #1e90ff, #3b82f6)',
                  ...(isFixingInProgress ? styles.buttonDisabled : {})
                }}
              >
                {isFixingInProgress ? '⏳ Processing...' : selectedFixType === 'ai_guide' ? '📋 Generate AI Guide' : '🔧 BOOST MY SEO '}
              </button>
            ) : (
              <div>
                <button 
                  onClick={() => handleFixRequest('seo')} 
                  style={{ 
                    ...styles.fixButton, 
                    background: 'linear-gradient(135deg, #f59e0b, #d97706)'
                  }}
                >
                   Fix {analysisResult.issueCount} SEO Issues
                </button>
                <p style={{ color: '#94a3b8', fontSize: '12px', marginTop: '8px', textAlign: 'center' }}>
                  🔒 Sign up/login to start your 7-day free trial and Boost your ranking and traffic 
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // ========== CREDENTIAL MODAL ==========
  const CredentialModal = () => (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      backdropFilter: 'blur(5px)'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #1a1a2e, #16213e)',
        borderRadius: '20px',
        padding: '40px',
        maxWidth: '500px',
        width: '90%',
        border: '1px solid rgba(30,144,255,0.3)',
        maxHeight: '90vh',
        overflowY: 'auto'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ fontSize: '48px', marginBottom: '10px' }}>
            {selectedFixType === 'ai_guide' ? '📋' : analysisResult?.platform === 'wordpress' ? '🔌' : analysisResult?.platform === 'shopify' ? '🛍️' : '🌐'}
          </div>
          <h3 style={{ color: selectedFixType === 'ai_guide' ? '#8b5cf6' : '#1e90ff', marginBottom: '10px' }}>
            {selectedFixType === 'ai_guide' 
              ? 'AI Manual Guide' 
              : analysisResult?.platform === 'wordpress' 
              ? 'WordPress Connection Required' 
              : analysisResult?.platform === 'shopify'
              ? 'Shopify Connection Required'
              : 'FTP/SFTP Connection Required'}
          </h3>
          <p style={{ color: '#10b981', marginBottom: '10px', fontSize: '14px' }}>
            ✅ Free Trial Active! You have {trialData?.days_remaining || 7} days remaining.
          </p>
          <p style={{ color: '#94a3b8', fontSize: '14px' }}>
            {selectedFixType === 'ai_guide' 
              ? '🎯 Your AI-powered manual guide will be available in your dashboard with detailed implementation steps.'
              : analysisResult?.platform === 'wordpress' 
              ? 'Please enter your WordPress credentials to start auto-fixing.'
              : analysisResult?.platform === 'shopify'
              ? 'Please enter your Shopify credentials to start auto-fixing.'
              : 'Please enter your FTP/SFTP credentials to start auto-fixing.'}
            <br />
            <span style={{ fontSize: '12px', color: '#64748b' }}>Your credentials are encrypted and secure.</span>
          </p>
        </div>
        
        <div style={styles.fixTypeSelector}>
          <div 
            style={{
              ...styles.fixTypeOption,
              ...(selectedFixType === 'auto_fix' ? styles.fixTypeOptionSelected : {})
            }}
            onClick={() => setSelectedFixType('auto_fix')}
          >
            <span style={styles.fixTypeLabel}>🔧 Auto-Fix</span>
            <span style={styles.fixTypeDesc}>Automatically fix issues with credentials</span>
          </div>
          <div 
            style={{
              ...styles.fixTypeOption,
              ...(selectedFixType === 'ai_guide' ? styles.fixTypeOptionSelected : {})
            }}
            onClick={() => {
              setSelectedFixType('ai_guide');
              setShowCredentialModal(false);
              handleFixRequest(selectedOptimizationType, 'ai_guide');
            }}
          >
            <span style={styles.fixTypeLabel}>📋 AI Manual Guide</span>
            <span style={styles.fixTypeDesc}>Get AI-powered implementation guide</span>
            <span style={styles.paidBadge}>View in Dashboard</span>
          </div>
        </div>
        
        {selectedFixType === 'auto_fix' && (
          <>
            {analysisResult?.platform === 'wordpress' && renderWordPressCredentials()}
            {analysisResult?.platform === 'shopify' && renderShopifyCredentials()}
            {analysisResult?.platform === 'custom' && renderCustomWebsiteCredentials()}
            {!analysisResult?.platform && renderCustomWebsiteCredentials()}
          </>
        )}
        
        {selectedFixType === 'ai_guide' && (
          <div style={{
            padding: '20px',
            background: 'rgba(139,92,246,0.1)',
            borderRadius: '12px',
            textAlign: 'center',
            marginTop: '15px'
          }}>
            <p style={{ color: '#8b5cf6', marginBottom: '10px', fontSize: '16px' }}>
              📋 AI-Powered Manual Guide
            </p>
            <p style={{ color: '#94a3b8', fontSize: '14px', marginBottom: '15px' }}>
              You'll receive a comprehensive AI-generated guide with step-by-step instructions to fix all issues.
            </p>
            <p style={{ color: '#10b981', fontSize: '13px' }}>
              ✅ Guide will be generated and available in your dashboard within minutes
            </p>
          </div>
        )}
        
        <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
          <button
            onClick={startFixWithCredentials}
            style={{
              flex: 1,
              padding: '12px',
              background: selectedFixType === 'ai_guide' 
                ? 'linear-gradient(135deg, #8b5cf6, #7c3aed)' 
                : 'linear-gradient(135deg, #1e90ff, #3b82f6)',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            {selectedFixType === 'ai_guide' 
              ? '📋 Generate Guide & View in Dashboard' 
              : '🔧 Start Auto-Fix'}
          </button>
          <button
            onClick={() => setShowCredentialModal(false)}
            style={{
              flex: 1,
              padding: '12px',
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '8px',
              color: '#94a3b8',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );

  // ========== RENDER FIX RESULTS ==========
  const renderFixResults = () => {
    if (!automationResult) return null;
    const fixesApplied = automationResult.fixesApplied || [];
    const fixedCount = automationResult.fixedCount || fixesApplied.length;
    const newScore = automationResult.newScore || 85;
    const recommendations = automationResult.recommendations || [];
    const isCustomSite = automationResult.isCustomSite || false;
    const hasGuideData = automationResult.guideData || false;

    return (
      <div style={{ marginTop: '30px', padding: '35px', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(30, 144, 255, 0.15))', borderRadius: '20px', border: '2px solid #10b981', textAlign: 'center' }}>
        <div style={{ fontSize: '64px', marginBottom: '15px' }}>🎉</div>
        <h2 style={{ color: '#10b981', marginBottom: '10px', fontSize: '28px' }}>
          {isCustomSite && hasGuideData ? 'AI Manual Guide Generated Successfully!' : 'SEO Issues Fixed Successfully!'}
        </h2>
        <p style={{ color: '#94a3b8', marginBottom: '30px' }}>
          {isCustomSite && hasGuideData 
            ? 'Your AI-powered manual guide is ready with step-by-step implementation instructions.'
            : `${fixedCount} SEO issues have been fixed on your website.`}
        </p>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px', background: 'rgba(0,0,0,0.2)', padding: '20px', borderRadius: '15px' }}>
          <div><div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#10b981' }}>{fixedCount}</div><div style={{ color: '#94a3b8' }}>{isCustomSite && hasGuideData ? 'Issues Addressed' : 'Issues Fixed'}</div></div>
          <div><div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#1e90ff' }}>{newScore}%</div><div style={{ color: '#94a3b8' }}>New SEO Score</div></div>
        </div>
        
        {isCustomSite && hasGuideData && (
          <div style={{ 
            marginBottom: '25px',
            background: 'rgba(139,92,246,0.08)',
            padding: '20px',
            borderRadius: '12px',
            border: '1px solid rgba(139,92,246,0.2)',
            textAlign: 'left'
          }}>
            <h4 style={{ color: '#8b5cf6', marginBottom: '15px', textAlign: 'center' }}>📋 AI Manual Guide is Ready in Dashboard</h4>
            <p style={{ color: '#cbd5e1', marginBottom: '15px' }}>
              Your comprehensive implementation guide with step-by-step instructions is now available.
            </p>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              <li style={{ padding: '8px 0', color: '#94a3b8', fontSize: '14px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                ✅ Detailed implementation steps
              </li>
              <li style={{ padding: '8px 0', color: '#94a3b8', fontSize: '14px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                ✅ Code snippets and best practices
              </li>
              <li style={{ padding: '8px 0', color: '#94a3b8', fontSize: '14px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                ✅ Priority-based issue resolution plan
              </li>
              <li style={{ padding: '8px 0', color: '#94a3b8', fontSize: '14px' }}>
                ✅ AI-powered recommendations
              </li>
            </ul>
          </div>
        )}
        
        {recommendations && recommendations.length > 0 && (
          <div style={{ 
            marginBottom: '25px',
            background: 'rgba(30, 144, 255, 0.08)',
            padding: '20px',
            borderRadius: '12px',
            border: '1px solid rgba(30, 144, 255, 0.2)',
            textAlign: 'left'
          }}>
            <h4 style={{ color: '#1e90ff', marginBottom: '15px', textAlign: 'center' }}>💡 Recommendations for Further Improvement</h4>
            {recommendations.map((rec: string, i: number) => (
              <div key={i} style={{ 
                padding: '10px 15px', 
                marginBottom: '8px', 
                background: 'rgba(0,0,0,0.2)', 
                borderRadius: '8px',
                color: '#cbd5e1',
                fontSize: '14px'
              }}>
                {rec}
              </div>
            ))}
            <p style={{ color: '#94a3b8', fontSize: '12px', marginTop: '12px', textAlign: 'center' }}>
              📊 View detailed report and analytics in your dashboard
            </p>
          </div>
        )}
        
        <div style={{ 
          background: 'rgba(30, 144, 255, 0.1)', 
          padding: '15px 20px', 
          borderRadius: '12px', 
          marginBottom: '25px'
        }}>
          <p style={{ color: '#1e90ff', margin: 0, fontSize: '14px' }}>
            🚀 Stay with SEOSPS for continuous monitoring and automatic SEO improvements!
          </p>
          <p style={{ color: '#64748b', margin: '5px 0 0 0', fontSize: '12px' }}>
            📊 View detailed report and analytics in your dashboard
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={openDashboard} style={{ padding: '14px 32px', background: 'linear-gradient(135deg, #1e90ff, #3b82f6)', border: 'none', borderRadius: '50px', color: 'white', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer' }}>
            📊 View Dashboard for Detailed Report
          </button>
          
          <button 
            onClick={resetAnalysis}
            style={{ 
              padding: '14px 32px', 
              background: 'transparent', 
              border: '2px solid #1e90ff', 
              borderRadius: '50px', 
              color: '#1e90ff', 
              fontWeight: 'bold', 
              fontSize: '16px', 
              cursor: 'pointer'
            }}
          >
            🔍 Analyze Another Website
          </button>
        </div>
      </div>
    );
  };

  // ========== MAIN RENDER ==========
  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '20px' }}>
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <h2 style={{ fontSize: '32px', marginBottom: '10px' }}>🔍 AI AUTOMATION</h2>
        <p style={{ color: '#94a3b8' }}>Analyze and fix issues that affect your website ranking</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '8px', flexWrap: 'wrap' }}>
          <span style={{ background: 'rgba(30,144,255,0.15)', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', color: '#1e90ff' }}>🔍 SEO</span>
          <span style={{ background: 'rgba(16,185,129,0.15)', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', color: '#10b981' }}>🤖 AEO</span>
          <span style={{ background: 'rgba(139,92,246,0.15)', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', color: '#8b5cf6' }}>🌐 GEO</span>
          <span style={{ background: 'rgba(245,158,11,0.15)', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', color: '#f59e0b' }}>⚡ AIO</span>
        </div>
        {hasActiveSubscription ? (
          <div style={{ marginTop: '8px', padding: '4px 16px', background: 'rgba(16,185,129,0.15)', borderRadius: '20px', display: 'inline-block' }}>
            <span style={{ color: '#10b981', fontSize: '13px' }}>
              {trialData?.days_remaining > 0 ? `✅ Free Trial Active - ${trialData.days_remaining} days left` : '✅ Active Subscription'}
            </span>
          </div>
        ) : (
          <div style={{ marginTop: '8px', padding: '4px 16px', background: 'rgba(245,158,11,0.15)', borderRadius: '20px', display: 'inline-block' }}>
            <span style={{ color: '#f59e0b', fontSize: '13px' }}>7 Days FREE Trial</span>
          </div>
        )}
      </div>
      
      {error && (
        <div style={{ backgroundColor: 'rgba(239,68,68,0.15)', border: '1px solid #ef4444', borderRadius: '12px', padding: '15px', marginBottom: '20px', color: '#ef4444', textAlign: 'center', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '18px' }}>✕</button>
        </div>
      )}
      
      {!showAnalysis && !showResults && !isAnalyzing && !isFixing && (
        <div style={{ background: 'linear-gradient(135deg, rgba(15, 15, 30, 0.95), rgba(20, 20, 40, 0.95))', padding: '30px', borderRadius: '20px', border: '1px solid rgba(30, 144, 255, 0.3)' }}>
          {renderTrialBanner()}
          
          <input 
            type="text" 
            placeholder="example.com or https://example.com" 
            value={url} 
            onChange={(e) => setUrl(e.target.value)} 
            onKeyPress={(e) => e.key === 'Enter' && analyzeWebsite()} 
            style={{ width: '100%', padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', marginBottom: '20px', fontSize: '16px' }} 
          />
          <button 
            onClick={analyzeWebsite} 
            style={{ width: '100%', padding: '16px', background: 'linear-gradient(135deg, #1e90ff, #3b82f6)', border: 'none', borderRadius: '12px', color: 'white', fontWeight: 'bold', fontSize: '18px', cursor: 'pointer' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 25px rgba(30, 144, 255, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            START AUTOMATION
          </button>
          
          {trialData && !hasActiveSubscription && !trialData.is_expired && !trialData.free_trial_used && trialData.days_remaining > 0 && (
            <p style={{ textAlign: 'center', marginTop: '12px', fontSize: '12px', color: '#10b981' }}>
              🎯 Free trial active • {trialData.days_remaining} days remaining • Auto-fix enabled
            </p>
          )}
          
          {trialData && (trialData.is_expired || trialData.free_trial_used) && !hasActiveSubscription && (
            <p style={{ textAlign: 'center', marginTop: '12px', fontSize: '12px', color: '#ef4444' }}>
              🔒 Free trial expired • <a href="/pricing" style={{ color: '#ef4444', textDecoration: 'underline' }}>Subscribe now</a> to continue
            </p>
          )}
          
          <p style={{ textAlign: 'center', marginTop: '15px', fontSize: '12px', color: '#64748b' }}>
            Free analysis • {hasActiveSubscription ? '✅ Auto-Fix Enabled' : 'Sign up for 7-day free trial'} • SEO • AEO • GEO • AIO
          </p>
        </div>
      )}
      
      {isAnalyzing && (
        <div style={{ textAlign: 'center', padding: '50px 40px', background: 'linear-gradient(135deg, rgba(15, 15, 30, 0.95), rgba(20, 20, 40, 0.95))', borderRadius: '20px', marginTop: '20px' }}>
          <div style={{ fontSize: '56px', marginBottom: '20px' }}><span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>🔍</span></div>
          <h3 style={{ color: '#1e90ff', marginBottom: '20px' }}>Finding Issues By AI Which Affecting Your Ranking</h3>
          <p style={{ fontSize: '14px', color: '#94a3b8' }}>Please wait while we analyze your website for SEO, AEO, GEO & AIO issues</p>
        </div>
      )}
      
      {isFixing && (
        <div style={{ textAlign: 'center', padding: '50px 40px', background: 'linear-gradient(135deg, rgba(15, 15, 30, 0.95), rgba(20, 20, 40, 0.95))', borderRadius: '20px', marginTop: '20px' }}>
          <div style={{ fontSize: '56px', marginBottom: '20px' }}><span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>🔧</span></div>
          <h3 style={{ color: '#10b981', marginBottom: '20px' }}>
            {selectedFixType === 'ai_guide' ? 'Generating AI Manual Guide...' : 'Fixing Your SEO Issues...'}
          </h3>
          <ProgressBar progress={fixingProgress} stepText={currentStepText || "Starting optimization..."} color="#10b981" />
        </div>
      )}
      
      {showAnalysis && renderAIAnalysisTabs()}
      {showResults && renderFixResults()}
      {showCredentialModal && <CredentialModal />}
      {showLoginPrompt && <LoginPromptModal />}
      
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default UrlAnalyzer;