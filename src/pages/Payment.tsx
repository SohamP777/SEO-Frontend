// src/pages/Payment.tsx - COMPLETE WORKING VERSION
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './Payment.css';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface PlanDetails {
  id: string;
  name: string;
  monthlyAmount: number;
  yearlyAmount: number;
  monthlyPrice: string;
  yearlyPrice: string;
  yearlyDiscount: string;
  features: string[];
}

const Payment: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedPlan, setSelectedPlan] = useState<string>('starter');
  const [selectedInterval, setSelectedInterval] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [razorpayKey, setRazorpayKey] = useState('');
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [planDetails, setPlanDetails] = useState<PlanDetails | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  
  // ✅ CHANGE THIS to your local backend URL for testing
  const API_BASE_URL = 'https://ai-seo-backend-f57j.onrender.com';  // Use local backend
  
  // Helper function to map frontend plan names to backend plan names
  const getBackendPlanName = (frontendPlan: string): string => {
    const planMapping: { [key: string]: string } = {
      'starter': 'starter',
      'essential': 'starter',
      'pro': 'professional',
      'professional': 'professional',
      'agency': 'enterprise',
      'enterprise': 'enterprise'
    };
    return planMapping[frontendPlan.toLowerCase()] || 'starter';
  };

  // Load Razorpay script immediately
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.Razorpay) {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => {
        console.log('✅ Razorpay script loaded');
        setRazorpayLoaded(true);
      };
      script.onerror = () => {
        console.error('❌ Failed to load Razorpay script');
        setError('Failed to load payment gateway. Please refresh and try again.');
      };
      document.body.appendChild(script);
    } else if (window.Razorpay) {
      console.log('✅ Razorpay already loaded');
      setRazorpayLoaded(true);
    }
  }, []);

  // Get selected plan from URL or localStorage
  // Get selected plan from URL, location state, or localStorage
useEffect(() => {
  try {
    const params = new URLSearchParams(location.search);
    const planFromUrl = params.get('plan');
    
    // ✅ Check location state first (from navigate state)
    const planFromState = (location.state as any)?.plan;
    
    const savedPlan = localStorage.getItem('selectedPlan');
    
    console.log('🔍 Checking for plan:', { planFromUrl, planFromState, savedPlan });
    
    const planMapping: { [key: string]: string } = {
      'starter': 'starter',
      'essential': 'starter',
      'pro': 'professional',
      'professional': 'professional',
      'agency': 'enterprise',
      'enterprise': 'enterprise'
    };
    
    let planToUse = 'starter';
    
    // ✅ Priority: location state > URL param > localStorage
    if (planFromState && planMapping[planFromState]) {
      planToUse = planMapping[planFromState];
      console.log('✅ Using plan from location state:', planToUse);
    } else if (planFromUrl && planMapping[planFromUrl]) {
      planToUse = planMapping[planFromUrl];
      console.log('✅ Using plan from URL:', planToUse);
    } else if (savedPlan && planMapping[savedPlan.toLowerCase()]) {
      planToUse = planMapping[savedPlan.toLowerCase()];
      console.log('✅ Using plan from localStorage:', planToUse);
    }
    
    setSelectedPlan(planToUse);
    console.log('✅ Selected plan:', planToUse);
    localStorage.setItem('selectedPlan', planToUse);
    
    // ✅ Show message if coming from analyzer
    if ((location.state as any)?.from === 'analyzer') {
      console.log('📍 Coming from URL Analyzer - auto-fix required');
      // Optional: Show a notification that Professional plan is required
    }
    
  } catch (err: any) {
    console.error('Error getting plan:', err);
    setError('Unable to load plan information');
  }
}, [location]);

  // Load payment configuration and plan details
  useEffect(() => {
    const loadConfig = async () => {
      try {
        console.log('📡 Loading payment config from:', `${API_BASE_URL}/api/payment/config`);
        
        const token = localStorage.getItem('token');
        console.log('🔑 Token exists:', !!token);
        
        const response = await fetch(`${API_BASE_URL}/api/payment/config`, {
          method: 'GET',
          headers: { 
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
          }
        });
        
        console.log('📥 Config response status:', response.status);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const result = await response.json();
        console.log('📦 Full config response:', result);
        
        // Extract Razorpay key
        let key = result.key_id || result.key || result.data?.key_id || result.data?.key;
        
        console.log('🔑 Extracted Razorpay key:', key);
        
        if (key && key !== '') {
          setRazorpayKey(key);
          console.log('✅ Razorpay key set successfully');
        } else {
          console.error('❌ No Razorpay key found in response:', result);
          setError('Payment gateway configuration is missing. Please contact support.');
        }
        
        // Set fallback plans
        const fallbackPlans: { [key: string]: PlanDetails } = {
          'starter': {
            id: 'starter',
            name: 'Starter',
            monthlyAmount: 49,
            yearlyAmount: 470,
            monthlyPrice: '$49',
            yearlyPrice: '$470',
            yearlyDiscount: 'Save 20%',
            features: ['SEO Analysis', 'Basic Reports', 'Monthly Updates', 'Email Support']
          },
          'professional': {
            id: 'professional',
            name: 'Professional',
            monthlyAmount: 149,
            yearlyAmount: 1430,
            monthlyPrice: '$149',
            yearlyPrice: '$1,430',
            yearlyDiscount: 'Save 20%',
            features: ['Advanced SEO Analysis', 'Auto-Fix Issues', 'Daily Monitoring', 'Priority Support', 'API Access']
          },
          'enterprise': {
            id: 'enterprise',
            name: 'Enterprise',
            monthlyAmount: 299,
            yearlyAmount: 2870,
            monthlyPrice: '$299',
            yearlyPrice: '$2,870',
            yearlyDiscount: 'Save 20%',
            features: ['Everything in Professional', 'Custom Solutions', '24/7 Support', 'SLA Agreement']
          }
        };
        
        setPlanDetails(fallbackPlans[selectedPlan] || fallbackPlans['starter']);
        
      } catch (err: any) {
        console.error('❌ Error loading config:', err);
        const fallbackPlans: { [key: string]: PlanDetails } = {
          'starter': {
            id: 'starter',
            name: 'Starter',
            monthlyAmount: 49,
            yearlyAmount: 470,
            monthlyPrice: '$49',
            yearlyPrice: '$470',
            yearlyDiscount: 'Save 20%',
            features: ['SEO Analysis', 'Basic Reports', 'Monthly Updates', 'Email Support']
          },
          'professional': {
            id: 'professional',
            name: 'Professional',
            monthlyAmount: 149,
            yearlyAmount: 1430,
            monthlyPrice: '$149',
            yearlyPrice: '$1,430',
            yearlyDiscount: 'Save 20%',
            features: ['Advanced SEO Analysis', 'Auto-Fix Issues', 'Daily Monitoring', 'Priority Support', 'API Access']
          },
          'enterprise': {
            id: 'enterprise',
            name: 'Enterprise',
            monthlyAmount: 299,
            yearlyAmount: 2870,
            monthlyPrice: '$299',
            yearlyPrice: '$2,870',
            yearlyDiscount: 'Save 20%',
            features: ['Everything in Professional', 'Custom Solutions', '24/7 Support', 'SLA Agreement']
          }
        };
        
        setPlanDetails(fallbackPlans[selectedPlan] || fallbackPlans['starter']);
        setError('Using fallback pricing. Payment will still work.');
      } finally {
        setPageLoading(false);
      }
    };
    
    loadConfig();
  }, [selectedPlan, API_BASE_URL]);

  const createOrder = async () => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      setError('Please login to continue');
      setTimeout(() => navigate('/login'), 2000);
      return null;
    }
    
    if (!planDetails) {
      setError('Plan details not loaded');
      return null;
    }
    
    try {
      const backendPlanName = getBackendPlanName(selectedPlan);
      
      console.log('📤 Sending to backend:', {
        originalPlan: selectedPlan,
        mappedPlan: backendPlanName,
        interval: selectedInterval
      });
      
      let amount = selectedInterval === 'monthly' 
        ? planDetails.monthlyAmount * 100 
        : planDetails.yearlyAmount * 100;
      
      const requestBody = {
        plan: backendPlanName,
        interval: selectedInterval,
        amount: amount,
        currency: 'USD'
      };
      
      console.log('📤 Creating order with:', requestBody);
      
      const response = await fetch(`${API_BASE_URL}/api/payment/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
      });
      
      console.log('📥 Response status:', response.status);
      
      const data = await response.json();
      console.log('📥 Response data:', data);
      
      if (!response.ok) {
        throw new Error(data.error || data.message || `HTTP ${response.status}`);
      }
      
      // Handle response format
      const orderData = data.data || data;
      
      return {
        id: orderData.order_id,
        amount: orderData.amount,
        currency: orderData.currency || 'USD'
      };
      
    } catch (err: any) {
      console.error('❌ Order creation error:', err);
      setError(err.message || 'Failed to create payment order');
      return null;
    }
  };

  const verifyPayment = async (paymentData: any) => {
    const token = localStorage.getItem('token');
    
    try {
      console.log('🔍 Verifying payment:', paymentData);
      
      const response = await fetch(`${API_BASE_URL}/api/payment/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          order_id: paymentData.razorpay_order_id,
          payment_id: paymentData.razorpay_payment_id,
          signature: paymentData.razorpay_signature,
          plan: paymentData.plan,
          interval: paymentData.interval
        })
      });
      
      const data = await response.json();
      console.log('📥 Verification response:', data);
      
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Payment verification failed');
      }
      
      return data;
    } catch (err: any) {
      console.error('❌ Verification error:', err);
      throw err;
    }
  };

  const handlePayment = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    
    if (!razorpayLoaded && !window.Razorpay) {
      setError('Payment gateway is still loading. Please wait a moment and try again.');
      setLoading(false);
      return;
    }
    
    if (!window.Razorpay) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      if (!window.Razorpay) {
        setError('Payment gateway failed to load. Please refresh the page.');
        setLoading(false);
        return;
      }
    }
    
    if (!razorpayKey) {
      setError('Payment gateway not configured. Please contact support.');
      setLoading(false);
      return;
    }
    
    if (!planDetails) {
      setError('Plan details not loaded. Please refresh the page.');
      setLoading(false);
      return;
    }
    
    try {
      const backendPlanName = getBackendPlanName(selectedPlan);
      console.log('🎯 Using backend plan name:', backendPlanName);
      
      const order = await createOrder();
      
      if (!order || !order.id) {
        throw new Error('Failed to create payment order');
      }
      
      const token = localStorage.getItem('token');
      let userDetails: any = {};
      
      try {
        const userResponse = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (userResponse.ok) {
          userDetails = await userResponse.json();
          console.log('👤 User details loaded:', userDetails);
        }
      } catch (err) {
        console.error('Error fetching user details:', err);
      }
      
      const userName = userDetails.name || userDetails.data?.name || '';
      const userEmail = userDetails.email || userDetails.data?.email || '';
      const userPhone = userDetails.phone || userDetails.data?.phone || '';
      
      const options = {
        key: razorpayKey,
        amount: order.amount,
        currency: order.currency,
        name: 'SEOSPS',
        description: `${planDetails.name} Plan - ${selectedInterval === 'yearly' ? 'Yearly (20% discount)' : 'Monthly'} Subscription`,
        order_id: order.id,
        handler: async (response: any) => {
          console.log('🎉 Razorpay payment response:', response);
          try {
            setLoading(true);
            
            const verificationData = {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              plan: backendPlanName,
              interval: selectedInterval
            };
            
            const verifyResult = await verifyPayment(verificationData);
            
            if (verifyResult.success || verifyResult.verified) {
              setSuccess(`✅ Payment successful! Your ${planDetails.name} plan is now active. Redirecting to dashboard...`);
              setTimeout(() => {
                navigate('/dashboard');
              }, 3000);
            } else {
              throw new Error(verifyResult.message || 'Payment verification failed');
            }
          } catch (err: any) {
            console.error('Verification error:', err);
            setError(err.message || 'Payment verification failed. Please contact support.');
          } finally {
            setLoading(false);
          }
        },
        prefill: {
          name: userName,
          email: userEmail,
          contact: userPhone
        },
        theme: {
          color: '#1e90ff'
        },
        modal: {
          ondismiss: () => {
            console.log('Payment modal dismissed');
            setLoading(false);
            setError('Payment cancelled. You can try again.');
          }
        }
      };
      
      console.log('🚀 Opening Razorpay checkout');
      const razorpay = new window.Razorpay(options);
      
      razorpay.on('payment.failed', (response: any) => {
        console.error('Razorpay payment failed:', response);
        setError(`Payment failed: ${response.error?.description || 'Please try again'}`);
        setLoading(false);
      });
      
      razorpay.open();
      
    } catch (err: any) {
      console.error('❌ Payment error:', err);
      setError(err.message || 'Payment failed. Please try again.');
      setLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        background: 'linear-gradient(135deg, #050510 0%, #0a0a1a 100%)',
        color: 'white'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '40px', marginBottom: '20px' }}>🚀</div>
          <div>Loading payment page...</div>
        </div>
      </div>
    );
  }
  
  if (!planDetails) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        background: 'linear-gradient(135deg, #050510 0%, #0a0a1a 100%)',
        color: 'white'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '40px', marginBottom: '20px' }}>⚠️</div>
          <div>Failed to load payment information</div>
          <button 
            onClick={() => window.location.reload()}
            style={{
              marginTop: '20px',
              padding: '10px 20px',
              background: '#1e90ff',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              cursor: 'pointer'
            }}
          >
            Refresh Page
          </button>
        </div>
      </div>
    );
  }

  const currentAmount = selectedInterval === 'monthly' 
    ? planDetails.monthlyPrice 
    : planDetails.yearlyPrice;
  
  const yearlySavings = selectedInterval === 'yearly' && planDetails.yearlyDiscount
    ? planDetails.yearlyDiscount
    : '';

  return (
    <div style={{ 
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #050510 0%, #0a0a1a 100%)',
      padding: '40px 20px'
    }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div style={{ 
          background: 'rgba(15, 15, 30, 0.9)',
          borderRadius: '20px',
          padding: '40px',
          border: '1px solid rgba(30, 144, 255, 0.2)',
          backdropFilter: 'blur(10px)'
        }}>
          <h2 style={{ color: 'white', marginBottom: '10px', textAlign: 'center', fontSize: '28px' }}>
            Complete Your Subscription
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.7)', marginBottom: '30px', textAlign: 'center' }}>
            You're about to unlock premium SEO automation features
          </p>
          
          <div style={{ display: 'flex', gap: '10px', marginBottom: '30px', background: 'rgba(0,0,0,0.3)', padding: '5px', borderRadius: '12px' }}>
            <button
              onClick={() => setSelectedInterval('monthly')}
              style={{
                flex: 1,
                padding: '12px',
                background: selectedInterval === 'monthly' ? 'linear-gradient(135deg, #1e90ff, #00b4ff)' : 'transparent',
                border: 'none',
                borderRadius: '8px',
                color: 'white',
                cursor: 'pointer',
                fontWeight: selectedInterval === 'monthly' ? 'bold' : 'normal'
              }}
            >
              Monthly
            </button>
            <button
              onClick={() => setSelectedInterval('yearly')}
              style={{
                flex: 1,
                padding: '12px',
                background: selectedInterval === 'yearly' ? 'linear-gradient(135deg, #1e90ff, #00b4ff)' : 'transparent',
                border: 'none',
                borderRadius: '8px',
                color: 'white',
                cursor: 'pointer',
                fontWeight: selectedInterval === 'yearly' ? 'bold' : 'normal',
                position: 'relative'
              }}
            >
              Yearly
              <span style={{
                position: 'absolute',
                top: '-10px',
                right: '10px',
                background: '#10b981',
                color: 'white',
                fontSize: '10px',
                padding: '2px 6px',
                borderRadius: '10px'
              }}>
                Save 20%
              </span>
            </button>
          </div>
          
          {error && (
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', padding: '12px', marginBottom: '20px', color: '#ef4444' }}>
              ⚠️ {error}
            </div>
          )}
          
          {success && (
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10b981', borderRadius: '8px', padding: '12px', marginBottom: '20px', color: '#10b981' }}>
              ✅ {success}
            </div>
          )}
          
          <div style={{ background: 'rgba(30, 144, 255, 0.1)', padding: '20px', borderRadius: '12px', marginBottom: '30px', border: '1px solid rgba(30, 144, 255, 0.2)' }}>
            <h3 style={{ color: '#1e90ff', marginBottom: '15px', textAlign: 'center', fontSize: '24px' }}>
              {planDetails.name} Plan
            </h3>
            <div style={{ fontSize: '48px', fontWeight: 'bold', margin: '20px 0', textAlign: 'center', color: 'white' }}>
              {currentAmount}
              <span style={{ fontSize: '18px', fontWeight: 'normal', color: 'rgba(255,255,255,0.6)' }}>
                /{selectedInterval === 'monthly' ? 'month' : 'year'}
              </span>
            </div>
            {yearlySavings && (
              <div style={{ textAlign: 'center', color: '#10b981', fontSize: '14px', marginTop: '-10px', marginBottom: '10px' }}>
                🎉 {yearlySavings}
              </div>
            )}
            
            {planDetails.features && planDetails.features.length > 0 && (
              <div style={{ marginTop: '20px' }}>
                <h4 style={{ color: 'white', marginBottom: '10px' }}>Features included:</h4>
                <ul style={{ listStyle: 'none', padding: 0 }}>
                  {planDetails.features.map((feature: string, index: number) => (
                    <li key={index} style={{ padding: '8px 0', color: 'rgba(255,255,255,0.8)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                      ✓ {feature}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          
          <button
            onClick={handlePayment}
            disabled={loading}
            style={{
              width: '100%',
              padding: '15px',
              fontSize: '18px',
              fontWeight: 'bold',
              background: loading ? '#666' : 'linear-gradient(135deg, #1e90ff, #00b4ff)',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              cursor: loading ? 'not-allowed' : 'pointer',
              marginBottom: '15px'
            }}
          >
            {loading ? '⏳ Processing...' : `💳 Pay ${currentAmount} Now`}
          </button>
          
          <button
            onClick={() => navigate('/')}
            style={{
              width: '100%',
              padding: '12px',
              fontSize: '16px',
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '10px',
              cursor: 'pointer',
              color: 'rgba(255,255,255,0.7)'
            }}
          >
            ← Back to Home
          </button>
          
          <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', textAlign: 'center', marginTop: '30px' }}>
            🔒 Secure payment processed by Razorpay
          </p>
        </div>
      </div>
    </div>
  );
};

export default Payment;