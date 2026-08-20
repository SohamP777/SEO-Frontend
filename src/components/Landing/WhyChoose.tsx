import React from 'react';

interface WhyChooseProps {
  onSignup: () => void;
}

const WhyChoose: React.FC<WhyChooseProps> = ({ onSignup }) => {
  const results = [
    {
      icon: '💰',
      title: 'E-commerce Store',
      description: '$99 → $25,000/month revenue increase. Automated fixes solved 45+ SEO, AEO, GEO & AIO issues in 48 hours.',
      highlight: 'SEO, AEO, GEO & AIO'
    },
    {
      icon: '🏢',
      title: 'Marketing Agency',
      description: '$199 → 10x more clients served. White-label automation for SEO, AEO, GEO & AIO lets them scale without hiring.',
      highlight: 'All-in-One Automation'
    },
    {
      icon: '🚀',
      title: 'SaaS Startup',
      description: '$19 → 15,000 organic visitors/month. AI fixed technical SEO, added FAQ schema, implemented semantic markup, and optimized content for AI.',
      highlight: 'Complete Optimization'
    }
  ];

  const comparisons = [
    {
      feature: 'SEO Auto-Fix',
      seosps: '✅ Yes',
      others: '❌ Reports Only'
    },
    {
      feature: 'AEO Optimization',
      seosps: '✅ FAQ Schema & Q&A',
      others: '❌ No'
    },
    {
      feature: 'GEO Optimization',
      seosps: '✅ Semantic Markup',
      others: '❌ No'
    },
    {
      feature: 'AIO Optimization',
      seosps: '✅ Content Structure',
      others: '❌ No'
    },
    {
      feature: 'AI-Powered Automation',
      seosps: '✅ Complete',
      others: '❌ Manual Work'
    },
    {
      feature: 'Time to Results',
      seosps: '⚡ Minutes',
      others: '📊 Weeks'
    }
  ];

  return (
    <section className="why-choose-section" style={styles.section}>
      <header style={styles.header}>
        <h2 style={styles.title}>
          Why <span style={styles.highlight}>SEOSPS</span>
        </h2>
        <p style={styles.subtitle}>
          Stop paying for reports. Invest in actual SEO, AEO, GEO & AIO results.
        </p>
      </header>

      {/* Value Headlines */}
      <section style={styles.valueHeadlines}>
        <h3 style={styles.valueHeadline}>Stop Paying $99 for Reports, Invest $19 in Results</h3>
        <h4 style={styles.valueHeadlineLarge}>
          SEO • AEO • GEO • AIO Automation That Pays for Itself in 2 Days
        </h4>
        <p style={styles.valueSubtitle}>
          The Only Tool That Actually Fixes all isuues which affact your Ranking  — Not Just Shows Them - No result 100% money back guaranteed
        </p>
      </section>

      {/* ROI Display */}
      <section style={styles.roiSection}>
        <div style={styles.roiStats}>
          <article style={styles.roiStat}>
            <div style={styles.roiStatNumber}>40 Hours</div>
            <p style={styles.roiStatText}>Average Customer Saves/Month</p>
          </article>
          <article style={styles.roiStat}>
            <div style={styles.roiStatNumber}>$2,000</div>
            <p style={styles.roiStatText}>That's $2,000 at $50/Hour</p>
          </article>
          <article style={styles.roiStat}>
            <div style={styles.roiStatNumber}>14x ROI</div>
            <p style={styles.roiStatText}>Payback: 2 Days</p>
          </article>
        </div>
      </section>

      {/* Comparison Table - How SEOSPS is Different */}
      <section style={styles.comparisonTableSection}>
        <h3 style={styles.comparisonTableTitle}>How SEOSPS is Different from Other SEO Tools</h3>
        <div style={styles.comparisonTable}>
          <div style={styles.comparisonRow}>
            <div style={styles.comparisonHeaderCell}>Feature</div>
            <div style={styles.comparisonHeaderCell}>SEOSPS</div>
            <div style={styles.comparisonHeaderCell}>Other Tools</div>
          </div>
          {comparisons.map((item, index) => (
            <div key={index} style={styles.comparisonRow}>
              <div style={styles.comparisonCell}>{item.feature}</div>
              <div style={{...styles.comparisonCell, color: '#10b981'}}>{item.seosps}</div>
              <div style={{...styles.comparisonCell, color: '#ef4444'}}>{item.others}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Real Results */}
      <section style={styles.resultsSection}>
        <header style={styles.resultsHeader}>
          <h2 style={styles.resultsTitle}>Real Results From <span style={styles.highlight}>Real Users</span></h2>
          <p style={styles.resultsSubtitle}>See what happens when you invest in SEO, AEO, GEO & AIO automation</p>
        </header>

        <div style={styles.resultsGrid}>
          {results.map((result, index) => (
            <article className="result-card" key={index} style={styles.resultCard}>
              <div style={styles.resultIcon}>{result.icon}</div>
              <h3 style={styles.resultCardTitle}>{result.title}</h3>
              <p style={styles.resultDescription}>
                <span style={styles.resultHighlight}>{result.description.split('→')[0]} →</span>
                {result.description.split('→')[1]}
              </p>
              <span style={styles.resultBadge}>{result.highlight}</span>
            </article>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <footer style={styles.ctaSection}>
        <h2 style={styles.ctaTitle}>Ready to Get Results, Not Just Reports?</h2>
        <p style={styles.ctaSubtext}>
          Join 5,000+ businesses who trust our AI-powered SEO, AEO, GEO & AIO platform
        </p>
        <button onClick={onSignup} style={styles.ctaButton}>
          🚀 START AUTOMATION NOW
        </button>
        <p style={styles.ctaFooter}>
          🔒 Money back Guaranteed • No credit card required • Full SEO, AEO, GEO & AIO optimization
        </p>
      </footer>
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
    marginBottom: '40px'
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
  valueHeadlines: {
    textAlign: 'center' as const,
    padding: '30px',
    background: 'rgba(15, 15, 30, 0.6)',
    borderRadius: '16px',
    marginBottom: '30px',
    border: '1px solid rgba(255,255,255,0.05)'
  },
  valueHeadline: {
    fontSize: '20px',
    color: '#f59e0b',
    marginBottom: '8px'
  },
  valueHeadlineLarge: {
    fontSize: '28px',
    color: '#1e90ff',
    marginBottom: '8px'
  },
  valueSubtitle: {
    fontSize: '16px',
    color: '#94a3b8'
  },
  roiSection: {
    marginBottom: '40px'
  },
  roiStats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '20px'
  },
  roiStat: {
    background: 'rgba(15, 15, 30, 0.8)',
    padding: '24px',
    borderRadius: '12px',
    textAlign: 'center' as const,
    border: '1px solid rgba(255,255,255,0.05)'
  },
  roiStatNumber: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#1e90ff'
  },
  roiStatText: {
    fontSize: '14px',
    color: '#94a3b8',
    margin: '8px 0 0 0'
  },
  comparisonTableSection: {
    marginBottom: '40px',
    background: 'rgba(15, 15, 30, 0.8)',
    padding: '30px',
    borderRadius: '16px',
    border: '1px solid rgba(255,255,255,0.05)'
  },
  comparisonTableTitle: {
    fontSize: '24px',
    textAlign: 'center' as const,
    color: 'white',
    marginBottom: '20px'
  },
  comparisonTable: {
    overflowX: 'auto' as const,
    borderRadius: '8px',
    border: '1px solid rgba(255,255,255,0.08)'
  },
  comparisonRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr',
    borderBottom: '1px solid rgba(255,255,255,0.05)'
  },
  comparisonHeaderCell: {
    padding: '14px 16px',
    background: 'rgba(30, 144, 255, 0.1)',
    fontWeight: 'bold',
    fontSize: '14px',
    color: '#1e90ff'
  },
  comparisonCell: {
    padding: '12px 16px',
    fontSize: '14px',
    color: '#cbd5e1',
    borderRight: '1px solid rgba(255,255,255,0.05)'
  },
  resultsSection: {
    marginBottom: '40px'
  },
  resultsHeader: {
    textAlign: 'center' as const,
    marginBottom: '30px'
  },
  resultsTitle: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#1e90ff',
    marginBottom: '10px'
  },
  resultsSubtitle: {
    fontSize: '16px',
    color: '#94a3b8'
  },
  resultsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '24px'
  },
  resultCard: {
    background: 'rgba(15, 15, 30, 0.8)',
    padding: '24px',
    borderRadius: '16px',
    border: '1px solid rgba(255,255,255,0.08)',
    transition: 'all 0.3s ease'
  },
  resultIcon: {
    fontSize: '36px',
    marginBottom: '12px'
  },
  resultCardTitle: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: 'white',
    marginBottom: '8px'
  },
  resultDescription: {
    fontSize: '14px',
    color: '#94a3b8',
    lineHeight: '1.6',
    marginBottom: '12px'
  },
  resultHighlight: {
    color: '#10b981',
    fontWeight: 'bold'
  },
  resultBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    background: 'rgba(16, 185, 129, 0.15)',
    borderRadius: '20px',
    fontSize: '11px',
    color: '#10b981',
    border: '1px solid rgba(16, 185, 129, 0.2)'
  },
  ctaSection: {
    textAlign: 'center' as const,
    padding: '40px',
    background: 'linear-gradient(135deg, rgba(30, 144, 255, 0.1), rgba(16, 185, 129, 0.05))',
    borderRadius: '16px',
    border: '1px solid rgba(30, 144, 255, 0.2)'
  },
  ctaTitle: {
    fontSize: '28px',
    color: 'white',
    marginBottom: '10px'
  },
  ctaSubtext: {
    fontSize: '16px',
    color: '#94a3b8',
    marginBottom: '20px'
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
  ctaFooter: {
    fontSize: '13px',
    color: '#64748b',
    marginTop: '16px'
  }
};

export default WhyChoose;