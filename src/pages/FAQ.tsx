import React from 'react';

const FAQ: React.FC = () => {
  const faqs = [
    {
      q: "What is SEOSPS?",
      a: "SEOSPS is an AI-powered SEO automation platform that scans, detects, and automatically fixes SEO, AEO, GEO, and AIO issues for any website."
    },
    {
      q: "How does SEOSPS work?",
      a: "Simply enter your website URL, SEOSPS scans your site, identifies SEO issues, and automatically fixes them using AI. No technical expertise required."
    },
    {
      q: "What platforms does SEOSPS support?",
      a: "SEOSPS supports WordPress, Shopify, and custom websites. It automatically detects your platform and applies the right optimizations."
    },
    {
      q: "Is my website data secure?",
      a: "Yes, we use enterprise-grade AES-256 encryption. Your credentials are never stored and are used only for the current session."
    },
    {
      q: "What is AEO (Answer Engine Optimization)?",
      a: "AEO optimizes your content to be featured in AI-generated answers, featured snippets, and voice search results."
    },
    {
      q: "What is GEO (Generative Engine Optimization)?",
      a: "GEO optimizes your website for AI-driven search engines like ChatGPT, Perplexity, and Google SGE."
    },
    {
      q: "What is AIO (AI Optimization)?",
      a: "AIO makes your content AI-friendly by improving readability, conversational tone, and content structure."
    },
    {
      q: "How much does SEOSPS cost?",
      a: "Free analysis is available. Premium plans start at $29/month for full automation and auto-fixing."
    },
    {
      q: "How long does it take to see results?",
      a: "Most users see ranking improvements within 2-4 weeks after SEOSPS applies the fixes. The tool continuously monitors and optimizes your website."
    },
    {
      q: "Do I need technical skills to use SEOSPS?",
      a: "No! SEOSPS is designed for everyone. Just enter your URL, and our AI handles everything automatically."
    }
  ];

  // ========== COMPARISON DATA ==========
  const comparisons = [
    {
      feature: "AI-Powered Auto-Fix",
      seosps: "✅ Yes (Automatic)",
      others: "❌ No (Manual)"
    },
    {
      feature: "SEO Optimization",
      seosps: "✅ Yes",
      others: "✅ Yes"
    },
    {
      feature: "AEO (Answer Engine Optimization)",
      seosps: "✅ Yes",
      others: "❌ No"
    },
    {
      feature: "GEO (Generative Engine Optimization)",
      seosps: "✅ Yes",
      others: "❌ No"
    },
    {
      feature: "AIO (AI Content Optimization)",
      seosps: "✅ Yes",
      others: "❌ No"
    },
    {
      feature: "WordPress Support",
      seosps: "✅ Yes",
      others: "✅ Yes"
    },
    {
      feature: "Shopify Support",
      seosps: "✅ Yes",
      others: "✅ Yes"
    },
    {
      feature: "Custom Website Support",
      seosps: "✅ Yes (FTP/SFTP)",
      others: "❌ No"
    },
    {
      feature: "Automatic Backup Before Fixes",
      seosps: "✅ Yes",
      others: "❌ No"
    },
    {
      feature: "One-Click Rollback",
      seosps: "✅ Yes",
      others: "❌ No"
    },
    {
      feature: "Credentials Encryption",
      seosps: "✅ AES-256",
      others: "⚠️ Not Secure"
    },
    {
      feature: "No Technical Expertise Required",
      seosps: "✅ Yes",
      others: "❌ No"
    },
    {
      feature: "All-in-One Platform",
      seosps: "✅ SEO + AEO + GEO + AIO",
      others: "⚠️ Only SEO"
    },
    {
      feature: "Free Analysis",
      seosps: "✅ Yes",
      others: "❌ Limited/Paid"
    }
  ];

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Frequently Asked Questions</h1>
      <p style={styles.subtitle}>Everything you need to know about SEOSPS</p>

      {/* ========== COMPARISON TABLE ========== */}
      <div style={styles.comparisonSection}>
        <h2 style={styles.comparisonTitle}>🔍 How SEOSPS Compares to Other SEO Tools</h2>
        <p style={styles.comparisonSubtitle}>
          SEOSPS is the only all-in-one platform that combines SEO, AEO, GEO, and AIO automation.
        </p>

        <div style={styles.tableContainer}>
          <table style={styles.table}>
            <thead>
              <tr style={styles.tableHeader}>
                <th style={styles.tableCell}>Feature</th>
                <th style={{ ...styles.tableCell, color: '#1e90ff' }}>SEOSPS</th>
                <th style={{ ...styles.tableCell, color: '#64748b' }}>Other SEO Tools</th>
              </tr>
            </thead>
            <tbody>
              {comparisons.map((item, index) => (
                <tr key={index} style={index % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd}>
                  <td style={styles.tableCell}>{item.feature}</td>
                  <td style={{ ...styles.tableCell, color: '#10b981', fontWeight: 'bold' }}>{item.seosps}</td>
                  <td style={{ ...styles.tableCell, color: '#ef4444' }}>{item.others}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={styles.comparisonHighlight}>
          <p style={styles.highlightText}>
            🚀 <strong>SEOSPS is the only tool that automatically fixes SEO, AEO, GEO & AIO issues in one click!</strong>
          </p>
        </div>
      </div>

      {/* ========== FAQ SECTION ========== */}
      <div style={styles.faqSection}>
        <h2 style={styles.faqTitle}>❓ Frequently Asked Questions</h2>
        <div style={styles.faqGrid}>
          {faqs.map((faq, index) => (
            <div key={index} style={styles.faqCard}>
              <h3 style={styles.question}>❓ {faq.q}</h3>
              <p style={styles.answer}>{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    maxWidth: '1000px',
    margin: '0 auto',
    padding: '40px 20px',
    color: '#e2e8f0'
  },
  title: {
    fontSize: '36px',
    color: '#1e90ff',
    textAlign: 'center',
    marginBottom: '10px'
  },
  subtitle: {
    color: '#94a3b8',
    textAlign: 'center',
    fontSize: '18px',
    marginBottom: '50px'
  },
  // ========== COMPARISON TABLE STYLES ==========
  comparisonSection: {
    marginBottom: '50px',
    padding: '30px',
    background: 'rgba(15, 15, 30, 0.8)',
    borderRadius: '16px',
    border: '1px solid rgba(30, 144, 255, 0.2)'
  },
  comparisonTitle: {
    fontSize: '28px',
    color: '#1e90ff',
    textAlign: 'center',
    marginBottom: '10px'
  },
  comparisonSubtitle: {
    color: '#94a3b8',
    textAlign: 'center',
    fontSize: '16px',
    marginBottom: '30px'
  },
  tableContainer: {
    overflowX: 'auto' as const,
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.1)'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    fontSize: '14px'
  },
  tableHeader: {
    background: 'rgba(30, 144, 255, 0.15)',
    borderBottom: '2px solid rgba(30, 144, 255, 0.3)'
  },
  tableCell: {
    padding: '12px 16px',
    textAlign: 'left' as const,
    borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
  },
  tableRowEven: {
    background: 'rgba(255, 255, 255, 0.02)'
  },
  tableRowOdd: {
    background: 'transparent'
  },
  comparisonHighlight: {
    marginTop: '20px',
    padding: '16px 20px',
    background: 'rgba(16, 185, 129, 0.1)',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    borderRadius: '10px',
    textAlign: 'center' as const
  },
  highlightText: {
    color: '#10b981',
    fontSize: '18px',
    margin: 0
  },
  // ========== FAQ STYLES ==========
  faqSection: {
    marginTop: '20px'
  },
  faqTitle: {
    fontSize: '28px',
    color: '#1e90ff',
    textAlign: 'center',
    marginBottom: '30px'
  },
  faqGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px'
  },
  faqCard: {
    background: 'rgba(15, 15, 30, 0.8)',
    padding: '20px',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    transition: 'all 0.3s ease'
  },
  question: {
    color: '#1e90ff',
    fontSize: '16px',
    marginBottom: '10px',
    lineHeight: '1.4'
  },
  answer: {
    color: '#cbd5e1',
    fontSize: '14px',
    lineHeight: '1.6',
    margin: 0
  }
};

export default FAQ;