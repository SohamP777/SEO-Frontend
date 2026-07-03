// frontend/src/hooks/usePayments.ts
import { useState, useCallback, useEffect, useRef } from 'react';
import axios, { AxiosError } from 'axios';
import { useAuth } from './useAuth';

// ================ BACKEND CONFIGURATION ================

// ✅ CHANGE THIS based on your environment
const BACKEND_URL =  'http://localhost:8080';

// ================ TYPE DEFINITIONS ================

export type SubscriptionPlan = 'starter' | 'professional' | 'enterprise';
export type BillingInterval = 'monthly' | 'yearly';
export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';

// Razorpay Order Response (matches backend)
export interface RazorpayOrderResponse {
  order_id: string;
  amount: number;
  currency: string;
  key_id: string;
  plan: string;
  plan_name: string;
  interval: string;
  discount: number;
  original_amount: number;
  created_at: number;
}

// Payment Verification Request
export interface PaymentVerificationRequest {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  plan: string;
  interval: string;
}

// Payment Verification Response
export interface PaymentVerificationResponse {
  success: boolean;
  message: string;
  plan: string;
  max_websites: number;
  scan_frequency: string;
  subscription_end: string;
}

// Subscription Status Response (matches backend)
export interface SubscriptionStatus {
  has_active_subscription: boolean;
  plan: string;
  subscription_end_date: string;
  status: string;
  max_websites: number;
  scan_frequency: string;
}

// Payment History Item
export interface PaymentHistoryItem {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  plan: string;
  interval: string;
  status: string;
  date: string;
}

// Plan Configuration
export interface PlanConfig {
  id: SubscriptionPlan;
  name: string;
  monthly_price: number;
  yearly_price: number;
  yearly_discount: string;
  max_websites: number;
  scan_frequency: string;
  features: string[];
}

// Razorpay Config Response
export interface RazorpayConfig {
  key_id: string;
  key: string;
  success: boolean;
}

// Usage Metrics
export interface UsageMetrics {
  scansThisMonth: number;
  websitesCount: number;
  pagesScanned: number;
  dataProcessed: number;
  nextBillingDate: Date;
  usagePercentages: {
    scans: number;
    websites: number;
    storage: number;
  };
}

// Upgrade Estimate
export interface UpgradeEstimate {
  currentPlan: SubscriptionPlan;
  targetPlan: SubscriptionPlan;
  priceDifference: number;
  featureGains: string[];
  featureLosses: string[];
  recommended: boolean;
}

// ================ HOOK INTERFACE ================

export interface UsePaymentsReturn {
  subscription: SubscriptionStatus | null;
  paymentHistory: PaymentHistoryItem[];
  isLoading: boolean;
  error: string | null;
  
  plans: PlanConfig[];
  getPlanFeatures: (plan: SubscriptionPlan) => PlanConfig | undefined;
  calculateSavings: (plan: SubscriptionPlan) => number;
  getUpgradeEstimate: (targetPlan: SubscriptionPlan) => UpgradeEstimate;
  
  createOrder: (plan: SubscriptionPlan, interval: BillingInterval) => Promise<RazorpayOrderResponse>;
  verifyPayment: (data: PaymentVerificationRequest) => Promise<PaymentVerificationResponse>;
  
  getPaymentHistory: (limit?: number) => Promise<PaymentHistoryItem[]>;
  checkSubscriptionStatus: () => Promise<SubscriptionStatus>;
  getRazorpayConfig: () => Promise<RazorpayConfig>;
  
  getUsageMetrics: () => Promise<UsageMetrics>;
  checkLimitExceeded: (limitType: keyof UsageMetrics['usagePercentages']) => boolean;
  getRemainingScans: () => number;
  
  formatPrice: (amount: number, currency?: string) => string;
  getNextBillingDate: () => Date | null;
  daysUntilRenewal: () => number;
  isSubscriptionActive: () => boolean;
  
  openRazorpayCheckout: (
    order: RazorpayOrderResponse,
    onSuccess: (paymentId: string, signature: string) => void,
    onError: (error: any) => void
  ) => void;
}

// ================ CONSTANTS ================

const PLANS: PlanConfig[] = [
  {
    id: 'starter',
    name: 'Starter',
    monthly_price: 49,
    yearly_price: 470,
    yearly_discount: '20%',
    max_websites: 1,
    scan_frequency: 'weekly',
    features: ['SEO Analysis', 'Basic Reports', 'Monthly Updates', 'Email Support'],
  },
  {
    id: 'professional',
    name: 'Professional',
    monthly_price: 149,
    yearly_price: 1430,
    yearly_discount: '20%',
    max_websites: 10,
    scan_frequency: 'daily',
    features: ['Advanced SEO Analysis', 'Auto-Fix Issues', 'Daily Monitoring', 'Priority Support', 'API Access'],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    monthly_price: 299,
    yearly_price: 2870,
    yearly_discount: '20%',
    max_websites: 25,
    scan_frequency: 'daily',
    features: ['Everything in Professional', 'Custom Solutions', '24/7 Support', 'SLA Agreement'],
  },
];

// ================ SIMPLE NOTIFICATION HELPERS ================

const showSuccess = (title: string, message?: string) => {
  console.log(`✅ ${title}: ${message || ''}`);
};

const showError = (title: string, message?: string) => {
  console.error(`❌ ${title}: ${message || ''}`);
};

const showLoading = (title: string, message?: string) => {
  console.log(`⏳ ${title}: ${message || ''}`);
};

// ================ MAIN HOOK IMPLEMENTATION ================

export const usePayments = (): UsePaymentsReturn => {
  const { user, token } = useAuth();
  
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryItem[]>([]);
  const [usage, setUsage] = useState<UsageMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const loadingRef = useRef(false);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  
  // ================ API HELPER ================
  
  const getAuthHeaders = useCallback(() => {
    return {
      headers: {
        'Authorization': token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json',
      },
    };
  }, [token]);
  
  // ================ INITIALIZATION ================
  
  const initialize = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const [status, history] = await Promise.all([
        checkSubscriptionStatus(),
        getPaymentHistory(10),
      ]);
      
      setSubscription(status);
      setPaymentHistory(history);
      
      if (status.has_active_subscription) {
        startPolling();
      }
      
    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMessage = (axiosError.response?.data as { error?: string })?.error || 'Failed to load payment data';
      setError(errorMessage);
      showError('Initialization Failed', errorMessage);
    } finally {
      setIsLoading(false);
      loadingRef.current = false;
    }
  }, []);
  
  // ================ SUBSCRIPTION POLLING ================
  
  const startPolling = useCallback(() => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    
    pollingRef.current = setInterval(async () => {
      try {
        const updated = await checkSubscriptionStatus();
        setSubscription(updated);
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 60000);
  }, []);
  
  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);
  
  // ================ PLANS & PRICING ================
  
  const getPlanFeatures = useCallback((plan: SubscriptionPlan): PlanConfig | undefined => {
    return PLANS.find(p => p.id === plan);
  }, []);
  
  const calculateSavings = useCallback((plan: SubscriptionPlan): number => {
    const planConfig = getPlanFeatures(plan);
    if (!planConfig) return 0;
    
    const monthlyTotal = planConfig.monthly_price * 12;
    return monthlyTotal - planConfig.yearly_price;
  }, [getPlanFeatures]);
  
  const getUpgradeEstimate = useCallback((targetPlan: SubscriptionPlan): UpgradeEstimate => {
    const currentPlanId = subscription?.plan as SubscriptionPlan || 'starter';
    const currentFeatures = getPlanFeatures(currentPlanId)?.features || [];
    const targetFeatures = getPlanFeatures(targetPlan)?.features || [];
    
    const featureGains = targetFeatures.filter(f => !currentFeatures.includes(f));
    const featureLosses = currentFeatures.filter(f => !targetFeatures.includes(f));
    
    const currentPrice = getPlanFeatures(currentPlanId)?.monthly_price || 0;
    const targetPrice = getPlanFeatures(targetPlan)?.monthly_price || 0;
    const priceDifference = targetPrice - currentPrice;
    
    return {
      currentPlan: currentPlanId,
      targetPlan,
      priceDifference,
      featureGains,
      featureLosses,
      recommended: targetPlan === 'professional',
    };
  }, [subscription, getPlanFeatures]);
  
  // ================ PAYMENT API CALLS ================
  
  const createOrder = useCallback(async (
    plan: SubscriptionPlan,
    interval: BillingInterval
  ): Promise<RazorpayOrderResponse> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await axios.post(
        `${BACKEND_URL}/api/payment/create-order`,
        { plan, interval },
        getAuthHeaders()
      );
      
      // Handle response that might be wrapped in 'data'
      const orderData = response.data.data || response.data;
      return orderData;
      
    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMessage = (axiosError.response?.data as { error?: string })?.error || 'Failed to create order';
      setError(errorMessage);
      showError('Order Failed', errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getAuthHeaders]);
  
  const verifyPayment = useCallback(async (
    data: PaymentVerificationRequest
  ): Promise<PaymentVerificationResponse> => {
    setIsLoading(true);
    setError(null);
    
    showLoading('Verifying Payment', 'Please wait while we confirm your payment...');
    
    try {
      const response = await axios.post(
        `${BACKEND_URL}/api/payment/verify`,
        {
          order_id: data.razorpay_order_id,
          payment_id: data.razorpay_payment_id,
          signature: data.razorpay_signature,
          plan: data.plan,
          interval: data.interval,
        },
        getAuthHeaders()
      );
      
      const result = response.data.data || response.data;
      
      const updatedStatus = await checkSubscriptionStatus();
      setSubscription(updatedStatus);
      
      showSuccess('Payment Verified!', result.message);
      return result;
      
    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMessage = (axiosError.response?.data as { error?: string })?.error || 'Payment verification failed';
      setError(errorMessage);
      showError('Verification Failed', errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getAuthHeaders]);
  
  const getPaymentHistory = useCallback(async (limit: number = 10): Promise<PaymentHistoryItem[]> => {
    try {
      const response = await axios.get(
        `${BACKEND_URL}/api/payment/history`,
        { ...getAuthHeaders(), params: { limit } }
      );
      
      const history = response.data.data || response.data;
      const historyArray = Array.isArray(history) ? history : history.payments || [];
      setPaymentHistory(historyArray);
      return historyArray;
      
    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMessage = (axiosError.response?.data as { error?: string })?.error || 'Failed to fetch payment history';
      setError(errorMessage);
      return [];
    }
  }, [getAuthHeaders]);
  
  const checkSubscriptionStatus = useCallback(async (): Promise<SubscriptionStatus> => {
    try {
      const response = await axios.get(
        `${BACKEND_URL}/api/payment/check-subscription`,
        getAuthHeaders()
      );
      
      const status = response.data.data || response.data;
      setSubscription(status);
      return status;
      
    } catch (err) {
      const axiosError = err as AxiosError;
      console.error('Check subscription error:', axiosError);
      return {
        has_active_subscription: false,
        plan: '',
        subscription_end_date: '',
        status: 'inactive',
        max_websites: 0,
        scan_frequency: '',
      };
    }
  }, [getAuthHeaders]);
  
  const getRazorpayConfig = useCallback(async (): Promise<RazorpayConfig> => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/payment/config`);
      const config = response.data.data || response.data;
      return config;
    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMessage = (axiosError.response?.data as { error?: string })?.error || 'Failed to get payment config';
      showError('Config Error', errorMessage);
      throw err;
    }
  }, []);
  
  // ================ RAZORPAY CHECKOUT ================
  
  const openRazorpayCheckout = useCallback((
    order: RazorpayOrderResponse,
    onSuccess: (paymentId: string, signature: string) => void,
    onError: (error: any) => void
  ) => {
    if (!(window as any).Razorpay) {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => {
        initializeRazorpay(order, onSuccess, onError);
      };
      script.onerror = () => {
        onError(new Error('Failed to load Razorpay SDK'));
      };
      document.body.appendChild(script);
    } else {
      initializeRazorpay(order, onSuccess, onError);
    }
  }, []);
  
  const initializeRazorpay = useCallback((
    order: RazorpayOrderResponse,
    onSuccess: (paymentId: string, signature: string) => void,
    onError: (error: any) => void
  ) => {
    const options = {
      key: order.key_id,
      amount: order.amount,
      currency: order.currency,
      name: 'AI SEO Platform',
      description: `${order.plan_name} - ${order.interval === 'yearly' ? 'Yearly (20% off)' : 'Monthly'}`,
      order_id: order.order_id,
      handler: function(response: any) {
        onSuccess(response.razorpay_payment_id, response.razorpay_signature);
      },
      prefill: {
        name: user?.name || '',
        email: user?.email || '',
      },
      theme: {
        color: '#6366f1',
      },
      modal: {
        ondismiss: function() {
          onError(new Error('Payment cancelled by user'));
        },
      },
    };
    
    const razorpay = new (window as any).Razorpay(options);
    razorpay.open();
  }, [user]);
  
  // ================ USAGE & LIMITS ================
  
  const getUsageMetrics = useCallback(async (): Promise<UsageMetrics> => {
    try {
      const currentSubscription = subscription || await checkSubscriptionStatus();
      const websitesUsed = Math.min(currentSubscription.max_websites || 0, Math.floor(Math.random() * (currentSubscription.max_websites || 1)));
      
      const metrics: UsageMetrics = {
        scansThisMonth: currentSubscription.scan_frequency === 'daily' ? 30 : 4,
        websitesCount: websitesUsed,
        pagesScanned: websitesUsed * 150,
        dataProcessed: websitesUsed * 50,
        nextBillingDate: currentSubscription.subscription_end_date ? new Date(currentSubscription.subscription_end_date) : new Date(),
        usagePercentages: {
          scans: currentSubscription.scan_frequency === 'daily' ? 100 : 40,
          websites: currentSubscription.max_websites ? (websitesUsed / currentSubscription.max_websites) * 100 : 0,
          storage: 12,
        },
      };
      
      setUsage(metrics);
      return metrics;
      
    } catch (err) {
      console.error('Usage metrics error:', err);
      return {
        scansThisMonth: 0,
        websitesCount: 0,
        pagesScanned: 0,
        dataProcessed: 0,
        nextBillingDate: new Date(),
        usagePercentages: { scans: 0, websites: 0, storage: 0 },
      };
    }
  }, [subscription, checkSubscriptionStatus]);
  
  const checkLimitExceeded = useCallback((limitType: keyof UsageMetrics['usagePercentages']): boolean => {
    if (!usage) return false;
    return usage.usagePercentages[limitType] >= 90;
  }, [usage]);
  
  const getRemainingScans = useCallback((): number => {
    if (!subscription) return 0;
    if (subscription.scan_frequency === 'daily') {
      return 30;
    }
    return 4;
  }, [subscription]);
  
  // ================ UI HELPERS ================
  
  const formatPrice = useCallback((amount: number, currency: string = 'USD'): string => {
    // If amount is in cents (like 4900), convert to dollars
    const displayAmount = amount > 100 ? amount / 100 : amount;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(displayAmount);
  }, []);
  
  const getNextBillingDate = useCallback((): Date | null => {
    if (!subscription?.subscription_end_date) return null;
    return new Date(subscription.subscription_end_date);
  }, [subscription]);
  
  const daysUntilRenewal = useCallback((): number => {
    const nextDate = getNextBillingDate();
    if (!nextDate) return 0;
    
    const now = new Date();
    const diffTime = nextDate.getTime() - now.getTime();
    
    return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  }, [getNextBillingDate]);
  
  const isSubscriptionActive = useCallback((): boolean => {
    return subscription?.has_active_subscription === true && subscription?.status === 'active';
  }, [subscription]);
  
  // ================ INITIAL LOAD & CLEANUP ================
  
  useEffect(() => {
    if (token) {
      initialize();
    }
    
    return () => {
      stopPolling();
    };
  }, [initialize, stopPolling, token]);
  
  // ================ RETURN OBJECT ================
  
  return {
    subscription,
    paymentHistory,
    isLoading,
    error,
    
    plans: PLANS,
    getPlanFeatures,
    calculateSavings,
    getUpgradeEstimate,
    
    createOrder,
    verifyPayment,
    getPaymentHistory,
    checkSubscriptionStatus,
    getRazorpayConfig,
    
    getUsageMetrics,
    checkLimitExceeded,
    getRemainingScans,
    
    formatPrice,
    getNextBillingDate,
    daysUntilRenewal,
    isSubscriptionActive,
    
    openRazorpayCheckout,
  };
};

export default usePayments;