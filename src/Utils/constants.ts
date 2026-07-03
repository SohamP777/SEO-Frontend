// src/Utils/constants.ts - CORRECTED VERSION

/**
 * Rate limiting constants
 */
export const RATE_LIMITS = {
  MAX_REQUESTS_PER_MINUTE: 60,
  MAX_REQUESTS_PER_HOUR: 1000,
  MAX_CONCURRENT_SCANS: 5,
  MAX_PAGES_PER_SCAN: 1000,
  COOLDOWN_PERIOD: 60000, // 1 minute in milliseconds
  QUEUE_SIZE: 100
} as const;

/**
 * Scanner configuration constants
 */
export const DEFAULT_SCANNER_CONFIG = {
  maxPages: 100,
  delayBetweenRequests: 1000,
  maxConcurrentScans: 5,
  timeout: 30000,
  userAgent: 'SEOSPS-Scanner/1.0',
  followRedirects: true,
  respectRobotsTxt: true,
  scanDepth: 3,
  includeSubdomains: false,
  rateLimits: RATE_LIMITS
};

/**
 * Scanner status codes
 */
export const SCANNER_STATUS = {
  IDLE: 'idle',
  SCANNING: 'scanning',
  COMPLETED: 'completed',
  FAILED: 'failed',
  PAUSED: 'paused',
  QUEUED: 'queued'
} as const;

/**
 * Issue severity levels
 */
export const SEVERITY_LEVELS = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
  INFO: 'info'
} as const;

/**
 * SEO issue categories
 */
export const ISSUE_CATEGORIES = {
  TECHNICAL: 'technical',
  CONTENT: 'content',
  PERFORMANCE: 'performance',
  SECURITY: 'security',
  MOBILE: 'mobile',
  ACCESSIBILITY: 'accessibility'
} as const;

/**
 * Scan result grades
 */
export const SEO_GRADES = {
  A: { min: 90, max: 100, color: '#10b981', label: 'Excellent' },
  B: { min: 80, max: 89, color: '#3b82f6', label: 'Good' },
  C: { min: 70, max: 79, color: '#f59e0b', label: 'Average' },
  D: { min: 60, max: 69, color: '#ef4444', label: 'Poor' },
  F: { min: 0, max: 59, color: '#dc2626', label: 'Failing' }
} as const;

/**
 * Performance score thresholds
 */
export const PERFORMANCE_THRESHOLDS = {
  GOOD: 90,
  NEEDS_IMPROVEMENT: 50,
  POOR: 0
} as const;

/**
 * HTTP status codes
 */
export const HTTP_STATUS_CODES = {
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  MOVED_PERMANENTLY: 301,
  FOUND: 302,
  NOT_MODIFIED: 304,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  REQUEST_TIMEOUT: 408,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504
} as const;

/**
 * Common SEO metrics
 */
export const SEO_METRICS = {
  IDEAL_PAGE_LOAD: 3000, // 3 seconds
  IDEAL_PAGE_SIZE: 1500, // 1.5 MB
  IDEAL_META_LENGTH: 160, // characters
  IDEAL_TITLE_LENGTH: 60, // characters
  IDEAL_H1_COUNT: 1,
  MAX_IMAGE_SIZE: 200, // KB
  MIN_TEXT_RATIO: 0.1 // 10% text content
} as const;

/**
 * Scan types
 */
export const SCAN_TYPES = {
  QUICK: 'quick',
  FULL: 'full',
  CUSTOM: 'custom',
  SCHEDULED: 'scheduled'
} as const;

/**
 * API endpoints
 */
export const API_ENDPOINTS = {
  SCAN: '/api/scan',
  SCAN_STATUS: '/api/scan/status',
  SCAN_RESULTS: '/api/scan/results',
  SCAN_HISTORY: '/api/scan/history',
  AUTO_FIX: '/api/fix',
  EXPORT: '/api/export'
} as const;

/**
 * Default scan options
 */
export const DEFAULT_SCAN_OPTIONS = {
  type: SCAN_TYPES.QUICK,
  checkPerformance: true,
  checkSEO: true,
  checkSecurity: true,
  checkMobile: true,
  generateReport: true,
  autoFix: false,
  notifyOnComplete: true
};

/**
 * Export formats
 */
export const EXPORT_FORMATS = {
  PDF: 'pdf',
  CSV: 'csv',
  JSON: 'json',
  HTML: 'html'
} as const;

/**
 * Time constants (in milliseconds)
 */
export const TIME_CONSTANTS = {
  SECOND: 1000,
  MINUTE: 60000,
  HOUR: 3600000,
  DAY: 86400000
} as const;

// REMOVE THIS DUPLICATE - Only keep one DEFAULT_SCANNER_CONFIG definition
// export const DEFAULT_SCANNER_CONFIG = { ... } // DELETE THIS LINE IF IT EXISTS

// Default export (optional)
export default {
  RATE_LIMITS,
  DEFAULT_SCANNER_CONFIG,
  SCANNER_STATUS,
  SEVERITY_LEVELS,
  ISSUE_CATEGORIES,
  SEO_GRADES,
  PERFORMANCE_THRESHOLDS,
  HTTP_STATUS_CODES,
  SEO_METRICS,
  SCAN_TYPES,
  API_ENDPOINTS,
  DEFAULT_SCAN_OPTIONS,
  EXPORT_FORMATS,
  TIME_CONSTANTS
};