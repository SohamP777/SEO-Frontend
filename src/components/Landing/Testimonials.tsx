import React from 'react';

const Testimonials: React.FC = () => {
  const testimonials = [
    {
      content: "SEOSPS completely transformed our agency's workflow. We went from spending 40+ hours per month on manual SEO audits to fully automated optimization for SEO, AEO, GEO, and AIO. Our clients are seeing 3x better results across all search platforms!",
      author: "Sarah Johnson",
      role: "CEO, Digital Growth Agency",
      initials: "SJ",
      rating: 5,
      highlight: "SEO, AEO, GEO & AIO"
    },
    {
      content: "As a small business owner, I can't afford to hire an SEO expert. SEOSPS gave me enterprise-level SEO, AEO, GEO, and AIO optimization at a fraction of the cost. My organic traffic increased by 250% and I'm now featured in ChatGPT answers!",
      author: "Michael Rodriguez",
      role: "Founder, EcoProducts Store",
      initials: "MR",
      rating: 5,
      highlight: "250% traffic increase"
    },
    {
      content: "The AI-powered automation is incredible. SEOSPS not only identifies issues but automatically fixes SEO, adds FAQ schema for AEO, implements semantic markup for GEO, and optimizes content for AI. We saved $5,000/month on consulting fees.",
      author: "Alex Kim",
      role: "CTO, TechStartup Inc.",
      initials: "AK",
      rating: 5,
      highlight: "$5,000/month saved"
    }
  ];

  return (
    <section className="testimonials-section" style={styles.testimonialsSection}>
      <header style={styles.sectionHeader}>
        <h2 style={styles.sectionTitle}>
          What Our <span style={styles.highlight}>Clients Say</span>
        </h2>
        <p style={styles.sectionSubtitle}>
          Join thousands of satisfied customers who transformed their SEO, AEO, GEO & AIO
        </p>
      </header>

      <div className="testimonial-grid" style={styles.testimonialGrid}>
        {testimonials.map((testimonial, index) => (
          <article className="testimonial-card" key={index} style={styles.testimonialCard}>
            <figure style={styles.testimonialFigure}>
              <blockquote style={styles.testimonialContent}>
                "{testimonial.content}"
              </blockquote>
              <figcaption style={styles.testimonialAuthor}>
                <div style={styles.authorAvatar}>{testimonial.initials}</div>
                <div style={styles.authorInfo}>
                  <h4 style={styles.authorName}>{testimonial.author}</h4>
                  <p style={styles.authorRole}>{testimonial.role}</p>
                  <div style={styles.rating}>
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <span key={i} style={styles.star}>⭐</span>
                    ))}
                  </div>
                </div>
              </figcaption>
            </figure>
            <span style={styles.highlightBadge}>{testimonial.highlight}</span>
          </article>
        ))}
      </div>
    </section>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  testimonialsSection: {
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
  testimonialGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: '24px'
  },
  testimonialCard: {
    background: 'rgba(15, 15, 30, 0.8)',
    padding: '28px',
    borderRadius: '16px',
    border: '1px solid rgba(255,255,255,0.08)',
    position: 'relative' as const,
    transition: 'all 0.3s ease'
  },
  testimonialFigure: {
    margin: 0,
    padding: 0
  },
  testimonialContent: {
    fontSize: '16px',
    fontStyle: 'italic',
    color: '#cbd5e1',
    lineHeight: '1.8',
    margin: '0 0 20px 0',
    quotes: '"' as const
  },
  testimonialAuthor: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    paddingTop: '16px',
    borderTop: '1px solid rgba(255,255,255,0.06)'
  },
  authorAvatar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #1e90ff, #3b82f6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontWeight: 'bold',
    fontSize: '16px',
    flexShrink: 0
  },
  authorInfo: {
    flex: 1
  },
  authorName: {
    fontSize: '16px',
    fontWeight: 'bold',
    color: 'white',
    margin: 0
  },
  authorRole: {
    fontSize: '13px',
    color: '#94a3b8',
    margin: '4px 0 0 0'
  },
  rating: {
    marginTop: '6px',
    display: 'flex',
    gap: '2px'
  },
  star: {
    fontSize: '14px'
  },
  highlightBadge: {
    display: 'inline-block',
    marginTop: '14px',
    padding: '4px 12px',
    background: 'rgba(16, 185, 129, 0.15)',
    borderRadius: '20px',
    fontSize: '12px',
    color: '#10b981',
    border: '1px solid rgba(16, 185, 129, 0.2)'
  }
};

export default Testimonials;