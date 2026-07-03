import React from 'react';

interface FooterProps {
  onScrollToSection: (sectionId: string) => void;
}

const Footer: React.FC<FooterProps> = ({ onScrollToSection }) => {
  const footerLinks = {
    product: [
      { text: 'SEO Optimization', href: '#features' },
      { text: 'AEO Optimization', href: '#features' },
      { text: 'GEO Optimization', href: '#features' },
      { text: 'AIO Optimization', href: '#features' },
      { text: 'Pricing', href: '#pricing' }
    ],
    company: [
      { text: 'Why SEOSPS', href: '#why-choose' },
      { text: 'FAQ', href: '/faq' }
    ]
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    if (href.startsWith('#')) {
      const sectionId = href.substring(1);
      if (sectionId && onScrollToSection) {
        onScrollToSection(sectionId);
      }
    } else {
      window.location.href = href;
    }
  };

  return (
    <footer style={styles.footer}>
      <div style={styles.container}>
        <div style={styles.footerGrid}>
          {/* Brand Column */}
          <div style={styles.footerColumn}>
            <div style={styles.brandHeader}>
              <a 
                href="#hero" 
                style={styles.logo}
                onClick={(e) => handleLinkClick(e, '#hero')}
                aria-label="SEOSPS Home"
              >
                <span style={styles.logoIcon}>🚀</span>
                <span style={styles.logoText}>SEOSPS</span>
              </a>
            </div>
            <p style={styles.brandDescription}>
              AI-powered SEO, AEO, GEO & AIO automation platform that delivers real results.
            </p>
            <div style={styles.brandBadges}>
              <span style={styles.badge}>SEO</span>
              <span style={{ ...styles.badge, background: '#10b981' }}>AEO</span>
              <span style={{ ...styles.badge, background: '#8b5cf6' }}>GEO</span>
              <span style={{ ...styles.badge, background: '#f59e0b' }}>AIO</span>
            </div>
          </div>

          {/* Product Column */}
          <div style={styles.footerColumn}>
            <h3 style={styles.columnTitle}>Product</h3>
            <ul style={styles.linkList}>
              {footerLinks.product.map((link, index) => (
                <li key={index} style={styles.linkItem}>
                  <a 
                    href={link.href} 
                    style={styles.link}
                    onClick={(e) => handleLinkClick(e, link.href)}
                  >
                    <span style={styles.linkIcon}>→</span> {link.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Column */}
          <div style={styles.footerColumn}>
            <h3 style={styles.columnTitle}>Company</h3>
            <ul style={styles.linkList}>
              {footerLinks.company.map((link, index) => (
                <li key={index} style={styles.linkItem}>
                  <a 
                    href={link.href} 
                    style={styles.link}
                    onClick={(e) => handleLinkClick(e, link.href)}
                  >
                    <span style={styles.linkIcon}>→</span> {link.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer Bottom - No Social Icons */}
        <div style={styles.footerBottom}>
          <p style={styles.copyright}>
            &copy; {new Date().getFullYear()} <strong>SEOSPS</strong>. All rights reserved.
          </p>
          <p style={styles.tagline}>
            AI-Powered SEO • AEO • GEO • AIO Automation Platform
          </p>
        </div>
      </div>
    </footer>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  footer: {
    background: 'rgba(10, 10, 26, 0.95)',
    borderTop: '1px solid rgba(255,255,255,0.06)',
    padding: '60px 20px 30px',
    marginTop: '40px'
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto'
  },
  footerGrid: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr 1fr',
    gap: '40px',
    marginBottom: '40px'
  },
  footerColumn: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '12px'
  },
  brandHeader: {
    marginBottom: '8px'
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    textDecoration: 'none',
    fontSize: '24px',
    fontWeight: 'bold',
    color: 'white',
    cursor: 'pointer'
  },
  logoIcon: {
    fontSize: '28px'
  },
  logoText: {
    color: '#1e90ff'
  },
  brandDescription: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: '14px',
    lineHeight: '1.6',
    margin: '8px 0'
  },
  brandBadges: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap' as const,
    marginTop: '8px'
  },
  badge: {
    padding: '4px 12px',
    borderRadius: '20px',
    fontSize: '10px',
    fontWeight: 'bold',
    color: 'white',
    background: '#1e90ff',
    letterSpacing: '0.5px',
    textTransform: 'uppercase' as const
  },
  columnTitle: {
    color: 'white',
    fontSize: '16px',
    fontWeight: '600',
    margin: '0 0 8px 0'
  },
  linkList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px'
  },
  linkItem: {
    margin: 0,
    padding: 0
  },
  link: {
    color: 'rgba(255, 255, 255, 0.6)',
    textDecoration: 'none',
    fontSize: '14px',
    transition: 'color 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  linkIcon: {
    fontSize: '12px',
    color: 'rgba(255, 255, 255, 0.3)'
  },
  footerBottom: {
    borderTop: '1px solid rgba(255,255,255,0.06)',
    paddingTop: '20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap' as const,
    gap: '12px'
  },
  copyright: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: '13px',
    margin: 0
  },
  tagline: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: '12px',
    margin: 0
  }
};

export default Footer;