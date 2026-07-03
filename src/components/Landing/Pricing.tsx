// landing/Pricing.tsx
import React from 'react';

interface PricingProps {
  onSelectPlan: (plan: 'starter' | 'professional' | 'enterprise') => void;
}

const Pricing: React.FC<PricingProps> = ({ onSelectPlan }) => {
  const plans = [
    {
      name: 'Starter',
      price: '$49',
      period: '/month',
      description: 'Perfect for small websites',
      features: [
        { text: '1 Websites', disabled: false },
        { text: 'Basic SEO audit', disabled: false },
        { text: '15+ automated fixes', disabled: false },
        { text: 'Weekly monitoring', disabled: false },
        { text: 'White-label reports', disabled: true },
        { text: 'Team collaboration', disabled: true },
        { text: 'API access', disabled: true }
      ],
      buttonText: 'GET STARTED',
      buttonIcon: 'fas fa-credit-card',
      note: 'Start seeing SEO improvements within 24 hours',
      noteIcon: 'fas fa-shield-alt',
      featured: false
    },
    {
      name: 'Professional',
      price: '$149',
      period: '/month',
      description: 'Perfect for growing businesses',
      features: [
        { text: '10 Websites', disabled: false },
        { text: 'Advanced SEO audit', disabled: false },
        { text: '45+ automated fixes', disabled: false },
        { text: 'Daily monitoring', disabled: false },
        { text: 'White-label reports', disabled: false },
        { text: 'Team collaboration (3 users)', disabled: false },
        { text: 'API access', disabled: true }
      ],
      buttonText: 'GET PROFESSIONAL',
      buttonIcon: 'fas fa-crown',
      note: 'Best value for money',
      noteIcon: 'fas fa-bolt',
      featured: true,
      badge: 'Most Popular'
    },
    {
      name: 'Enterprise',
      price: '$299',
      period: '/month',
      description: 'Perfect for agencies & large teams',
      features: [
        { text: '25 Websites', disabled: false },
        { text: 'Premium SEO audit', disabled: false },
        { text: '60+ automated fixes', disabled: false },
        { text: 'Real-time monitoring', disabled: false },
        { text: 'White-label reports', disabled: false },
        { text: 'Team collaboration (10+ users)', disabled: false },
        { text: 'API access', disabled: false }
      ],
      buttonText: 'GO ENTERPRISE',
      buttonIcon: 'fas fa-rocket',
      note: 'Enterprise-grade security',
      noteIcon: 'fas fa-headset',
      featured: false
    }
  ];

  return (
    <section className="pricing" id="pricing">
      <div className="container">
        <div className="section-header">
          <h2>Simple, <span>Transparent Pricing</span></h2>
          <p>Choose the perfect plan for your business needs</p>
        </div>
        
        <div className="pricing-grid">
          {plans.map((plan, index) => (
            <div 
              className={`pricing-card ${plan.featured ? 'featured' : ''}`} 
              key={index}
            >
              {plan.badge && <div className="plan-badge">{plan.badge}</div>}
              
              <div className="plan-name">{plan.name}</div>
              <div className="plan-price">
                {plan.price}<span style={{ fontSize: '1.5rem', color: 'rgba(255, 255, 255, 0.6)' }}>{plan.period}</span>
              </div>
              <div className="plan-period">{plan.description}</div>
              
              <ul className="plan-features">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className={feature.disabled ? 'disabled' : ''}>
                    {feature.text}
                  </li>
                ))}
              </ul>
              
              <button 
                className={`btn ${plan.featured ? 'btn-primary' : 'btn-outline'}`}
                style={{ width: '100%' }}
                onClick={() => onSelectPlan(plan.name.toLowerCase() as any)}
              >
                <i className={plan.buttonIcon}></i> {plan.buttonText}
              </button>
              
              <p style={{ fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.5)', marginTop: '10px', textAlign: 'center' }}>
                <i className={plan.noteIcon}></i> {plan.note}
              </p>
            </div>
          ))}
        </div>
        
        <div className="pricing-note">
          <i className="fas fa-shield-alt"></i>  
          Trusted by marketing agencies worldwide. No credit card required. Just start Automation 
        </div>
      </div>
    </section>
  );
};

export default Pricing;