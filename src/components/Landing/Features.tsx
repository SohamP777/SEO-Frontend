import React from 'react';

const Features: React.FC = () => {
  const features = [
    {
      icon: '🔍',
      title: 'SEO Optimization',
      description: 'Fix meta tags, headings, alt text, canonical URLs, sitemaps, robots.txt, and 40+ other SEO issues automatically with AI.',
      category: 'seo'
    },
    {
      icon: '🧠',
      title: 'AEO Optimization',
      description: 'Add FAQ schema, Q&A pairs, and optimize your content to be featured in AI-generated answers, featured snippets, and voice search results.',
      category: 'aeo'
    },
    {
      icon: '🌐',
      title: 'GEO Optimization',
      description: 'Optimize your website for AI-driven search engines like ChatGPT, Perplexity, and Google SGE with semantic markup, entities, and schema.org.',
      category: 'geo'
    },
    {
      icon: '⚡',
      title: 'AIO Optimization',
      description: 'Make your content AI-friendly with improved readability, conversational tone, proper structure, semantic sections, and bullet points.',
      category: 'aio'
    },
    {
      icon: '🤖',
      title: 'AI Diagnostics',
      description: 'Advanced AI analyzes your website and identifies 50+ SEO, AEO, GEO, and AIO issues automatically in seconds.',
      category: 'diagnostics'
    },
    {
      icon: '🔄',
      title: '1-Click Auto-Fix',
      description: 'Fix all identified issues with a single click. Automatic backup and rollback for complete safety. No technical knowledge required.',
      category: 'fix'
    }
  ];

  return (
    <section className="features-section" style={styles.featuresSection}>
      <header style={styles.sectionHeader}>
        <h2 style={styles.sectionTitle}>
          AI-Powered <span style={styles.highlight}>4-in-1 Optimization</span>
        </h2>
        <p style={styles.sectionSubtitle}>SEO • AEO • GEO • AIO — All Automated in One Platform</p>
      </header>

      <div className="features-grid" style={styles.featuresGrid}>
        {features.map((feature, index) => (
          <article className="feature-card" key={index} style={styles.featureCard}>
            <div style={styles.featureIcon}>{feature.icon}</div>
            <h3 style={styles.featureTitle}>{feature.title}</h3>
            <p style={styles.featureDescription}>{feature.description}</p>
            <span style={{
              ...styles.featureBadge,
              background: feature.category === 'seo' ? '#1e90ff' :
                         feature.category === 'aeo' ? '#10b981' :
                         feature.category === 'geo' ? '#8b5cf6' :
                         feature.category === 'aio' ? '#f59e0b' :
                         feature.category === 'diagnostics' ? '#06b6d4' :
                         '#3b82f6'
            }}>
              {feature.category === 'seo' ? 'SEO' :
               feature.category === 'aeo' ? 'AEO' :
               feature.category === 'geo' ? 'GEO' :
               feature.category === 'aio' ? 'AIO' :
               feature.category === 'diagnostics' ? 'AI' :
               'AUTO-FIX'}
            </span>
          </article>
        ))}
      </div>
    </section>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  featuresSection: {
    padding: '80px 20px',
    maxWidth: '1200px',
    margin: '0 auto',
    color: '#e2e8f0'
  },
  sectionHeader: {
    textAlign: 'center' as const,
    marginBottom: '50px'
  },
  sectionTitle: {
    fontSize: '36px',
    fontWeight: 'bold',
    color: '#1e90ff',
    marginBottom: '10px'
  },
  highlight: {
    color: '#10b981'
  },
  sectionSubtitle: {
    fontSize: '18px',
    color: '#94a3b8'
  },
  featuresGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '24px'
  },
  featureCard: {
    background: 'rgba(15, 15, 30, 0.8)',
    padding: '24px',
    borderRadius: '16px',
    border: '1px solid rgba(255,255,255,0.08)',
    transition: 'all 0.3s ease',
    position: 'relative' as const
  },
  featureIcon: {
    fontSize: '36px',
    marginBottom: '12px'
  },
  featureTitle: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: 'white',
    marginBottom: '8px'
  },
  featureDescription: {
    fontSize: '14px',
    color: '#94a3b8',
    lineHeight: '1.6',
    marginBottom: '12px'
  },
  featureBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    borderRadius: '20px',
    fontSize: '10px',
    fontWeight: 'bold',
    color: 'white',
    letterSpacing: '0.5px',
    textTransform: 'uppercase' as const
  }
};

export default Features;