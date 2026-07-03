export interface PricingPlan {
  id: string;
  name: string;
  description: string;
  monthlyPrice: number;
  annualPrice: number;
  websites: number;
  features: string[];
  popular: boolean;
  annualDiscount: number;
  currency: string;
}

export interface BillingCycle {
  id: 'monthly' | 'annual';
  label: string;
  discountText?: string;
}