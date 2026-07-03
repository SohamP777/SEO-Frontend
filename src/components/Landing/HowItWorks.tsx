import React from 'react';

interface HowItWorksProps {
  onGetStarted?: () => void;
}

const HowItWorks: React.FC<HowItWorksProps> = ({ onGetStarted }) => {
  const steps = [
    {
      number: 1,
      title: 'Add Your Website',
      description: 'Enter your website URL. Our AI crawls and analyzes your site structure for SEO, AEO, GEO, and AIO issues.',
      icon: '🔗'
    },
    {
      number: 2,
      title: 'AI Multi-Dimensional Analysis',
      description: 'Our AI identifies 50+ issues across SEO (meta tags, headings), AEO (FAQ schema, Q&A), GEO (semantic markup, entities), and AIO (readability, structure).',
      icon: '🤖'
    },
    {
      number: 3,
      title: '1-Click Auto-Fix',
      description: 'Apply all optimizations with a single click. Fix SEO, add FAQ schema for AEO, implement semantic markup for GEO, and restructure content for AIO.',
      icon: '⚡'
    },
    {
      number: 4,
      title: 'Monitor & Rank Higher',
      description: 'Track your rankings across Google, ChatGPT, Perplexity, and all search platforms. Real-time dashboards show your SEO, AEO, GEO, and AIO scores.',
      icon: '📈'
    }
  ];

  return (
    <section className="how-it-works-section" style={styles.section}>
      <header style={styles.header}>
        <h2 style={styles.title}>
          How <span style={styles.highlight}>SEOSPS Works</span>
        </h2>
        <p style={styles.subtitle}>
          Simple 4-step process to automate your SEO, AEO, GEO & AIO optimization
        </p>
      </header>

      <div className="steps-grid" style={styles.stepsGrid}>
        {steps.map((step) => (
          <article className="step-card" key={step.number} style={styles.stepCard}>
            <div style={styles.stepNumber}>{step.number}</div>
            <h3 style={styles.stepTitle}>
              <span style={styles.stepIcon}>{step.icon}</span>
              {step.title}
            </h3>
            <p style={styles.stepDescription}>{step.description}</p>
          </article>
        ))}
      </div>

      {onGetStarted && (
        <footer style={styles.ctaContainer}>
          <button 
            onClick={onGetStarted} 
            style={styles.ctaButton}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 30px rgba(30, 144, 255, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            🚀 Start Your Free Analysis
          </button>
          <p style={styles.ctaSubtext}>
            increase your Traffic  • No credit card required • Full SEO, AEO, GEO & AIO optimization
          </p>
        </footer>
      )}
    </section>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  section: {
    padding: '80px 20px',
    maxWidth: '1200px',
    margin: '0 auto',
    color: '#e2e8f0'
  },
  header: {
    textAlign: 'center' as const,
    marginBottom: '50px'
  },
  title: {
    fontSize: '36px',
    fontWeight: 'bold',
    color: '#1e90ff',
    marginBottom: '10px'
  },
  highlight: {
    color: '#10b981'
  },
  subtitle: {
    fontSize: '18px',
    color: '#94a3b8'
  },
  stepsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
    gap: '24px',
    marginBottom: '50px'
  },
  stepCard: {
    background: 'rgba(15, 15, 30, 0.8)',
    padding: '30px 24px',
    borderRadius: '16px',
    border: '1px solid rgba(255,255,255,0.08)',
    textAlign: 'center' as const,
    position: 'relative' as const,
    transition: 'all 0.3s ease'
  },
  stepNumber: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #1e90ff, #3b82f6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontWeight: 'bold',
    fontSize: '18px',
    margin: '0 auto 16px'
  },
  stepTitle: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: 'white',
    marginBottom: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px'
  },
  stepIcon: {
    fontSize: '20px'
  },
  stepDescription: {
    fontSize: '14px',
    color: '#94a3b8',
    lineHeight: '1.6',
    margin: 0
  },
  ctaContainer: {
    textAlign: 'center' as const,
    paddingTop: '20px'
  },
  ctaButton: {
    padding: '16px 40px',
    fontSize: '18px',
    fontWeight: 'bold',
    background: 'linear-gradient(135deg, #1e90ff, #3b82f6)',
    border: 'none',
    borderRadius: '50px',
    color: 'white',
    cursor: 'pointer',
    transition: 'all 0.3s ease'
  },
  ctaSubtext: {
    fontSize: '14px',
    color: '#64748b',
    marginTop: '16px'
  }
};

export default HowItWorks;