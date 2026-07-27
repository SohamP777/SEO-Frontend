// src/pages/Dashboard.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';

// ✅ FIX: Use window.env or hardcode for Vite
const BACKEND_URL = (import.meta as any).env?.VITE_BACKEND_URL || 'https://ai-seo-backend-odm5.onrender.com';

interface ScanHistory {
  id: string;
  url: string;
  score: number;
  issuesFound: number;
  issuesFixed: number;
  createdAt: string;
  recommendations: string[];
  issues?: string[];
  fixedIssues?: string[];
  criticalIssues?: number;
  beforeScore?: number;
}

interface DashboardData {
  totalScans: number;
  currentScore: number;
  averageScore: number;
  totalIssuesFound: number;
  totalIssuesFixed: number;
  improvement: number;
  recentScans: ScanHistory[];
  latestScan: ScanHistory | null;
  bestScore: number;
  worstScore: number;
}

interface AIGuideReport {
  id: string;
  scanId: string;
  recommendations: {
    title: string;
    description: string;
    priority: 'Critical' | 'High' | 'Medium' | 'Low';
    actionItems: string[];
    source?: string;
  }[];
  estimatedTimeline: string;
  effortLevel: string;
  guideSource?: string;
  generatedAt: string;
}

interface AdvancedSEOAnalysis {
  aeo: {
    score: number;
    featured_snippet_ready: boolean;
    recommendations: string[];
    issues: string[];
    goodFindings: string[];
    fixedIssues?: string[];
  };
  geo: {
    score: number;
    local_seo_ready: boolean;
    recommendations: string[];
    issues: string[];
    goodFindings: string[];
    fixedIssues?: string[];
  };
  aio: {
    score: number;
    ai_friendly: boolean;
    recommendations: string[];
    issues: string[];
    goodFindings: string[];
    fixedIssues?: string[];
  };
}

interface TrialData {
  days_remaining: number;
  is_expired: boolean;
  free_trial_used: boolean;
  plan?: string;
  message?: string;
}

interface FixResult {
  success: boolean;
  message: string;
  fixesApplied: string[];
  fixedCount: number;
  newScore: number;
  recommendations: string[];
  scanId?: string;
  url?: string;
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    totalScans: 0,
    currentScore: 0,
    averageScore: 0,
    totalIssuesFound: 0,
    totalIssuesFixed: 0,
    improvement: 0,
    recentScans: [],
    latestScan: null,
    bestScore: 0,
    worstScore: 100
  });
  const [selectedScan, setSelectedScan] = useState<ScanHistory | null>(null);
  const [aiGuideReport, setAiGuideReport] = useState<AIGuideReport | null>(null);
  // ✅ FIX: Remove unused state or prefix with underscore
  // const [loadingAIReport, setLoadingAIReport] = useState(false); // ← REMOVED
  const [error, setError] = useState<string | null>(null);
  
  const [guideData, setGuideData] = useState<any>(null);
  // ✅ FIX: Remove unused state
  // const [guideScanId, setGuideScanId] = useState<string | null>(null); // ← REMOVED
  const [showGuide, setShowGuide] = useState<boolean>(false);
  
 const [_fixResult, setFixResult] = useState<FixResult | null>(null);
const [showFixResults, setShowFixResults] = useState<boolean>(false);
  
  const [trialData, setTrialData] = useState<TrialData | null>(null);
  const [hasActiveSubscription, setHasActiveSubscription] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  
  const [advancedSEO, setAdvancedSEO] = useState<AdvancedSEOAnalysis | null>(null);
  const [activeAdvancedTab, setActiveAdvancedTab] = useState<'aeo' | 'geo' | 'aio'>('aeo');
  const [loadingAdvanced, setLoadingAdvanced] = useState(false);

  // ========== CHECK AUTHENTICATION ==========
  const checkAuthentication = () => {
    const token = localStorage.getItem('token');
    setIsAuthenticated(!!token);
    return !!token;
  };

  // ========== CHECK SUBSCRIPTION & TRIAL STATUS ==========
  const checkSubscriptionStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setHasActiveSubscription(false);
        setTrialData(null);
        return { hasSubscription: false };
      }

      const response = await fetch(`${BACKEND_URL}/api/payment/subscription/status`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        setHasActiveSubscription(false);
        return { hasSubscription: false };
      }

      const data = await response.json();
      const hasSubscription = data.has_active_subscription === true;
      setHasActiveSubscription(hasSubscription);
      
      if (data.free_trial) {
        setTrialData({
          days_remaining: data.free_trial.days_remaining || 0,
          is_expired: data.free_trial.is_expired || false,
          free_trial_used: data.free_trial.free_trial_used || false,
          plan: data.free_trial.plan || 'free',
          message: data.free_trial.message
        });
      } else {
        setTrialData(null);
      }
      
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

  // ========== FETCH GUIDE REPORT FROM API ==========
  const fetchGuideReport = async (scanId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('No token found, skipping guide fetch');
        return;
      }

      console.log('📋 Fetching AI guide for scanId:', scanId);

      const response = await fetch(`${BACKEND_URL}/api/seo/ai-guide/${scanId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        console.log('⚠️ Failed to fetch guide, status:', response.status);
        setAiGuideReport(null);
        setGuideData(null);
        setShowGuide(false);
        return;
      }

      const data = await response.json();
      console.log('📋 Guide API Response:', data);

      if (data.success && data.report) {
        const report = data.report;
        
        if (report.recommendations && Array.isArray(report.recommendations) && report.recommendations.length > 0) {
          console.log('✅ Guide loaded successfully:', report.recommendations.length, 'recommendations');
          setAiGuideReport(report);
          setGuideData(report);
          setShowGuide(true);
        } else {
          console.log('ℹ️ No recommendations in guide for scanId:', scanId);
          const emptyReport = {
            id: report.id || '',
            scanId: report.scanId || scanId,
            recommendations: [],
            estimatedTimeline: report.estimatedTimeline || '2-4 weeks',
            effortLevel: report.effortLevel || 'Medium',
            guideSource: report.guideSource || 'none',
            generatedAt: report.generatedAt || new Date().toISOString()
          };
          setAiGuideReport(emptyReport);
          setGuideData(emptyReport);
          setShowGuide(true);
        }
      } else {
        console.log('ℹ️ No guide found for scanId:', scanId);
        setAiGuideReport(null);
        setGuideData(null);
        setShowGuide(false);
      }
    } catch (error) {
      console.error('Failed to fetch AI guide report:', error);
      setAiGuideReport(null);
      setGuideData(null);
      setShowGuide(false);
    }
  };

  // ========== RENDER TRIAL BANNER ==========
  const renderTrialBanner = () => {
    if (!isAuthenticated) return null;
    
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
            {trialData?.plan?.toUpperCase() || 'Professional'}
          </span>
        </div>
      );
    }

    if (!trialData) return null;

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
            ⚠️ <strong>Trial Expired</strong> - {trialData.message || 'Your free trial has ended.'}
          </span>
          <Link 
            to="/pricing" 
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
          </Link>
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
          <Link 
            to="/pricing" 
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
          </Link>
        </div>
      );
    }

    return null;
  };

  // ========== RENDER TRIAL COUNTDOWN WIDGET ==========
  const renderTrialCountdown = () => {
    if (!isAuthenticated || !trialData) return null;
    
    if (hasActiveSubscription) {
      return (
        <div style={{
          backgroundColor: '#111111',
          borderRadius: '16px',
          padding: '20px',
          border: '1px solid #10b981',
          minWidth: '200px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #2d2d44' }}>
            <span style={{ fontSize: '24px' }}>⭐</span>
            <h3 style={{ color: 'white', fontSize: '16px', fontWeight: '600', margin: 0 }}>Premium Active</h3>
          </div>
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div style={{ fontSize: '14px', color: '#10b981' }}>✅ Active Subscription</div>
            <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>{trialData.plan?.toUpperCase() || 'Professional'} Plan</div>
          </div>
        </div>
      );
    }

    if (trialData.is_expired || trialData.free_trial_used) {
      return (
        <div style={{
          backgroundColor: '#111111',
          borderRadius: '16px',
          padding: '20px',
          border: '1px solid #ef4444',
          minWidth: '200px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #2d2d44' }}>
            <span style={{ fontSize: '24px' }}>⏰</span>
            <h3 style={{ color: 'white', fontSize: '16px', fontWeight: '600', margin: 0 }}>Trial Ended</h3>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '14px', color: '#ef4444' }}>⚠️ Trial Expired</div>
            <Link to="/pricing" style={{ 
              display: 'inline-block', 
              marginTop: '12px', 
              padding: '8px 20px', 
              background: '#ef4444', 
              color: 'white', 
              borderRadius: '8px', 
              textDecoration: 'none', 
              fontSize: '13px', 
              fontWeight: '500' 
            }}>
              Subscribe Now
            </Link>
          </div>
        </div>
      );
    }

    if (trialData.days_remaining > 0) {
      const totalDays = 7;
      const percentageUsed = ((totalDays - trialData.days_remaining) / totalDays) * 100;
      const isUrgent = trialData.days_remaining <= 3;
      const progressColor = isUrgent ? '#ef4444' : trialData.days_remaining <= 5 ? '#f59e0b' : '#3b82f6';

      return (
        <div style={{
          backgroundColor: '#111111',
          borderRadius: '16px',
          padding: '20px',
          border: `1px solid ${progressColor}`,
          minWidth: '200px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #2d2d44' }}>
            <span style={{ fontSize: '24px' }}>⏳</span>
            <h3 style={{ color: 'white', fontSize: '16px', fontWeight: '600', margin: 0 }}>Free Trial</h3>
          </div>
          
          <div style={{ textAlign: 'center', marginBottom: '16px' }}>
            <div style={{ fontSize: '36px', fontWeight: 'bold', color: progressColor }}>{trialData.days_remaining}</div>
            <div style={{ color: '#94a3b8', fontSize: '13px' }}>days remaining</div>
          </div>
          
          <div style={{ width: '100%' }}>
            <div style={{ width: '100%', height: '6px', backgroundColor: '#2d2d44', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ 
                width: `${Math.min(100, percentageUsed)}%`, 
                height: '100%', 
                backgroundColor: progressColor, 
                borderRadius: '4px',
                transition: 'width 0.5s ease'
              }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
              <span style={{ color: '#6b7280', fontSize: '9px' }}>Day 0</span>
              <span style={{ color: '#6b7280', fontSize: '9px' }}>Day {totalDays}</span>
            </div>
          </div>
          
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 0' }}>
              <span style={{ fontSize: '14px' }}>✅</span>
              <span style={{ color: '#d1d5db', fontSize: '12px' }}>Full SEO Analysis</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 0' }}>
              <span style={{ fontSize: '14px' }}>{hasActiveSubscription || !trialData.is_expired ? '✅' : '🔒'}</span>
              <span style={{ color: '#d1d5db', fontSize: '12px' }}>Auto-Fix Issues</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 0' }}>
              <span style={{ fontSize: '14px' }}>✅</span>
              <span style={{ color: '#d1d5db', fontSize: '12px' }}>AI-Powered Reports</span>
            </div>
          </div>
          
          {isUrgent && (
            <Link to="/pricing" style={{
              display: 'block',
              width: '100%',
              padding: '10px',
              marginTop: '16px',
              background: '#ef4444',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              textAlign: 'center',
              textDecoration: 'none',
              fontWeight: '600',
              fontSize: '13px'
            }}>
              Subscribe Now
            </Link>
          )}
        </div>
      );
    }

    return null;
  };

  // ========== RENDER AI MANUAL GUIDE ==========
  const renderAIManualGuide = () => {
    console.log('🔍 renderAIManualGuide called');
    console.log('📋 guideData:', guideData);
    console.log('📋 aiGuideReport:', aiGuideReport);
    
    const report = guideData || aiGuideReport;
    console.log('📋 final report:', report);
    
    if (!report) {
      console.log('❌ No report found');
      return (
        <div style={styles.guideCard}>
          <div style={styles.guideHeaderSection}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <span style={{ fontSize: '40px' }}>📋</span>
              <div>
                <h2 style={{ color: '#1e90ff', margin: 0, fontSize: '28px' }}>AI Manual Guide</h2>
                <p style={{ color: '#94a3b8', margin: '5px 0 0 0' }}>
                  No guide available. Run a new analysis to generate a guide.
                </p>
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <p style={{ color: '#94a3b8', fontSize: '16px' }}>
              🔍 No AI Manual Guide found for this website.
            </p>
            <p style={{ color: '#64748b', fontSize: '14px', marginTop: '8px' }}>
              Click the button below to run a new scan and generate a guide.
            </p>
            <Link to="/analyzer" style={styles.analyzerLink}>
              🔍 Run New Scan to Generate Guide
            </Link>
          </div>
          <div style={styles.guideActions}>
            <button 
              onClick={() => {
                setShowGuide(false);
                setGuideData(null);
                setAiGuideReport(null);
                loadRealData();
              }}
              style={styles.dashboardButton}
            >
              📊 Back to Dashboard
            </button>
          </div>
        </div>
      );
    }

    const recommendations = report.recommendations || [];
    console.log('📋 recommendations count:', recommendations.length);
    
    if (recommendations.length === 0) {
      console.log('📋 No recommendations found - showing fallback message');
      return (
        <div style={styles.guideCard}>
          <div style={styles.guideHeaderSection}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <span style={{ fontSize: '40px' }}>✅</span>
              <div>
                <h2 style={{ color: '#10b981', margin: 0, fontSize: '28px' }}>Your Website is Already Optimized!</h2>
                <p style={{ color: '#94a3b8', margin: '5px 0 0 0' }}>
                  {report.guideSource === 'openai' ? '🤖 AI-Powered' : 
                   report.guideSource === 'manual-fallback' ? '📝 Manual (AI Fallback)' : 
                   '📝 Manual Guide'} • 
                  Generated {report.generatedAt ? new Date(report.generatedAt).toLocaleDateString() : 'Today'}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <span style={{ ...styles.guideBadge, background: 'rgba(16,185,129,0.15)', color: '#10b981' }}>✅ No Issues Found</span>
              <span style={{ ...styles.guideBadge, background: 'rgba(30,144,255,0.15)', color: '#1e90ff' }}>⏱️ {report.estimatedTimeline || '2-4 weeks'}</span>
            </div>
          </div>

          <div style={{ 
            textAlign: 'center', 
            padding: '40px 20px',
            background: 'rgba(16,185,129,0.05)',
            borderRadius: '12px',
            border: '1px solid rgba(16,185,129,0.2)'
          }}>
            <div style={{ fontSize: '64px', marginBottom: '20px' }}>🏆</div>
            <h3 style={{ color: '#10b981', marginBottom: '12px', fontSize: '24px' }}>
              No Critical SEO Issues Found!
            </h3>
            <p style={{ color: '#94a3b8', fontSize: '16px', maxWidth: '600px', margin: '0 auto' }}>
              Your website is already well-optimized for SEO. Keep up the good work!
            </p>
            <p style={{ color: '#64748b', fontSize: '14px', marginTop: '12px' }}>
              📊 Continue monitoring your website regularly to maintain these results.
            </p>
          </div>

          <div style={styles.guideActions}>
            <button 
              onClick={() => {
                setShowGuide(false);
                setGuideData(null);
                setAiGuideReport(null);
                loadRealData();
              }}
              style={styles.dashboardButton}
            >
              📊 Back to Dashboard
            </button>
            <Link to="/analyzer" style={styles.analyzerLink}>
              🔍 Run Another Scan
            </Link>
          </div>
        </div>
      );
    }

    console.log('✅ Rendering recommendations:', recommendations.length);
    const estimatedTimeline = report.estimatedTimeline || '2-4 weeks';
    const effortLevel = report.effortLevel || 'Medium';
    const guideSource = report.guideSource || report.source || 'manual';
    const generatedAt = report.generatedAt || report.createdAt || new Date().toISOString();

    return (
      <div style={styles.guideCard}>
        <div style={styles.guideHeaderSection}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ fontSize: '40px' }}>📋</span>
            <div>
              <h2 style={{ color: '#1e90ff', margin: 0, fontSize: '28px' }}>AI Manual Guide</h2>
              <p style={{ color: '#94a3b8', margin: '5px 0 0 0' }}>
                {guideSource === 'openai' ? '🤖 AI-Powered' : 
                 guideSource === 'manual-fallback' ? '📝 Manual (AI Fallback)' : 
                 '📝 Manual Guide'} • 
                Generated {new Date(generatedAt).toLocaleDateString()}
                {report.scanId && ` • Scan ID: ${report.scanId.substring(0, 8)}`}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ ...styles.guideBadge, background: 'rgba(30,144,255,0.15)', color: '#1e90ff' }}>⏱️ {estimatedTimeline}</span>
            <span style={{ ...styles.guideBadge, background: 'rgba(245,158,11,0.15)', color: '#f59e0b' }}>💪 {effortLevel} Effort</span>
            {guideSource === 'openai' && (
              <span style={{ ...styles.guideBadge, background: 'rgba(16,185,129,0.15)', color: '#10b981' }}>
                ✨ AI Generated
              </span>
            )}
            {guideSource === 'manual-fallback' && (
              <span style={{ ...styles.guideBadge, background: 'rgba(245,158,11,0.15)', color: '#f59e0b' }}>
                ⚠️ Fallback Guide
              </span>
            )}
            {guideSource === 'manual' && (
              <span style={{ ...styles.guideBadge, background: 'rgba(30,144,255,0.15)', color: '#1e90ff' }}>
                📝 Manual Guide
              </span>
            )}
          </div>
        </div>

        <p style={{ color: '#94a3b8', marginBottom: '25px', fontSize: '14px' }}>
          🎯 Follow this step-by-step guide to fix all SEO issues on your website. 
          Each recommendation includes priority level and action items.
        </p>

        {recommendations.map((rec: any, index: number) => {
          const priorityColor = rec.priority === 'Critical' ? '#ef4444' :
                               rec.priority === 'High' ? '#f59e0b' :
                               rec.priority === 'Medium' ? '#3b82f6' : '#10b981';
          
          const recSource = rec.source || rec.guideSource || guideSource;
          
          return (
            <div key={index} style={{
              ...styles.guideItem,
              borderLeft: `4px solid ${priorityColor}`
            }}>
              <div style={styles.guideItemHeader}>
                <h4 style={{ color: 'white', margin: 0, fontSize: '18px' }}>{rec.title}</h4>
                <span style={{
                  ...styles.priorityBadge,
                  background: priorityColor
                }}>
                  {rec.priority || 'Medium'}
                </span>
              </div>
              
              <p style={{ color: '#cbd5e1', marginBottom: '12px', fontSize: '14px' }}>
                {rec.description}
              </p>
              
              <div style={styles.actionItemsContainer}>
                <strong style={{ color: '#94a3b8', fontSize: '13px', display: 'block', marginBottom: '8px' }}>
                  📌 Action Items:
                </strong>
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                  {(rec.actionItems || []).map((item: string, i: number) => (
                    <li key={i} style={{ color: '#cbd5e1', fontSize: '13px', marginBottom: '6px' }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              {recSource && (
                <div style={{ marginTop: '10px', fontSize: '11px', color: '#64748b' }}>
                  Source: {recSource === 'openai' ? '🤖 AI' : 
                           recSource === 'manual-fallback' ? '📝 Manual (Fallback)' : 
                           '📝 Manual'}
                </div>
              )}
            </div>
          );
        })}

        <div style={styles.guideActions}>
          <button 
            onClick={() => {
              setShowGuide(false);
              setGuideData(null);
              setAiGuideReport(null);
              loadRealData();
            }}
            style={styles.dashboardButton}
          >
            📊 Back to Dashboard
          </button>
          <Link to="/analyzer" style={styles.analyzerLink}>
            🔍 Run New Scan
          </Link>
        </div>
      </div>
    );
  };

  // ========== CALCULATE CATEGORY SCORES ==========
  const calculateRealCategoryScores = (scan: ScanHistory) => {
    if (!scan.issues || scan.issues.length === 0) {
      return [];
    }
    
    const issues = scan.issues || [];
    const recommendations = scan.recommendations || [];
    
    if (issues.length === 0) {
      return [];
    }
    
    const countIssuesInCategory = (keywords: string[]): number => {
      return issues.filter(issue => 
        keywords.some(keyword => issue.toLowerCase().includes(keyword))
      ).length;
    };
    
    const countRecsInCategory = (keywords: string[]): number => {
      return recommendations.filter(rec => 
        keywords.some(keyword => rec.toLowerCase().includes(keyword))
      ).length;
    };
    
    const onPageIssues = countIssuesInCategory(['meta', 'title', 'description', 'heading', 'h1', 'h2']);
    const onPageRecs = countRecsInCategory(['meta', 'title', 'description', 'heading', 'h1', 'h2']);
    const onPageScore = Math.max(0, Math.min(100, 100 - (onPageIssues * 6) - (onPageRecs * 3)));
    
    const technicalIssues = countIssuesInCategory(['technical', 'crawl', 'index', 'robot', 'sitemap']);
    const technicalRecs = countRecsInCategory(['technical', 'crawl', 'index', 'robot', 'sitemap']);
    const technicalScore = Math.max(0, Math.min(100, 100 - (technicalIssues * 6) - (technicalRecs * 3)));
    
    const contentIssues = countIssuesInCategory(['content', 'text', 'word', 'readability', 'duplicate']);
    const contentRecs = countRecsInCategory(['content', 'text', 'word', 'readability', 'duplicate']);
    const contentScore = Math.max(0, Math.min(100, 100 - (contentIssues * 5) - (contentRecs * 2)));
    
    const performanceIssues = countIssuesInCategory(['speed', 'performance', 'load', 'time', 'cache']);
    const performanceRecs = countRecsInCategory(['speed', 'performance', 'load', 'time', 'cache']);
    const performanceScore = Math.max(0, Math.min(100, 100 - (performanceIssues * 7) - (performanceRecs * 4)));
    
    const mobileIssues = countIssuesInCategory(['mobile', 'responsive', 'viewport']);
    const mobileRecs = countRecsInCategory(['mobile', 'responsive', 'viewport']);
    const mobileScore = Math.max(0, Math.min(100, 100 - (mobileIssues * 8) - (mobileRecs * 4)));
    
    const categories = [];
    if (onPageIssues > 0 || onPageRecs > 0) {
      categories.push({ name: 'On-Page SEO', score: onPageScore, color: '#3b82f6', issuesCount: onPageIssues });
    }
    if (technicalIssues > 0 || technicalRecs > 0) {
      categories.push({ name: 'Technical SEO', score: technicalScore, color: '#8b5cf6', issuesCount: technicalIssues });
    }
    if (contentIssues > 0 || contentRecs > 0) {
      categories.push({ name: 'Content Quality', score: contentScore, color: '#ec489a', issuesCount: contentIssues });
    }
    if (performanceIssues > 0 || performanceRecs > 0) {
      categories.push({ name: 'Performance', score: performanceScore, color: '#f59e0b', issuesCount: performanceIssues });
    }
    if (mobileIssues > 0 || mobileRecs > 0) {
      categories.push({ name: 'Mobile', score: mobileScore, color: '#10b981', issuesCount: mobileIssues });
    }
    
    return categories;
  };

  // ========== FETCH ADVANCED SEO ANALYSIS ==========
  const fetchAdvancedSEOAnalysis = async (scanId: string) => {
    try {
      setLoadingAdvanced(true);
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${BACKEND_URL}/api/seo/advanced-analysis/${scanId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.analysis && data.analysis.aeo) {
          setAdvancedSEO({
            aeo: {
              score: data.analysis.aeo.score || 0,
              featured_snippet_ready: data.analysis.aeo.featured_snippet_ready || false,
              recommendations: data.analysis.aeo.recommendations || [],
              issues: data.analysis.aeo.issues || [],
              goodFindings: data.analysis.aeo.goodFindings || [],
              fixedIssues: data.analysis.aeo.fixedIssues || []
            },
            geo: {
              score: data.analysis.geo?.score || 0,
              local_seo_ready: data.analysis.geo?.local_seo_ready || false,
              recommendations: data.analysis.geo?.recommendations || [],
              issues: data.analysis.geo?.issues || [],
              goodFindings: data.analysis.geo?.goodFindings || [],
              fixedIssues: data.analysis.geo?.fixedIssues || []
            },
            aio: {
              score: data.analysis.aio?.score || 0,
              ai_friendly: data.analysis.aio?.ai_friendly || false,
              recommendations: data.analysis.aio?.recommendations || [],
              issues: data.analysis.aio?.issues || [],
              goodFindings: data.analysis.aio?.goodFindings || [],
              fixedIssues: data.analysis.aio?.fixedIssues || []
            }
          });
        } else {
          setAdvancedSEO(null);
        }
      } else {
        setAdvancedSEO(null);
      }
    } catch (error) {
      console.error('Failed to fetch advanced SEO analysis:', error);
      setAdvancedSEO(null);
    } finally {
      setLoadingAdvanced(false);
    }
  };

  // ========== FETCH USER SCANS ==========
  const fetchUserScans = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return [];
      }

      const response = await fetch(`${BACKEND_URL}/api/seo/user-scans`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
          return [];
        }
        throw new Error('Failed to fetch scans');
      }

      const data = await response.json();
      return data.scans || [];
    } catch (error) {
      console.error('Error fetching scans:', error);
      return [];
    }
  };

  // ========== LOAD REAL DATA ==========
  const loadRealData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const isAuth = checkAuthentication();
      if (!isAuth) {
        navigate('/login');
        return;
      }
      
      await checkSubscriptionStatus();
      
      const scans = await fetchUserScans();
      
      if (!scans || scans.length === 0) {
        setDashboardData({
          totalScans: 0,
          currentScore: 0,
          averageScore: 0,
          totalIssuesFound: 0,
          totalIssuesFixed: 0,
          improvement: 0,
          recentScans: [],
          latestScan: null,
          bestScore: 0,
          worstScore: 100
        });
        setSelectedScan(null);
        setAdvancedSEO(null);
        setLoading(false);
        return;
      }
      
      scans.sort((a: ScanHistory, b: ScanHistory) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      
      const totalScans = scans.length;
      const latestScan = scans[0] || null;
      
      const currentScore = latestScan?.score || 0;
      const averageScore = totalScans > 0 
        ? Math.round(scans.reduce((sum: number, s: ScanHistory) => sum + (s.score || 0), 0) / totalScans)
        : 0;
      const totalIssuesFound = scans.reduce((sum: number, s: ScanHistory) => sum + (s.issuesFound || 0), 0);
      const totalIssuesFixed = scans.reduce((sum: number, s: ScanHistory) => sum + (s.issuesFixed || 0), 0);
      const bestScore = scans.length > 0 ? Math.max(...scans.map((s: ScanHistory) => s.score || 0)) : 0;
      const worstScore = scans.length > 0 ? Math.min(...scans.map((s: ScanHistory) => s.score || 0)) : 100;
      
      let improvement = 0;
      if (scans.length >= 2) {
        const previousScore = scans[1]?.score || 0;
        improvement = currentScore - previousScore;
      } else if (latestScan?.beforeScore) {
        improvement = currentScore - latestScan.beforeScore;
      }
      
      setDashboardData({
        totalScans,
        currentScore,
        averageScore,
        totalIssuesFound,
        totalIssuesFixed,
        improvement,
        recentScans: scans,
        latestScan,
        bestScore,
        worstScore
      });
      
      setSelectedScan(latestScan);
      
      console.log('🔍 Checking for guide data...');
      console.log('📍 location.state:', location.state);
      
      if (location.state?.guideData) {
        console.log('✅ Found guideData in location.state');
        const guideDataFromState = location.state.guideData;
        
        let formattedGuideData = guideDataFromState;
        
        if (guideDataFromState.data && guideDataFromState.data.recommendations) {
          formattedGuideData = guideDataFromState.data;
        }
        
        if (guideDataFromState.recommendations) {
          formattedGuideData = guideDataFromState;
        }
        
        if (guideDataFromState.guideData) {
          formattedGuideData = guideDataFromState.guideData;
        }
        
        console.log('📋 Setting guideData:', formattedGuideData);
        setGuideData(formattedGuideData);
        setShowGuide(true);
        setLoading(false);
        return;
      }
      
      if (location.state?.guideGenerated && location.state?.guideData) {
        console.log('✅ Guide Generated from Auto-Fix');
        setGuideData(location.state.guideData);
        setShowGuide(true);
        setLoading(false);
        return;
      }
      
      if (location.state?.fixResult) {
        console.log('🔧 Auto-fix result received');
        setFixResult(location.state.fixResult);
        setShowFixResults(true);
        setLoading(false);
        return;
      }
      
      if (location.state?.scanId && !location.state?.guideData && !guideData) {
        console.log('📋 Fetching guide for scanId from state:', location.state.scanId);
        await fetchGuideReport(location.state.scanId);
      }
      
      if (latestScan && latestScan.id && !guideData && !aiGuideReport && !showGuide) {
        console.log('📋 Checking for existing guide for latest scan:', latestScan.id);
        try {
          const token = localStorage.getItem('token');
          if (token) {
            const guideCheckResponse = await fetch(`${BACKEND_URL}/api/seo/ai-guide/${latestScan.id}`, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });
            
            if (guideCheckResponse.ok) {
              const data = await guideCheckResponse.json();
              if (data.report && data.report.recommendations && data.report.recommendations.length > 0) {
                console.log('📋 Found existing guide for latest scan:', latestScan.id);
                setAiGuideReport(data.report);
                setGuideData(data.report);
                setShowGuide(true);
              }
            }
          }
        } catch (err) {
          console.log('⚠️ Error checking for existing guide:', err);
        }
      }
      
      if ((guideData || aiGuideReport) && !showGuide) {
        console.log('📋 Found guide data but showGuide is false, setting to true');
        setShowGuide(true);
        setLoading(false);
        return;
      }
      
      if (latestScan && latestScan.id) {
        await fetchAdvancedSEOAnalysis(latestScan.id);
      }
      
    } catch (error) {
      console.error('Error loading scan data:', error);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [navigate, location.state]);

  // ========== EFFECTS ==========
  useEffect(() => {
    console.log('🔍 Dashboard mounted, location.state:', location.state);
    
    if (location.state?.guideData) {
      console.log('✅ Guide data found in location.state, displaying immediately');
      const guideDataFromState = location.state.guideData;
      
      let formattedGuideData = guideDataFromState;
      if (guideDataFromState.data?.recommendations) {
        formattedGuideData = guideDataFromState.data;
      }
      if (guideDataFromState.guideData?.recommendations) {
        formattedGuideData = guideDataFromState.guideData;
      }
      
      setGuideData(formattedGuideData);
      setShowGuide(true);
      setLoading(false);
      return;
    }
    
    if (location.state?.fixResult) {
      console.log('🔧 Fix result found in location.state');
      setFixResult(location.state.fixResult);
      setShowFixResults(true);
      setLoading(false);
      return;
    }
    
    if (location.state?.guideGenerated && location.state?.guideData) {
      console.log('✅ Guide Generated flag found');
      setGuideData(location.state.guideData);
      setShowGuide(true);
      setLoading(false);
      return;
    }
    
    loadRealData();
    
    const intervalId = setInterval(() => {
      if (!showGuide && !showFixResults) {
        loadRealData();
      }
    }, 300000);
    
    return () => {
      clearInterval(intervalId);
    };
  }, [loadRealData, location.state]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      console.log('⚠️ No token found, redirecting to login');
      navigate('/login');
    } else {
      console.log('✅ Token found, user is authenticated');
    }
  }, [navigate]);

  useEffect(() => {
    if (location.state?.guideData) {
      console.log('🔄 Location state updated with guide data');
      const guideDataFromState = location.state.guideData;
      
      let formattedGuideData = guideDataFromState;
      if (guideDataFromState.data?.recommendations) {
        formattedGuideData = guideDataFromState.data;
      }
      if (guideDataFromState.guideData?.recommendations) {
        formattedGuideData = guideDataFromState.guideData;
      }
      
      setGuideData(formattedGuideData);
      setShowGuide(true);
      setLoading(false);
    }
  }, [location.state]);

  // ========== HELPER FUNCTIONS ==========
  const getScoreColor = (score: number) => {
    if (score >= 85) return '#10b981';
    if (score >= 70) return '#34d399';
    if (score >= 60) return '#fbbf24';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const getScoreGrade = (score: number) => {
    if (score >= 90) return { letter: 'A+', label: 'Excellent', color: '#10b981' };
    if (score >= 80) return { letter: 'A', label: 'Great', color: '#34d399' };
    if (score >= 70) return { letter: 'B', label: 'Good', color: '#fbbf24' };
    if (score >= 60) return { letter: 'C', label: 'Fair', color: '#f59e0b' };
    if (score >= 50) return { letter: 'D', label: 'Needs Work', color: '#f97316' };
    return { letter: 'F', label: 'Critical', color: '#ef4444' };
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // ========== RENDER AEO DETAILS ==========
  const renderAEODetails = () => {
    if (!advancedSEO?.aeo) {
      return (
        <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', textAlign: 'center' }}>
          <p style={{ color: '#94a3b8' }}>No AEO data available from backend</p>
          <p style={{ color: '#64748b', fontSize: '12px' }}>Run a new scan to get AEO analysis</p>
        </div>
      );
    }

    const aeo = advancedSEO.aeo;
    const hasRealData = aeo.score > 0 || aeo.issues.length > 0 || aeo.goodFindings.length > 0;
    
    if (!hasRealData) {
      return (
        <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', textAlign: 'center' }}>
          <p style={{ color: '#94a3b8' }}>No AEO data available from backend</p>
          <p style={{ color: '#64748b', fontSize: '12px' }}>Run a new scan to get AEO analysis</p>
        </div>
      );
    }

    const hasIssues = aeo.issues && aeo.issues.length > 0;
    const hasGoodFindings = aeo.goodFindings && aeo.goodFindings.length > 0;
    const hasFixed = aeo.fixedIssues && aeo.fixedIssues.length > 0;

    return (
      <div style={{ padding: '20px', background: 'rgba(16,185,129,0.08)', borderRadius: '12px', border: '1px solid rgba(16,185,129,0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '15px' }}>
          <span style={{ fontSize: '32px' }}>🤖</span>
          <div>
            <h4 style={{ color: '#10b981', margin: 0 }}>Answer Engine Optimization (AEO)</h4>
            <p style={{ color: '#94a3b8', fontSize: '13px', margin: '5px 0 0 0' }}>Optimize for AI-powered search answers</p>
          </div>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px', marginBottom: '20px' }}>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px' }}>
            <div style={{ color: '#94a3b8', fontSize: '12px' }}>AEO Score</div>
            <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#10b981' }}>{aeo.score}%</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px' }}>
            <div style={{ color: '#94a3b8', fontSize: '12px' }}>Featured Snippet Ready</div>
            <div style={{ fontSize: '24px', marginTop: '5px' }}>{aeo.featured_snippet_ready ? '✅ Yes' : '❌ No'}</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px' }}>
            <div style={{ color: '#94a3b8', fontSize: '12px' }}>Issues Found</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: hasIssues ? '#ef4444' : '#10b981' }}>
              {aeo.issues?.length || 0}
            </div>
          </div>
        </div>

        {hasGoodFindings && (
          <div style={{ marginBottom: '12px' }}>
            <div style={{ color: '#10b981', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>✅ What's Working</div>
            {aeo.goodFindings.map((finding: string, i: number) => (
              <div key={i} style={{ color: '#cbd5e1', fontSize: '13px', padding: '4px 0' }}>• {finding}</div>
            ))}
          </div>
        )}

        {hasIssues && (
          <div style={{ marginBottom: '12px' }}>
            <div style={{ color: '#f59e0b', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>⚠️ Issues to Fix</div>
            {aeo.issues.map((issue: string, i: number) => (
              <div key={i} style={{ color: '#f59e0b', fontSize: '13px', padding: '4px 0' }}>• {issue}</div>
            ))}
          </div>
        )}

        {hasFixed && (
          <div style={{ marginTop: '16px', padding: '16px', background: 'rgba(16,185,129,0.1)', borderRadius: '8px', border: '1px solid rgba(16,185,129,0.2)' }}>
            <div style={{ color: '#10b981', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>✅ Fixed Issues ({aeo.fixedIssues?.length || 0})</div>
            {(aeo.fixedIssues || []).map((issue: string, i: number) => (
              <div key={i} style={{ color: '#6b7280', fontSize: '13px', padding: '4px 0', textDecoration: 'line-through' }}>• {issue}</div>
            ))}
          </div>
        )}

        {aeo.recommendations && aeo.recommendations.length > 0 && (
          <div style={{ marginTop: '16px', padding: '16px', background: 'rgba(30,144,255,0.08)', borderRadius: '8px', border: '1px solid rgba(30,144,255,0.2)' }}>
            <div style={{ color: '#1e90ff', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>💡 Recommendations</div>
            {aeo.recommendations.map((rec: string, i: number) => (
              <div key={i} style={{ color: '#cbd5e1', fontSize: '13px', padding: '4px 0' }}>• {rec}</div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ========== RENDER GEO DETAILS ==========
  const renderGEODetails = () => {
    if (!advancedSEO?.geo) {
      return (
        <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', textAlign: 'center' }}>
          <p style={{ color: '#94a3b8' }}>No GEO data available from backend</p>
          <p style={{ color: '#64748b', fontSize: '12px' }}>Run a new scan to get GEO analysis</p>
        </div>
      );
    }

    const geo = advancedSEO.geo;
    const hasRealData = geo.score > 0 || geo.issues.length > 0 || geo.goodFindings.length > 0;
    
    if (!hasRealData) {
      return (
        <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', textAlign: 'center' }}>
          <p style={{ color: '#94a3b8' }}>No GEO data available from backend</p>
          <p style={{ color: '#64748b', fontSize: '12px' }}>Run a new scan to get GEO analysis</p>
        </div>
      );
    }

    const hasIssues = geo.issues && geo.issues.length > 0;
    const hasGoodFindings = geo.goodFindings && geo.goodFindings.length > 0;
    const hasFixed = geo.fixedIssues && geo.fixedIssues.length > 0;

    return (
      <div style={{ padding: '20px', background: 'rgba(139,92,246,0.08)', borderRadius: '12px', border: '1px solid rgba(139,92,246,0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '15px' }}>
          <span style={{ fontSize: '32px' }}>🌐</span>
          <div>
            <h4 style={{ color: '#8b5cf6', margin: 0 }}>Generative Engine Optimization (GEO)</h4>
            <p style={{ color: '#94a3b8', fontSize: '13px', margin: '5px 0 0 0' }}>Optimize for AI-driven search engines</p>
          </div>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px', marginBottom: '20px' }}>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px' }}>
            <div style={{ color: '#94a3b8', fontSize: '12px' }}>GEO Score</div>
            <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#8b5cf6' }}>{geo.score}%</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px' }}>
            <div style={{ color: '#94a3b8', fontSize: '12px' }}>Local SEO Ready</div>
            <div style={{ fontSize: '24px', marginTop: '5px' }}>{geo.local_seo_ready ? '✅ Yes' : '❌ No'}</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px' }}>
            <div style={{ color: '#94a3b8', fontSize: '12px' }}>Issues Found</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: hasIssues ? '#ef4444' : '#10b981' }}>
              {geo.issues?.length || 0}
            </div>
          </div>
        </div>

        {hasGoodFindings && (
          <div style={{ marginBottom: '12px' }}>
            <div style={{ color: '#10b981', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>✅ What's Working</div>
            {geo.goodFindings.map((finding: string, i: number) => (
              <div key={i} style={{ color: '#cbd5e1', fontSize: '13px', padding: '4px 0' }}>• {finding}</div>
            ))}
          </div>
        )}

        {hasIssues && (
          <div style={{ marginBottom: '12px' }}>
            <div style={{ color: '#f59e0b', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>⚠️ Issues to Fix</div>
            {geo.issues.map((issue: string, i: number) => (
              <div key={i} style={{ color: '#f59e0b', fontSize: '13px', padding: '4px 0' }}>• {issue}</div>
            ))}
          </div>
        )}

        {hasFixed && (
          <div style={{ marginTop: '16px', padding: '16px', background: 'rgba(139,92,246,0.1)', borderRadius: '8px', border: '1px solid rgba(139,92,246,0.2)' }}>
            <div style={{ color: '#8b5cf6', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>✅ Fixed Issues ({geo.fixedIssues?.length || 0})</div>
            {(geo.fixedIssues || []).map((issue: string, i: number) => (
              <div key={i} style={{ color: '#6b7280', fontSize: '13px', padding: '4px 0', textDecoration: 'line-through' }}>• {issue}</div>
            ))}
          </div>
        )}

        {geo.recommendations && geo.recommendations.length > 0 && (
          <div style={{ marginTop: '16px', padding: '16px', background: 'rgba(30,144,255,0.08)', borderRadius: '8px', border: '1px solid rgba(30,144,255,0.2)' }}>
            <div style={{ color: '#1e90ff', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>💡 Recommendations</div>
            {geo.recommendations.map((rec: string, i: number) => (
              <div key={i} style={{ color: '#cbd5e1', fontSize: '13px', padding: '4px 0' }}>• {rec}</div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ========== RENDER AIO DETAILS ==========
  const renderAIODetails = () => {
    if (!advancedSEO?.aio) {
      return (
        <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', textAlign: 'center' }}>
          <p style={{ color: '#94a3b8' }}>No AIO data available from backend</p>
          <p style={{ color: '#64748b', fontSize: '12px' }}>Run a new scan to get AIO analysis</p>
        </div>
      );
    }

    const aio = advancedSEO.aio;
    const hasRealData = aio.score > 0 || aio.issues.length > 0 || aio.goodFindings.length > 0;
    
    if (!hasRealData) {
      return (
        <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', textAlign: 'center' }}>
          <p style={{ color: '#94a3b8' }}>No AIO data available from backend</p>
          <p style={{ color: '#64748b', fontSize: '12px' }}>Run a new scan to get AIO analysis</p>
        </div>
      );
    }

    const hasIssues = aio.issues && aio.issues.length > 0;
    const hasGoodFindings = aio.goodFindings && aio.goodFindings.length > 0;
    const hasFixed = aio.fixedIssues && aio.fixedIssues.length > 0;

    return (
      <div style={{ padding: '20px', background: 'rgba(245,158,11,0.08)', borderRadius: '12px', border: '1px solid rgba(245,158,11,0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '15px' }}>
          <span style={{ fontSize: '32px' }}>⚡</span>
          <div>
            <h4 style={{ color: '#f59e0b', margin: 0 }}>Artificial Intelligence Optimization (AIO)</h4>
            <p style={{ color: '#94a3b8', fontSize: '13px', margin: '5px 0 0 0' }}>Make your content AI-friendly</p>
          </div>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px', marginBottom: '20px' }}>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px' }}>
            <div style={{ color: '#94a3b8', fontSize: '12px' }}>AIO Score</div>
            <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#f59e0b' }}>{aio.score}%</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px' }}>
            <div style={{ color: '#94a3b8', fontSize: '12px' }}>AI-Friendly Content</div>
            <div style={{ fontSize: '24px', marginTop: '5px' }}>{aio.ai_friendly ? '✅ Yes' : '❌ No'}</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px' }}>
            <div style={{ color: '#94a3b8', fontSize: '12px' }}>Issues Found</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: hasIssues ? '#ef4444' : '#10b981' }}>
              {aio.issues?.length || 0}
            </div>
          </div>
        </div>

        {hasGoodFindings && (
          <div style={{ marginBottom: '12px' }}>
            <div style={{ color: '#10b981', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>✅ What's Working</div>
            {aio.goodFindings.map((finding: string, i: number) => (
              <div key={i} style={{ color: '#cbd5e1', fontSize: '13px', padding: '4px 0' }}>• {finding}</div>
            ))}
          </div>
        )}

        {hasIssues && (
          <div style={{ marginBottom: '12px' }}>
            <div style={{ color: '#f59e0b', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>⚠️ Issues to Fix</div>
            {aio.issues.map((issue: string, i: number) => (
              <div key={i} style={{ color: '#f59e0b', fontSize: '13px', padding: '4px 0' }}>• {issue}</div>
            ))}
          </div>
        )}

        {hasFixed && (
          <div style={{ marginTop: '16px', padding: '16px', background: 'rgba(245,158,11,0.1)', borderRadius: '8px', border: '1px solid rgba(245,158,11,0.2)' }}>
            <div style={{ color: '#f59e0b', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>✅ Fixed Issues ({aio.fixedIssues?.length || 0})</div>
            {(aio.fixedIssues || []).map((issue: string, i: number) => (
              <div key={i} style={{ color: '#6b7280', fontSize: '13px', padding: '4px 0', textDecoration: 'line-through' }}>• {issue}</div>
            ))}
          </div>
        )}

        {aio.recommendations && aio.recommendations.length > 0 && (
          <div style={{ marginTop: '16px', padding: '16px', background: 'rgba(30,144,255,0.08)', borderRadius: '8px', border: '1px solid rgba(30,144,255,0.2)' }}>
            <div style={{ color: '#1e90ff', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>💡 Recommendations</div>
            {aio.recommendations.map((rec: string, i: number) => (
              <div key={i} style={{ color: '#cbd5e1', fontSize: '13px', padding: '4px 0' }}>• {rec}</div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ========== RENDER ADVANCED SEO TABS ==========
  const renderAdvancedSEOTabs = () => {
    if (loadingAdvanced) {
      return (
        <div style={{ textAlign: 'center', padding: '30px' }}>
          <div style={styles.spinnerSmall}></div>
          <p style={{ color: '#94a3b8', marginTop: '12px', fontSize: '13px' }}>Loading advanced SEO analysis...</p>
        </div>
      );
    }

    const hasAdvancedData = advancedSEO && (
      (advancedSEO.aeo && (advancedSEO.aeo.score > 0 || advancedSEO.aeo.issues.length > 0)) ||
      (advancedSEO.geo && (advancedSEO.geo.score > 0 || advancedSEO.geo.issues.length > 0)) ||
      (advancedSEO.aio && (advancedSEO.aio.score > 0 || advancedSEO.aio.issues.length > 0))
    );

    if (!hasAdvancedData) {
      return (
        <div style={{ 
          padding: '40px', 
          textAlign: 'center', 
          background: 'rgba(255,255,255,0.03)', 
          borderRadius: '12px',
          border: '1px dashed rgba(255,255,255,0.1)'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📊</div>
          <h4 style={{ color: '#e5e7eb', marginBottom: '8px' }}>No Advanced SEO Data Available</h4>
          <p style={{ color: '#94a3b8', fontSize: '13px' }}>
            Run a new website scan to get AEO, GEO, and AIO analysis from the backend
          </p>
          <Link to="/analyzer" style={{ 
            display: 'inline-block', 
            marginTop: '16px', 
            padding: '10px 24px',
            background: '#3b82f6',
            color: 'white',
            borderRadius: '8px',
            textDecoration: 'none',
            fontWeight: '500'
          }}>
            🚀 Run New Scan
          </Link>
        </div>
      );
    }

    const tabs = [
      { id: 'aeo' as const, label: '🤖 AEO', color: '#10b981' },
      { id: 'geo' as const, label: '🌐 GEO', color: '#8b5cf6' },
      { id: 'aio' as const, label: '⚡ AIO', color: '#f59e0b' }
    ];

    return (
      <div style={{ marginTop: '20px' }}>
        <div style={{ 
          display: 'flex', 
          gap: '10px', 
          marginBottom: '20px',
          flexWrap: 'wrap',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          paddingBottom: '15px'
        }}>
          {tabs.map((tab) => {
            const hasData = advancedSEO && (
              (tab.id === 'aeo' && (advancedSEO.aeo?.score > 0 || advancedSEO.aeo?.issues?.length > 0)) ||
              (tab.id === 'geo' && (advancedSEO.geo?.score > 0 || advancedSEO.geo?.issues?.length > 0)) ||
              (tab.id === 'aio' && (advancedSEO.aio?.score > 0 || advancedSEO.aio?.issues?.length > 0))
            );
            
            return (
              <button 
                key={tab.id}
                onClick={() => setActiveAdvancedTab(tab.id)}
                style={{
                  padding: '10px 20px',
                  background: activeAdvancedTab === tab.id ? tab.color : 'transparent',
                  border: `1px solid ${tab.color}`,
                  borderRadius: '8px',
                  color: activeAdvancedTab === tab.id ? 'white' : tab.color,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  fontSize: '14px',
                  fontWeight: activeAdvancedTab === tab.id ? 'bold' : 'normal',
                  opacity: hasData ? 1 : 0.4
                }}
                disabled={!hasData}
              >
                {tab.label} {!hasData && '🔒'}
              </button>
            );
          })}
        </div>
        
        {activeAdvancedTab === 'aeo' && renderAEODetails()}
        {activeAdvancedTab === 'geo' && renderGEODetails()}
        {activeAdvancedTab === 'aio' && renderAIODetails()}
      </div>
    );
  };

  // ========== RENDER NORMAL DASHBOARD ==========
  const renderDashboard = () => {
    if (loading) {
      return (
        <div style={styles.loadingContainer}>
          <div style={styles.spinner}></div>
          <p style={styles.loadingText}>Loading dashboard...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div style={styles.container}>
          <div style={styles.errorContainer}>
            <div style={styles.errorIcon}>⚠️</div>
            <h2 style={styles.errorTitle}>Error Loading Dashboard</h2>
            <p style={styles.errorText}>{error}</p>
            <button onClick={loadRealData} style={styles.retryBtn}>Try Again</button>
          </div>
        </div>
      );
    }

    const grade = getScoreGrade(dashboardData.currentScore);
    const scoreColor = getScoreColor(dashboardData.currentScore);

    const scoreTrendData = dashboardData.recentScans.length > 0 
      ? [...dashboardData.recentScans].reverse().slice(-10).map(scan => ({
          date: formatDate(scan.createdAt),
          score: scan.score
        }))
      : [];

    const categoryScores = selectedScan && selectedScan.issues && selectedScan.issues.length > 0 
      ? calculateRealCategoryScores(selectedScan) 
      : [];

    return (
      <div style={styles.container}>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
          @keyframes slideIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .slide-in { animation: slideIn 0.3s ease-out; }
          .card-hover { transition: transform 0.2s ease, box-shadow 0.2s ease; }
          .card-hover:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(0, 0, 0, 0.3); }
        `}</style>

        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>
              <span style={styles.titleIcon}>📊</span>
              SEO Dashboard
            </h1>
            <p style={styles.subtitle}>Real SEO data from your website scans</p>
          </div>
          <div style={styles.headerActions}>
            <Link to="/analyzer" style={styles.homeBtn}>🔍 New Scan</Link>
            <Link to="/" style={styles.homeBtn}>← Back to Home</Link>
            <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
          </div>
        </div>

        {renderTrialBanner()}

        {dashboardData.totalScans === 0 ? (
          <div style={styles.emptyState}>
            <div style={styles.emptyIcon}>🔍</div>
            <h2 style={styles.emptyTitle}>No SEO Scans Yet</h2>
            <p style={styles.emptyText}>Run your first website analysis to see real SEO data here</p>
            <Link to="/analyzer" style={styles.emptyBtn}>Start Your First Scan →</Link>
          </div>
        ) : (
          <div className="slide-in">
            <div style={styles.trialGrid}>
              <div style={styles.trialWidget}>
                {renderTrialCountdown()}
              </div>
              
              <div style={styles.mainContent}>
                <div style={styles.heroCard} className="card-hover">
                  <div style={styles.heroLeft}>
                    <div style={styles.scoreContainer}>
                      <svg width="160" height="160" viewBox="0 0 160 160">
                        <circle cx="80" cy="80" r="70" fill="none" stroke="#2d2d44" strokeWidth="12" />
                        <circle 
                          cx="80" cy="80" r="70" fill="none" 
                          stroke={scoreColor} strokeWidth="12" 
                          strokeDasharray={`${(dashboardData.currentScore / 100) * 440} 440`}
                          strokeLinecap="round"
                          transform="rotate(-90 80 80)"
                        />
                      </svg>
                      <div style={styles.scoreText}>
                        <span style={{ ...styles.scoreNumber, color: scoreColor }}>{dashboardData.currentScore}</span>
                        <span style={styles.scoreTotal}>/100</span>
                      </div>
                    </div>
                    <div style={styles.heroInfo}>
                      <div style={{ ...styles.gradeBadge, backgroundColor: `${grade.color}15`, color: grade.color }}>
                        Grade {grade.letter} • {grade.label}
                      </div>
                      <h2 style={styles.heroUrl}>{selectedScan?.url || 'N/A'}</h2>
                      <p style={styles.heroDate}>Last scanned: {selectedScan ? formatDate(selectedScan.createdAt) : 'Never'}</p>
                      {selectedScan?.issuesFound !== undefined && (
                        <p style={{ color: '#94a3b8', fontSize: '12px', marginTop: '4px' }}>
                          {selectedScan.issuesFound} issues found • {selectedScan.issuesFixed || 0} fixed
                        </p>
                      )}
                    </div>
                  </div>
                  <div style={styles.heroStats}>
                    <div style={styles.heroStat}>
                      <span style={styles.heroStatValue}>{selectedScan?.issuesFound || 0}</span>
                      <span style={styles.heroStatLabel}>Issues Found</span>
                      {selectedScan?.criticalIssues && selectedScan.criticalIssues > 0 && (
                        <span style={styles.criticalTag}>{selectedScan.criticalIssues} Critical</span>
                      )}
                    </div>
                    <div style={styles.heroStat}>
                      <span style={{ ...styles.heroStatValue, color: '#10b981' }}>{selectedScan?.issuesFixed || 0}</span>
                      <span style={styles.heroStatLabel}>Issues Fixed</span>
                    </div>
                    <div style={styles.heroStat}>
                      <span style={{ ...styles.heroStatValue, color: dashboardData.improvement >= 0 ? '#10b981' : '#ef4444' }}>
                        {dashboardData.improvement !== 0 ? (dashboardData.improvement >= 0 ? '+' : '') + dashboardData.improvement : '—'}
                      </span>
                      <span style={styles.heroStatLabel}>Points Gained</span>
                    </div>
                  </div>
                </div>

                <div style={styles.statsGrid}>
                  <div style={styles.statCard} className="card-hover">
                    <div style={styles.statIcon}>🌐</div>
                    <div style={styles.statValue}>{dashboardData.totalScans}</div>
                    <div style={styles.statLabel}>Total Scans</div>
                  </div>
                  <div style={styles.statCard} className="card-hover">
                    <div style={styles.statIcon}>📈</div>
                    <div style={styles.statValue}>{dashboardData.averageScore}</div>
                    <div style={styles.statLabel}>Average Score</div>
                  </div>
                  <div style={styles.statCard} className="card-hover">
                    <div style={styles.statIcon}>✅</div>
                    <div style={styles.statValue}>{dashboardData.totalIssuesFixed}</div>
                    <div style={styles.statLabel}>Total Fixed</div>
                  </div>
                  <div style={styles.statCard} className="card-hover">
                    <div style={styles.statIcon}>🏆</div>
                    <div style={styles.statValue}>{dashboardData.bestScore}</div>
                    <div style={styles.statLabel}>Best Score</div>
                  </div>
                </div>

                {scoreTrendData.length > 1 && (
                  <div style={styles.chartCard} className="card-hover">
                    <h3 style={styles.chartTitle}>📈 SEO Score Improvement Over Time</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <AreaChart data={scoreTrendData}>
                        <defs>
                          <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2d2d44" />
                        <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
                        <YAxis stroke="#6b7280" fontSize={12} domain={[0, 100]} />
                        <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #3b82f6', borderRadius: '8px' }} />
                        <Area type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} fill="url(#scoreGradient)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {categoryScores.length > 0 && (
                  <div style={styles.chartCard} className="card-hover">
                    <h3 style={styles.chartTitle}>🎯 Category Performance (Based on Real Issues)</h3>
                    <div style={styles.categoryList}>
                      {categoryScores.map((cat, idx) => (
                        <div key={idx} style={styles.categoryItem}>
                          <div style={styles.categoryHeader}>
                            <span style={{ color: cat.color, fontSize: '14px' }}>●</span>
                            <span style={styles.categoryName}>{cat.name}</span>
                            <span style={{ ...styles.categoryScore, color: cat.score >= 70 ? '#10b981' : cat.score >= 50 ? '#f59e0b' : '#ef4444' }}>
                              {cat.score}/100
                            </span>
                          </div>
                          <div style={styles.categoryBarContainer}>
                            <div style={{ ...styles.categoryBar, width: `${cat.score}%`, backgroundColor: cat.color }} />
                          </div>
                          {cat.issuesCount > 0 && (
                            <div style={styles.categoryIssues}>{cat.issuesCount} issue{cat.issuesCount !== 1 ? 's' : ''} affecting this category</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div style={styles.chartCard} className="card-hover">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                    <h3 style={{ ...styles.chartTitle, marginBottom: 0 }}>🧠 Advanced SEO Analysis</h3>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <span style={{ fontSize: '11px', color: '#10b981', background: 'rgba(16,185,129,0.15)', padding: '2px 10px', borderRadius: '12px' }}>AEO</span>
                      <span style={{ fontSize: '11px', color: '#8b5cf6', background: 'rgba(139,92,246,0.15)', padding: '2px 10px', borderRadius: '12px' }}>GEO</span>
                      <span style={{ fontSize: '11px', color: '#f59e0b', background: 'rgba(245,158,11,0.15)', padding: '2px 10px', borderRadius: '12px' }}>AIO</span>
                    </div>
                  </div>
                  <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '20px' }}>
                    Real data from backend analysis - optimize for AI-powered search engines
                  </p>
                  {renderAdvancedSEOTabs()}
                </div>

                {selectedScan?.recommendations && selectedScan.recommendations.length > 0 && (
                  <div style={styles.recommendationsCard} className="card-hover">
                    <h3 style={styles.chartTitle}>💡 Quick Recommendations (From Scan)</h3>
                    <div style={styles.recommendationsGrid}>
                      {selectedScan.recommendations.slice(0, 6).map((rec, idx) => (
                        <div key={idx} style={styles.recommendationItem}>
                          <span style={styles.recIcon}>→</span>
                          <span style={styles.recText}>{rec}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedScan && selectedScan.fixedIssues && selectedScan.fixedIssues.length > 0 && (
                  <div style={styles.detailCard} className="card-hover">
                    <div style={styles.detailHeader}>
                      <span style={styles.detailIcon}>✅</span>
                      <h3 style={styles.detailTitle}>Fixed Issues ({selectedScan.fixedIssues.length})</h3>
                    </div>
                    <div style={styles.fixedGrid}>
                      {selectedScan.fixedIssues.map((issue, idx) => (
                        <div key={idx} style={styles.fixedItem}>
                          <span style={styles.checkMark}>✓</span>
                          <span style={styles.fixedText}>{issue}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedScan && selectedScan.issues && selectedScan.issues.length > 0 && (
                  <div style={styles.detailCard} className="card-hover">
                    <div style={styles.detailHeader}>
                      <span style={styles.detailIcon}>⚠️</span>
                      <h3 style={styles.detailTitle}>Pending Issues ({selectedScan.issues.length})</h3>
                    </div>
                    <div style={styles.fixedGrid}>
                      {selectedScan.issues.slice(0, 10).map((issue, idx) => (
                        <div key={idx} style={styles.issueItem}>
                          <div style={styles.redDot}></div>
                          <span style={styles.issueText}>{issue}</span>
                        </div>
                      ))}
                      {selectedScan.issues.length > 10 && (
                        <p style={styles.moreText}>+{selectedScan.issues.length - 10} more issues</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ========== MAIN RENDER ==========
  console.log('🔍 Main render - showGuide:', showGuide, 'guideData:', guideData ? 'exists' : 'null');

  return (
    <div style={styles.container}>
      {renderTrialBanner()}
      {renderDashboard()}
      {(showGuide && (guideData || aiGuideReport)) && (
        <div style={{ marginTop: '30px' }}>
          {renderAIManualGuide()}
        </div>
      )}
    </div>
  );
};

// ========== STYLES (MUST BE OUTSIDE COMPONENT) ==========
const styles: { [key: string]: React.CSSProperties } = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#000000',
    padding: '24px',
    color: '#ffffff'
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    backgroundColor: '#000000',
    color: 'white'
  },
  spinner: {
    width: '48px',
    height: '48px',
    border: '3px solid #1f2937',
    borderTopColor: '#3b82f6',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    marginBottom: '16px'
  },
  spinnerSmall: {
    width: '24px',
    height: '24px',
    border: '2px solid #1f2937',
    borderTopColor: '#3b82f6',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    margin: '0 auto'
  },
  loadingText: {
    color: '#9ca3af'
  },
  errorContainer: {
    textAlign: 'center',
    padding: '60px 40px',
    backgroundColor: '#111111',
    borderRadius: '16px',
    border: '1px solid #ef4444'
  },
  errorIcon: {
    fontSize: '48px',
    marginBottom: '20px'
  },
  errorTitle: {
    color: '#ef4444',
    fontSize: '24px',
    marginBottom: '12px'
  },
  errorText: {
    color: '#9ca3af',
    marginBottom: '28px'
  },
  retryBtn: {
    padding: '10px 24px',
    backgroundColor: '#3b82f6',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    marginBottom: '24px'
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#ffffff',
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  titleIcon: {
    fontSize: '28px'
  },
  subtitle: {
    color: '#6b7280',
    fontSize: '13px',
    marginTop: '4px'
  },
  headerActions: {
    display: 'flex',
    gap: '12px'
  },
  homeBtn: {
    padding: '10px 20px',
    backgroundColor: '#1f2937',
    border: '1px solid #374151',
    borderRadius: '8px',
    color: '#e5e7eb',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    textDecoration: 'none'
  },
  logoutBtn: {
    padding: '10px 20px',
    backgroundColor: 'rgba(239,68,68,0.15)',
    border: '1px solid rgba(239,68,68,0.3)',
    borderRadius: '8px',
    color: '#ef4444',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer'
  },
  emptyState: {
    textAlign: 'center',
    padding: '80px 40px',
    backgroundColor: '#111111',
    borderRadius: '16px',
    marginTop: '40px',
    border: '1px solid #2d2d44'
  },
  emptyIcon: {
    fontSize: '64px',
    marginBottom: '20px'
  },
  emptyTitle: {
    color: 'white',
    fontSize: '24px',
    marginBottom: '12px'
  },
  emptyText: {
    color: '#9ca3af',
    marginBottom: '28px',
    fontSize: '14px'
  },
  emptyBtn: {
    display: 'inline-block',
    padding: '12px 28px',
    backgroundColor: '#3b82f6',
    color: 'white',
    textDecoration: 'none',
    borderRadius: '8px',
    fontWeight: '500'
  },
  trialGrid: {
    display: 'grid',
    gridTemplateColumns: '300px 1fr',
    gap: '24px',
    marginBottom: '24px'
  },
  trialWidget: {},
  mainContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  heroCard: {
    backgroundColor: '#111111',
    borderRadius: '16px',
    padding: '32px',
    marginBottom: '24px',
    border: '1px solid #2d2d44'
  },
  heroLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '32px',
    flexWrap: 'wrap',
    marginBottom: '28px'
  },
  scoreContainer: {
    position: 'relative',
    width: '160px',
    height: '160px'
  },
  scoreText: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    textAlign: 'center'
  },
  scoreNumber: {
    fontSize: '44px',
    fontWeight: 'bold'
  },
  scoreTotal: {
    fontSize: '14px',
    color: '#6b7280'
  },
  heroInfo: {
    flex: 1
  },
  gradeBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
    marginBottom: '12px'
  },
  heroUrl: {
    color: 'white',
    fontSize: '16px',
    margin: '0 0 6px 0',
    wordBreak: 'break-all'
  },
  heroDate: {
    color: '#6b7280',
    fontSize: '12px',
    margin: 0
  },
  heroStats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '20px',
    paddingTop: '24px',
    borderTop: '1px solid #2d2d44'
  },
  heroStat: {
    textAlign: 'center'
  },
  heroStatValue: {
    display: 'block',
    fontSize: '32px',
    fontWeight: 'bold',
    color: 'white'
  },
  heroStatLabel: {
    display: 'block',
    fontSize: '12px',
    color: '#6b7280',
    marginTop: '6px'
  },
  criticalTag: {
    display: 'inline-block',
    padding: '2px 8px',
    backgroundColor: 'rgba(239,68,68,0.15)',
    color: '#ef4444',
    borderRadius: '12px',
    fontSize: '10px',
    marginTop: '6px'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '20px',
    marginBottom: '24px'
  },
  statCard: {
    backgroundColor: '#111111',
    borderRadius: '12px',
    padding: '20px',
    textAlign: 'center',
    border: '1px solid #2d2d44'
  },
  statIcon: {
    fontSize: '28px',
    marginBottom: '8px'
  },
  statValue: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: 'white'
  },
  statLabel: {
    fontSize: '12px',
    color: '#6b7280',
    marginTop: '4px'
  },
  chartCard: {
    backgroundColor: '#111111',
    borderRadius: '16px',
    padding: '24px',
    marginBottom: '24px',
    border: '1px solid #2d2d44'
  },
  chartTitle: {
    color: 'white',
    fontSize: '16px',
    fontWeight: '600',
    marginBottom: '20px'
  },
  categoryList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  categoryItem: {
    width: '100%'
  },
  categoryHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '8px'
  },
  categoryName: {
    color: '#e5e7eb',
    fontSize: '13px',
    fontWeight: '500',
    flex: 1
  },
  categoryScore: {
    fontSize: '13px',
    fontWeight: '600'
  },
  categoryBarContainer: {
    backgroundColor: '#2d2d44',
    borderRadius: '6px',
    height: '8px',
    overflow: 'hidden'
  },
  categoryBar: {
    height: '100%',
    borderRadius: '6px',
    transition: 'width 0.5s ease'
  },
  categoryIssues: {
    fontSize: '10px',
    color: '#6b7280',
    marginTop: '4px'
  },
  loadingCard: {
    backgroundColor: '#111111',
    borderRadius: '16px',
    padding: '48px',
    marginBottom: '24px',
    textAlign: 'center',
    border: '1px solid #2d2d44'
  },
  loadingCardText: {
    color: '#9ca3af',
    fontSize: '13px',
    marginTop: '12px'
  },
  guideCard: {
    backgroundColor: '#0a0a2a',
    borderRadius: '20px',
    padding: '28px',
    marginBottom: '24px',
    border: '2px solid #3b82f6'
  },
  guideHeaderSection: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: '20px',
    marginBottom: '25px',
    paddingBottom: '20px',
    borderBottom: '2px solid rgba(30,144,255,0.2)'
  },
  guideItem: {
    background: 'rgba(255,255,255,0.05)',
    padding: '20px',
    marginBottom: '20px',
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.08)'
  },
  guideItemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px',
    marginBottom: '12px'
  },
  priorityBadge: {
    padding: '4px 14px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
    color: 'white'
  },
  actionItemsContainer: {
    marginTop: '12px',
    padding: '12px 16px',
    background: 'rgba(0,0,0,0.2)',
    borderRadius: '8px'
  },
  guideActions: {
    display: 'flex',
    gap: '15px',
    marginTop: '30px',
    paddingTop: '20px',
    borderTop: '1px solid rgba(255,255,255,0.1)',
    flexWrap: 'wrap'
  },
  guideBadge: {
    padding: '4px 14px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '500'
  },
  recommendationsCard: {
    backgroundColor: '#111111',
    borderRadius: '16px',
    padding: '24px',
    marginBottom: '24px',
    border: '1px solid #2d2d44'
  },
  recommendationsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '12px',
    marginTop: '16px'
  },
  recommendationItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '12px',
    backgroundColor: '#1a1a2e',
    borderRadius: '8px'
  },
  recIcon: {
    color: '#3b82f6',
    fontSize: '14px'
  },
  recText: {
    color: '#e5e7eb',
    fontSize: '12px',
    lineHeight: '1.4',
    flex: 1
  },
  detailCard: {
    backgroundColor: '#111111',
    borderRadius: '16px',
    padding: '24px',
    marginBottom: '24px',
    border: '1px solid #2d2d44'
  },
  detailHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '20px',
    paddingBottom: '12px',
    borderBottom: '1px solid #2d2d44'
  },
  detailIcon: {
    fontSize: '22px'
  },
  detailTitle: {
    color: 'white',
    fontSize: '15px',
    fontWeight: '600',
    margin: 0
  },
  fixedGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '10px'
  },
  fixedItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px',
    backgroundColor: '#1a1a2e',
    borderRadius: '8px'
  },
  issueItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px',
    backgroundColor: 'rgba(239,68,68,0.08)',
    borderRadius: '8px'
  },
  checkMark: {
    color: '#10b981',
    fontSize: '12px'
  },
  redDot: {
    width: '6px',
    height: '6px',
    backgroundColor: '#ef4444',
    borderRadius: '50%'
  },
  fixedText: {
    color: '#9ca3af',
    fontSize: '12px',
    textDecoration: 'line-through'
  },
  issueText: {
    color: '#e5e7eb',
    fontSize: '12px'
  },
  moreText: {
    color: '#6b7280',
    textAlign: 'center',
    padding: '12px',
    fontSize: '11px',
    fontStyle: 'italic',
    gridColumn: 'span 2'
  },
  fixResultCard: {
    backgroundColor: '#0a2a1a',
    borderRadius: '20px',
    padding: '28px',
    marginBottom: '24px',
    border: '2px solid #10b981'
  },
  fixResultHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: '20px',
    marginBottom: '25px',
    paddingBottom: '20px',
    borderBottom: '2px solid rgba(16,185,129,0.2)'
  },
  fixBadge: {
    padding: '4px 14px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '500'
  },
  fixListContainer: {
    marginBottom: '20px',
    padding: '16px',
    background: 'rgba(16,185,129,0.05)',
    borderRadius: '12px',
    border: '1px solid rgba(16,185,129,0.1)'
  },
  fixList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '8px'
  },
  fixItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px 12px',
    background: 'rgba(255,255,255,0.03)',
    borderRadius: '6px'
  },
  fixCheck: {
    color: '#10b981',
    fontSize: '16px',
    fontWeight: 'bold'
  },
  fixText: {
    color: '#cbd5e1',
    fontSize: '13px'
  },
  recListContainer: {
    marginBottom: '20px',
    padding: '16px',
    background: 'rgba(245,158,11,0.05)',
    borderRadius: '12px',
    border: '1px solid rgba(245,158,11,0.1)'
  },
  recList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  recItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
    padding: '6px 0'
  },
  recBullet: {
    color: '#f59e0b',
    fontSize: '14px'
  },
  fixActions: {
    display: 'flex',
    gap: '15px',
    marginTop: '20px',
    paddingTop: '20px',
    borderTop: '1px solid rgba(255,255,255,0.1)',
    flexWrap: 'wrap'
  },
  dashboardButton: {
    padding: '12px 28px',
    background: 'linear-gradient(135deg, #1e90ff, #3b82f6)',
    border: 'none',
    borderRadius: '10px',
    color: 'white',
    cursor: 'pointer',
    fontSize: '15px',
    fontWeight: '500',
    transition: 'all 0.2s ease'
  },
  analyzerLink: {
    padding: '12px 28px',
    background: 'transparent',
    border: '2px solid #1e90ff',
    borderRadius: '10px',
    color: '#1e90ff',
    cursor: 'pointer',
    fontSize: '15px',
    fontWeight: '500',
    textDecoration: 'none',
    transition: 'all 0.2s ease'
  }
};

export default Dashboard;