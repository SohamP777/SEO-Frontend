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

declare global {
  interface Window {
    Razorpay: any;
  }
}

const BACKEND_URL = 'https://ai-seo-backend-f57j.onrender.com';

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
      siteUrl: '',
      username: '',
      password: '',
      apiKey: ''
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

  // ========== CHECK SUBSCRIPTION STATUS ==========
  const checkSubscriptionStatus = async (): Promise<boolean> => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setHasActiveSubscription(false);
        return false;
      }

      const response = await fetch(`${BACKEND_URL}/api/payment/check-subscription`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        setHasActiveSubscription(false);
        return false;
      }

      const data = await response.json();
      const hasSubscription = data.has_active_subscription === true;
      setHasActiveSubscription(hasSubscription);
      return hasSubscription;
      
    } catch (error) {
      console.error('Error checking subscription:', error);
      setHasActiveSubscription(false);
      return false;
    }
  };

  // ✅ Restore analysis from sessionStorage on component mount
  useEffect(() => {
    checkSubscriptionStatus();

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
    return () => {
      if (pollingRef) clearInterval(pollingRef);
    };
  }, [pollingRef]);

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

      const data = await response.json();
      console.log('📦 Full API response:', JSON.stringify(data, null, 2));

      let automationId: string | null = null;
      
      if (data.data?.automationId) {
        automationId = data.data.automationId;
      } else if (data.automationId) {
        automationId = data.automationId;
      } else if (data.id) {
        automationId = data.id;
      }

      if (!automationId) {
        if (data.data?.fixes_applied || data.fixes_applied) {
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
    const result = data.data || data;
    
    let items = result.fixes_applied || result.fixes || result.issues || [];
    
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
      if (trimmedItem.startsWith('⚠️') || trimmedItem.startsWith('❌')) {
        actualIssues.push(trimmedItem);
      } else {
        if (!trimmedItem.startsWith('✅')) {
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
    
    const analysis: AnalysisResult = {
      url: analyzedUrl,
      domain: domain,
      issues: actualIssues,
      goodFindings: goodFindings,
      recommendations: [],
      issueCount: actualIssues.length,
      scanId: result.scanId || result.automationId || `scan_${Date.now()}`,
      platform: platform,
      needsCredentials: platform !== 'custom',
      status: 'completed',
      analysisCompleted: true,
      initialScore: result.initialScore || result.score || 50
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
    
    sessionStorage.setItem('pendingAnalysis', JSON.stringify({
      result: analysis,
      aiAnalysis: parsedAIAnalysis,
      url: analyzedUrl,
      scanId: analysis.scanId,
      timestamp: Date.now()
    }));
  };

  const startPollingForAnalysisResults = (id: string, analyzedUrl: string) => {
    if (pollingRef) clearInterval(pollingRef);
    
    const poll = async () => {
      try {
        const response = await fetch(`${BACKEND_URL}/api/seo/result/${id}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          }
        });

        if (response.status === 404) {
          return;
        }

        if (!response.ok) {
          throw new Error(`Failed to fetch results: ${response.status}`);
        }

        const data = await response.json();
        const result = data.data || data;
        
        if (result.status === 'completed') {
          processRealAnalysisData(data, analyzedUrl);
          if (pollingRef) clearInterval(pollingRef);
          
        } else if (result.status === 'failed') {
          throw new Error(result.error || 'Analysis failed');
        }
        
      } catch (error) {
        console.error('Polling error:', error);
        setError(error instanceof Error ? error.message : 'Failed to get analysis results');
        setIsAnalyzing(false);
        if (pollingRef) clearInterval(pollingRef);
      }
    };

    const interval = setInterval(poll, 3000);
    setPollingRef(interval);
    poll();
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
    
    try {
      const token = getAuthToken();
      if (!token) {
        sessionStorage.setItem('pendingAnalysis', JSON.stringify({
          result: analysisResult,
          aiAnalysis: aiAnalysis,
          url: url,
          scanId: analysisResult.scanId,
          optimizationType: optimizationType,
          fixType: fixTypeToUse,
          timestamp: Date.now()
        }));
        
        navigate('/', { 
          state: { 
            scrollToPricing: true,
            from: 'analyzer',
            scanId: analysisResult.scanId,
            url: url,
            platform: analysisResult.platform,
            issueCount: analysisResult.issueCount,
            optimizationType: optimizationType,
            fixType: fixTypeToUse
          }
        });
        return;
      }
      
      const hasSubscription = await checkSubscriptionStatus();
      
      if (!hasSubscription) {
        sessionStorage.setItem('pendingAnalysis', JSON.stringify({
          result: analysisResult,
          aiAnalysis: aiAnalysis,
          url: url,
          scanId: analysisResult.scanId,
          optimizationType: optimizationType,
          fixType: fixTypeToUse,
          timestamp: Date.now()
        }));
        
        navigate('/', { 
          state: { 
            scrollToPricing: true,
            from: 'analyzer',
            scanId: analysisResult.scanId,
            url: url,
            platform: analysisResult.platform,
            issueCount: analysisResult.issueCount,
            optimizationType: optimizationType,
            fixType: fixTypeToUse
          }
        });
        return;
      }
      
      setShowFixTypeSelector(true);
      
      if (fixTypeToUse === 'ai_guide') {
        await startRealFixProcess(analysisResult.scanId, optimizationType, 'ai_guide');
        return;
      }
      
      setShowCredentialModal(true);
      
    } catch (error) {
      console.error('Error checking subscription:', error);
      sessionStorage.setItem('pendingAnalysis', JSON.stringify({
        result: analysisResult,
        aiAnalysis: aiAnalysis,
        url: url,
        scanId: analysisResult.scanId,
        optimizationType: optimizationType,
        fixType: fixTypeToUse,
        timestamp: Date.now()
      }));
      
      navigate('/', { 
        state: { 
          scrollToPricing: true,
          from: 'analyzer',
          scanId: analysisResult.scanId,
          url: url,
          platform: analysisResult.platform,
          issueCount: analysisResult.issueCount,
          optimizationType: optimizationType,
          fixType: fixTypeToUse
        }
      });
    } finally {
      setIsFixingInProgress(false);
    }
  };

  const startFixWithCredentials = async () => {
    setShowCredentialModal(false);
    
    const scanIdToUse = pendingScanId || analysisResult?.scanId;
    
    if (!scanIdToUse) {
      setError('No analysis data available. Please run analysis again.');
      return;
    }
    
    if (selectedFixType === 'ai_guide') {
      await startRealFixProcess(scanIdToUse, selectedOptimizationType, 'ai_guide');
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
      if (!credentials.custom.siteUrl || !credentials.custom.username || !credentials.custom.password) {
        setError('Please enter all website credentials');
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
            siteUrl: credentials.custom.siteUrl,
            username: credentials.custom.username,
            password: credentials.custom.password,
            apiKey: credentials.custom.apiKey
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

      const data = await response.json();
      console.log('📦 Fix response:', data);
      
      const automationId = data.data?.automationId || data.automationId;
      if (automationId) {
        startPollingForFixResults(automationId);
      } else if (data.data?.fixes_applied || data.fixes_applied) {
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
    const result = data.data || data;
    
    let fixesApplied = result.fixes_applied || result.fixes || [];
    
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

  const startPollingForFixResults = (id: string) => {
    if (pollingRef) clearInterval(pollingRef);
    
    const poll = async () => {
      try {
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
          return;
        }

        if (!response.ok) {
          throw new Error(`Failed to fetch result: ${response.status}`);
        }

        const data = await response.json();
        const result = data.data || data;
        
        if (result.status === 'completed') {
          processFixResults(data);
          if (pollingRef) clearInterval(pollingRef);
          
        } else if (result.status === 'failed') {
          throw new Error(result.error || 'Fix process failed');
        }
        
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
          <span style={styles.paidBadge}>Available in Dashboard</span>
        </div>
      </div>
    );
  };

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
                {isFixingInProgress ? '⏳ Processing...' : selectedFixType === 'ai_guide' ? '📋 Generate AI Guide' : '🔧 Fix My AEO Issues'}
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
                  🔒 Subscribe to unlock auto-fix for all AEO issues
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
                {isFixingInProgress ? '⏳ Processing...' : selectedFixType === 'ai_guide' ? '📋 Generate AI Guide' : '🔧 Fix My GEO Issues'}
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
                  🔒 Subscribe to unlock auto-fix for all GEO issues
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
                {isFixingInProgress ? '⏳ Processing...' : selectedFixType === 'ai_guide' ? '📋 Generate AI Guide' : '🔧 Fix My AIO Issues'}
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
                  🔒 Subscribe to unlock auto-fix for all AIO issues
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
                {isFixingInProgress ? '⏳ Processing...' : selectedFixType === 'ai_guide' ? '📋 Generate AI Guide' : '🔧 Fix My SEO Issues'}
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
                  🔒 Subscribe to unlock auto-fix for all SEO issues on your website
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
        border: '1px solid rgba(30,144,255,0.3)'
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
              : 'Website Connection Required'}
          </h3>
          <p style={{ color: '#10b981', marginBottom: '10px', fontSize: '14px' }}>
            ✅ Payment Successful! You have an active subscription.
          </p>
          <p style={{ color: '#94a3b8', fontSize: '14px' }}>
            {selectedFixType === 'ai_guide' 
              ? '🎯 Your AI-powered manual guide with detailed implementation steps will be available in your dashboard.'
              : analysisResult?.platform === 'wordpress' 
              ? 'Please enter your WordPress credentials to start auto-fixing.'
              : analysisResult?.platform === 'shopify'
              ? 'Please enter your Shopify credentials to start auto-fixing.'
              : 'Please enter your website credentials to start auto-fixing.'}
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
            <span style={styles.paidBadge}>Available in Dashboard</span>
          </div>
        </div>
        
        {selectedFixType === 'auto_fix' && (
          <>
            {analysisResult?.platform === 'wordpress' && (
              <>
                <input
                  type="text"
                  placeholder="WordPress Site URL (e.g., https://yoursite.com)"
                  value={credentials.wordpress.siteUrl}
                  onChange={(e) => setCredentials({
                    ...credentials,
                    wordpress: { ...credentials.wordpress, siteUrl: e.target.value }
                  })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    marginBottom: '12px',
                    marginTop: '15px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    color: 'white',
                    fontSize: '14px'
                  }}
                />
                <input
                  type="text"
                  placeholder="WordPress Username"
                  value={credentials.wordpress.username}
                  onChange={(e) => setCredentials({
                    ...credentials,
                    wordpress: { ...credentials.wordpress, username: e.target.value }
                  })}
                  style={{
                    width: '100%',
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
                  type="password"
                  placeholder="WordPress Password"
                  value={credentials.wordpress.password}
                  onChange={(e) => setCredentials({
                    ...credentials,
                    wordpress: { ...credentials.wordpress, password: e.target.value }
                  })}
                  style={{
                    width: '100%',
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
                  placeholder="WordPress API Key (Optional)"
                  value={credentials.wordpress.apiKey}
                  onChange={(e) => setCredentials({
                    ...credentials,
                    wordpress: { ...credentials.wordpress, apiKey: e.target.value }
                  })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    marginBottom: '12px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    color: 'white',
                    fontSize: '14px'
                  }}
                />
              </>
            )}
            
            {analysisResult?.platform === 'shopify' && (
              <>
                <input
                  type="text"
                  placeholder="Shopify Store URL (e.g., mystore.myshopify.com)"
                  value={credentials.shopify.storeUrl}
                  onChange={(e) => setCredentials({
                    ...credentials,
                    shopify: { ...credentials.shopify, storeUrl: e.target.value }
                  })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    marginBottom: '12px',
                    marginTop: '15px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    color: 'white',
                    fontSize: '14px'
                  }}
                />
                <input
                  type="text"
                  placeholder="Shopify API Key"
                  value={credentials.shopify.apiKey}
                  onChange={(e) => setCredentials({
                    ...credentials,
                    shopify: { ...credentials.shopify, apiKey: e.target.value }
                  })}
                  style={{
                    width: '100%',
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
                  type="password"
                  placeholder="Shopify Access Token"
                  value={credentials.shopify.accessToken}
                  onChange={(e) => setCredentials({
                    ...credentials,
                    shopify: { ...credentials.shopify, accessToken: e.target.value }
                  })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    marginBottom: '12px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    color: 'white',
                    fontSize: '14px'
                  }}
                />
              </>
            )}
            
            {analysisResult?.platform === 'custom' && (
              <>
                <input
                  type="text"
                  placeholder="Website Admin URL (e.g., https://yoursite.com/admin)"
                  value={credentials.custom.siteUrl}
                  onChange={(e) => setCredentials({
                    ...credentials,
                    custom: { ...credentials.custom, siteUrl: e.target.value }
                  })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    marginBottom: '12px',
                    marginTop: '15px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    color: 'white',
                    fontSize: '14px'
                  }}
                />
                <input
                  type="text"
                  placeholder="Username/Email"
                  value={credentials.custom.username}
                  onChange={(e) => setCredentials({
                    ...credentials,
                    custom: { ...credentials.custom, username: e.target.value }
                  })}
                  style={{
                    width: '100%',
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
                  type="password"
                  placeholder="Password"
                  value={credentials.custom.password}
                  onChange={(e) => setCredentials({
                    ...credentials,
                    custom: { ...credentials.custom, password: e.target.value }
                  })}
                  style={{
                    width: '100%',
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
                  placeholder="API Key (Optional)"
                  value={credentials.custom.apiKey}
                  onChange={(e) => setCredentials({
                    ...credentials,
                    custom: { ...credentials.custom, apiKey: e.target.value }
                  })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    marginBottom: '12px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    color: 'white',
                    fontSize: '14px'
                  }}
                />
                <p style={{ color: '#64748b', fontSize: '12px', marginTop: '10px' }}>
                  🔒 Credentials are encrypted and stored securely.
                </p>
              </>
            )}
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
        <p style={{ color: '#94a3b8' }}>Analyze and fix SEO issues that affect your website ranking</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '8px', flexWrap: 'wrap' }}>
          <span style={{ background: 'rgba(30,144,255,0.15)', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', color: '#1e90ff' }}>🔍 SEO</span>
          <span style={{ background: 'rgba(16,185,129,0.15)', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', color: '#10b981' }}>🤖 AEO</span>
          <span style={{ background: 'rgba(139,92,246,0.15)', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', color: '#8b5cf6' }}>🌐 GEO</span>
          <span style={{ background: 'rgba(245,158,11,0.15)', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', color: '#f59e0b' }}>⚡ AIO</span>
        </div>
        {hasActiveSubscription ? (
          <div style={{ marginTop: '8px', padding: '4px 16px', background: 'rgba(16,185,129,0.15)', borderRadius: '20px', display: 'inline-block' }}>
            <span style={{ color: '#10b981', fontSize: '13px' }}>✅ Active Subscription - Auto-Fix Enabled</span>
          </div>
        ) : (
          <div style={{ marginTop: '8px', padding: '4px 16px', background: 'rgba(245,158,11,0.15)', borderRadius: '20px', display: 'inline-block' }}>
            <span style={{ color: '#f59e0b', fontSize: '13px' }}>FREE ANALYSIS</span>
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
          <p style={{ textAlign: 'center', marginTop: '15px', fontSize: '12px', color: '#64748b' }}>
            Free analysis • Subscribe to auto-fix issues • SEO • AEO • GEO • AIO
          </p>
        </div>
      )}
      
      {isAnalyzing && (
        <div style={{ textAlign: 'center', padding: '50px 40px', background: 'linear-gradient(135deg, rgba(15, 15, 30, 0.95), rgba(20, 20, 40, 0.95))', borderRadius: '20px', marginTop: '20px' }}>
          <div style={{ fontSize: '56px', marginBottom: '20px' }}><span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>🔍</span></div>
          <h3 style={{ color: '#1e90ff', marginBottom: '20px' }}>Finding Issues By AI Which Affecting Your Ranking </h3>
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
      
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default UrlAnalyzer;