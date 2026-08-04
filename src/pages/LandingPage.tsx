// src/pages/LandingPage.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import UrlAnalyzer from '../components/Landing/UrlAnalyzer';
import Features from '../components/Landing/Features';
import HowItWorks from '../components/Landing/HowItWorks';
import Testimonials from '../components/Landing/Testimonials';
import WhyChoose from '../components/Landing/WhyChoose';
import Footer from '../components/Landing/Footer';

import './LandingPage.css';
// Import Font Awesome CSS
import '@fortawesome/fontawesome-free/css/all.min.css';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showWhyChoose, setShowWhyChoose] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // State for platform detection and credential form
  const [platform, setPlatform] = useState<'wordpress' | 'shopify' | null>(null);
  const [showCredForm, setShowCredForm] = useState(false);
  const [credentials, setCredentials] = useState({
    storeURL: '',
    accessToken: '',
    siteURL: '',
    username: '',
    password: ''
  });

  // ✅ SCROLL TO PRICING SECTION - ONLY ONCE, NOT ON REFRESH
  useEffect(() => {
    // Check if we need to scroll to pricing section
    if (location.state?.scrollToPricing === true) {
      // Clear the state immediately so it doesn't trigger on refresh
      window.history.replaceState({}, document.title);
      
      setTimeout(() => {
        const pricingSection = document.getElementById('pricing');
        if (pricingSection) {
          pricingSection.scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
          });
          console.log('✅ Scrolled to pricing section');
        } else {
          console.warn('⚠️ Pricing section with id="pricing" not found');
        }
      }, 500);
    }
  }, [location]);
  
  // Check if user is logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    setIsLoggedIn(!!token && !!user);
    
    // Check for saved URL
    const savedUrl = localStorage.getItem('seoUrlToAutomate');
    if (savedUrl) {
      // URL will be handled by UrlAnalyzer component
    }
  }, []);

  // Listen for platform detection events from UrlAnalyzer
  useEffect(() => {
    const handlePlatformDetected = (event: CustomEvent) => {
      const detectedPlatform = event.detail.platform;
      setPlatform(detectedPlatform);
      setShowCredForm(true);
      // Scroll to credentials form
      setTimeout(() => {
        const formElement = document.querySelector('.credentials-form');
        if (formElement) {
          formElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    };

    window.addEventListener('platformDetected', handlePlatformDetected as EventListener);
    return () => {
      window.removeEventListener('platformDetected', handlePlatformDetected as EventListener);
    };
  }, []);

  const handleGetStarted = () => {
    navigate('/signup');
  };

  const handleLogin = () => {
    navigate('/login');
  };
  
  // Handle credentials submission for AI automation
  const handleCredentialsSubmit = async () => {
    if (platform === 'shopify') {
      if (!credentials.storeURL || !credentials.accessToken) {
        alert('Please enter both Store URL and Access Token');
        return;
      }
      
      // Here you would call your backend API to start Shopify AI automation
      console.log('Shopify credentials submitted:', {
        storeURL: credentials.storeURL,
        accessToken: credentials.accessToken
      });
      
      // Show loading state and then redirect or show success
      alert('Shopify credentials received! Starting AI automation...');
      
    } else if (platform === 'wordpress') {
      if (!credentials.siteURL || !credentials.username || !credentials.password) {
        alert('Please enter Site URL, Username, and Application Password');
        return;
      }
      
      // Here you would call your backend API to start WordPress AI automation
      console.log('WordPress credentials submitted:', {
        siteURL: credentials.siteURL,
        username: credentials.username,
        password: credentials.password
      });
      
      alert('WordPress credentials received! Starting AI automation...');
    }
    
    // Reset form after submission
    setShowCredForm(false);
    setPlatform(null);
    setCredentials({
      storeURL: '',
      accessToken: '',
      siteURL: '',
      username: '',
      password: ''
    });
  };

  // Fixed payment navigation - checks if payment route exists
  const goToPayment = (plan: string) => {
    localStorage.setItem('selectedPlan', plan);
    // Check if user is logged in, if not redirect to signup
    if (!isLoggedIn) {
      navigate('/signup');
    } else {
      // Navigate to payment page - with proper route
      navigate('/payment');
    }
  };

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  };

  const toggleWhyChoose = () => {
    setShowWhyChoose(!showWhyChoose);
    if (!showWhyChoose) {
      setTimeout(() => {
        const element = document.getElementById('why-choose');
        if (element) {
          element.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        }
      }, 100);
    }
  };

  // Navigation handler for nav links
  const handleNavLinkClick = (sectionId: string) => {
    // If we're not on the landing page, navigate to it first
    if (window.location.pathname !== '/') {
      navigate('/', { state: { scrollTo: sectionId } });
      return;
    }
    // Otherwise scroll to the section
    scrollToSection(sectionId);
  };

  // Pricing plans data
  const pricingPlans = [
    {
      name: 'Starter',
      price: '$19',
      period: '/month',
      description: 'Perfect for small websites',
      features: [
        { text: '1 Website', included: true },
        { text: 'AI automation', included: true },
        { text: 'Unlimited SEO Scans', included: true },
        { text: '24/7 Real-time monitoring', included: true },
        { text: 'AI Search Optimization', included: true },
        { text: 'Schema Generation,AI Visibility Score', included: true },
        { text: 'Include All AI features with SEO,AIO,AEO,GEO', included: true }
      ],
      featured: false
    },
    {
      name: 'Professional',
      price: '$99',
      period: '/month',
      description: 'Perfect for growing businesses',
      features: [
        { text: '10 Websites', included: true },
        { text: 'Advanced automation', included: true },
        { text: 'optimization issues fixes by AI ', included: true },
        { text: '24/7 Real-time monitoring', included: true },
        { text: 'Traffic Increases by 50%', included: true },
        { text: 'Team collaboration (5 users)', included: true },
        { text: 'Include All AI features with SEO,AIO,AEO,GEO', included: true }
      ],
      featured: true
    },
    {
      name: 'Enterprise',
      price: '$199',
      period: '/month',
      description: 'Perfect for agencies & large teams',
      features: [
        { text: '25 Websites', included: true },
        { text: 'Premium AI automation', included: true },
        { text: 'optimization issues fixes By AI', included: true },
        { text: '24/7 Real-time monitoring', included: true },
        { text: 'Traffic Increases by 75%', included: true },
        { text: 'Team collaboration (10+ users)', included: true },
        { text: 'Include All AI features with SEO,AIO,AEO,GEO', included: true }
      ],
      featured: false
    }
  ];

  return (
    <div className="landing-page">
      {/* Space Background */}
      <div className="space-background">
        <div className="star star-1"></div>
        <div className="star star-2"></div>
        <div className="star star-3"></div>
        <div className="star star-4"></div>
        <div className="star star-5"></div>
        <div className="nebula nebula-1"></div>
        <div className="nebula nebula-2"></div>
      </div>
{/* Header */}
<header className="header">
  <div className="container">
    <nav className="navbar">
      <div 
        className="logo" 
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '10px',
          cursor: 'pointer'
        }}
      >
        <img 
          src="/favicon.svg" 
          alt="SEOSPS Logo" 
          className="logo-icon"
          width="40" 
          height="40"
        />
        <span style={{ fontWeight: 'bold', fontSize: '24px' }}>SEOSPS</span>
      </div>
            
            <div className="nav-links">
              <a href="#features" onClick={(e) => { e.preventDefault(); handleNavLinkClick('features'); }}>Features</a>
              <a href="#how-it-works" onClick={(e) => { e.preventDefault(); handleNavLinkClick('how-it-works'); }}>How It Works</a>
              <a href="#testimonials" onClick={(e) => { e.preventDefault(); handleNavLinkClick('testimonials'); }}>Testimonials</a>
              <a href="#pricing" onClick={(e) => { e.preventDefault(); handleNavLinkClick('pricing'); }}>Pricing</a>
              <a href="#why-choose" onClick={(e) => { e.preventDefault(); toggleWhyChoose(); }}>Why Choose</a>
            </div>
            
            <div className="nav-buttons">
              {isLoggedIn ? (
                <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
                  <i className="fas fa-tachometer-alt"></i> Dashboard
                </button>
              ) : (
                <>
                  <button className="btn btn-outline" onClick={handleLogin}>
                    <i className="fas fa-sign-in-alt"></i> Log In
                  </button>
                  <button className="btn btn-primary" onClick={handleGetStarted}>
                    <i className="fas fa-rocket"></i> Get Started
                  </button>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero" id="hero">
        <div className="container">
          <div className="hero-content">
            <div className="ai-badge">
              <i className="fas fa-rocket"></i>
              <span>Rank Higher on Google and Get Your Website Ready for AI Search</span>
            </div>
            
            <h1>
              <span className="gradient-text">Automatically Optimize Your Website for Google, ChatGPT, Gemini, Claude, and Other AI Search Platforms</span><br />
              "SEOSPS is One Platform to Automate SEO and Improve AI Search Visibility"
            </h1>
            
            <p className="hero-subtitle">
              SEOSPS continuously scans your website, detects SEO issues, applies automated fixes, generates structured data, optimizes content for search engines and AI platforms, and monitors your site's performance 24/7.
            </p>
            
            <div className="ai-tagline">
              <i className="fas fa-bolt"></i>
              <span>Automate SEO • Improve AI Readability • Monitor Performance 24/7</span>
            </div>
            
            <div className="landing-page">
              <UrlAnalyzer />
            </div>

            {/* Shopify Credentials Form */}
            {showCredForm && platform === 'shopify' && (
              <div className="credentials-form">
                <h3>🛍️ Shopify Detected!</h3>
                <p>Enter credentials to auto-fix SEO:</p>
                
                <input 
                  type="text"
                  placeholder="Store URL (yourstore.myshopify.com)"
                  value={credentials.storeURL || ''}
                  onChange={(e) => setCredentials({...credentials, storeURL: e.target.value})}  
                />
                <input 
                  type="password"
                  placeholder="Access Token (starts with shpat_)"
                  value={credentials.accessToken || ''}
                  onChange={(e) => setCredentials({...credentials, accessToken: e.target.value})}
                />
                
                <button onClick={handleCredentialsSubmit}>Fix My SEO Now</button>
                
                <details>
                  <summary>How to get Shopify Access Token?</summary>
                  <p>1. Go to Shopify Admin → Settings → Apps</p>
                  <p>2. Click "Develop apps" → "Create an app"</p>
                  <p>3. Select "Custom app" and configure API scopes</p>
                  <p>4. Install app and copy access token</p>
                </details>
              </div>
            )}

            {/* WordPress Credentials Form */}
            {showCredForm && platform === 'wordpress' && (
              <div className="credentials-form">
                <h3>🔐 WordPress Detected!</h3>
                <p>Enter credentials to auto-fix SEO:</p>
                
                <input 
                  type="text"
                  placeholder="WordPress Site URL"
                  value={credentials.siteURL || ''}
                  onChange={(e) => setCredentials({...credentials, siteURL: e.target.value})}
                />
                <input 
                  type="text"
                  placeholder="Username"
                  value={credentials.username || ''}
                  onChange={(e) => setCredentials({...credentials, username: e.target.value})}
                />
                <input 
                  type="password"
                  placeholder="Application Password"
                  value={credentials.password || ''}
                  onChange={(e) => setCredentials({...credentials, password: e.target.value})}
                />
                
                <button onClick={handleCredentialsSubmit}>Fix My SEO Now</button>
                
                <details>
                  <summary>How to get WordPress App Password?</summary>
                  <p>1. Go to WordPress Admin → Users → Profile</p>
                  <p>2. Scroll to "Application Passwords"</p>
                  <p>3. Add "SEO Tool" and copy the password</p>
                </details>
              </div>
            )}
            
            {/* Trust Badges */}
            <div className="trust-badges">
              <div className="trust-badge">
                <i className="fas fa-shield-check"></i>
                <span>100% Secure & Encrypted</span>
              </div>
              <div className="trust-badge">
                <i className="fas fa-check-circle"></i>
                <span>Guaranteed Results</span>
              </div>
              <div className="trust-badge">
                <i className="fas fa-user-shield"></i>
                <span>GDPR Compliant</span>
              </div>
            </div>
            
            {/* Hero Stats */}
            <div className="hero-stats">
              <div className="hero-stat">
                <div className="hero-stat-number">50+</div>
                <div className="hero-stat-text">Detects SEO issues automatically</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-number">75%</div>
                <div className="hero-stat-text">Traffic Increases</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-number">24/7</div>
                <div className="hero-stat-text">Continuously monitors your website</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-number">100%</div>
                <div className="hero-stat-text">Improves AI readability</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-number">10,000+</div>
              <div className="stat-text">SEO Automated</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">98%</div>
              <div className="stat-text">Client Satisfaction</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">100%</div>
              <div className="stat-text">AI Search Visiblity Increases</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">45s</div>
              <div className="stat-text">Average Setup Time</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section - Using Features Component */}
      <section id="features">
        <Features />
      </section>

      {/* How It Works Section - Using HowItWorks Component */}
      <section id="how-it-works">
        <HowItWorks onGetStarted={handleGetStarted} />
      </section>

      {/* Testimonials Section - Using Testimonials Component */}
      <section id="testimonials">
        <Testimonials />
      </section>

      {/* Pricing Section */}
      <section className="pricing" id="pricing">
        <div className="container">
          <div className="section-header">
            <h2>Simple, <span>Transparent Pricing</span></h2>
            <p>Choose the perfect plan for your business needs</p>
          </div>
          
          <div className="pricing-grid">
            {pricingPlans.map((plan, index) => (
              <div className={`pricing-card ${plan.featured ? 'featured' : ''}`} key={index}>
                {plan.featured && <div className="plan-badge">Most Popular</div>}
                
                <div className="plan-name">{plan.name}</div>
                <div className="plan-price">
                  {plan.price}<span style={{ fontSize: '1.5rem', color: 'rgba(255, 255, 255, 0.6)' }}>{plan.period}</span>
                </div>
                <div className="plan-period">{plan.description}</div>
                
                <ul className="plan-features">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className={feature.included ? '' : 'disabled'}>
                      {feature.included ? (
                        <i className="fas fa-check-circle"></i>
                      ) : (
                        <i className="fas fa-times-circle"></i>
                      )}
                      {feature.text}
                    </li>
                  ))}
                </ul>
                
                <button 
                  className={`btn ${plan.featured ? 'btn-primary' : 'btn-outline'}`}
                  style={{ width: '100%', marginTop: '20px' }}
                  onClick={() => goToPayment(plan.name.toLowerCase())}
                >
                  <i className={`fas ${plan.name === 'Professional' ? 'fa-crown' : plan.name === 'Enterprise' ? 'fa-rocket' : 'fa-credit-card'}`}></i>
                  {plan.name === 'Starter' ? 'GET STARTED' : plan.name === 'Professional' ? 'GET PROFESSIONAL' : 'GO ENTERPRISE'}
                </button>
                
                <p style={{ fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.5)', marginTop: '10px', textAlign: 'center' }}>
                  <i className="fas fa-shield-alt"></i>
                  {plan.name === 'Starter' && ' Start seeing SEO improvements within 24 hours'}
                  {plan.name === 'Professional' && ' Best value for money'}
                  {plan.name === 'Enterprise' && ' Enterprise-grade security'}
                </p>
              </div>
            ))}
          </div>
          
          <div className="pricing-note">
            <i className="fas fa-shield-alt"></i>
            Trusted by marketing agencies worldwide. No credit card required for trial.
          </div>
        </div>
      </section>

      {/* Why Choose Section - Using WhyChoose Component */}
      <section id="why-choose" style={{ display: showWhyChoose ? 'block' : 'none' }}>
        <WhyChoose onSignup={handleGetStarted} />
      </section>

      {/* Footer - Using Footer Component */}
      <Footer onScrollToSection={scrollToSection} />
    </div>
  );
};

export default LandingPage;