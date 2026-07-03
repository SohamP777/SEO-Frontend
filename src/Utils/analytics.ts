// src/Utils/analytics.ts

/**
 * Generate a unique trace ID for tracking
 * @returns Unique trace ID string
 */
export const generateTraceId = (): string => {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 9);
  return `trace_${timestamp}_${random}`;
};

/**
 * Generate report ID
 * @returns Unique report ID string
 */
export const generateReportId = (): string => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `REP_${dateStr}_${random}`;
};

/**
 * Track analytics event
 * @param eventName - Name of the event
 * @param properties - Event properties
 * @param traceId - Optional trace ID
 */
export const trackEvent = (
  eventName: string,
  properties?: Record<string, any>,
  traceId?: string
): void => {
  const eventData = {
    timestamp: new Date().toISOString(),
    event: eventName,
    traceId: traceId || generateTraceId(),
    properties: {
      ...properties,
      url: window.location.href,
      userAgent: navigator.userAgent,
      screenResolution: `${window.screen.width}x${window.screen.height}`
    }
  };
  
  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Analytics] ${eventName}:`, eventData);
  }
  
  // TODO: Send to analytics service (Google Analytics, Mixpanel, etc.)
  // Example: window.gtag('event', eventName, { ...properties, traceId });
  
  // Store locally for debugging
  try {
    const events = JSON.parse(localStorage.getItem('report_events') || '[]');
    events.push(eventData);
    localStorage.setItem('report_events', JSON.stringify(events.slice(-100)));
  } catch (e) {
    console.error('Failed to store analytics event:', e);
  }
};

/**
 * Track report generation
 * @param reportType - Type of report
 * @param reportId - Report ID
 * @param duration - Generation duration in ms
 * @param additionalData - Additional data
 */
export const trackReportGeneration = (
  reportType: string,
  reportId: string,
  duration: number,
  additionalData?: Record<string, any>
): void => {
  trackEvent('report_generated', {
    reportType,
    reportId,
    duration,
    ...additionalData
  });
};

/**
 * Track report export
 * @param reportId - Report ID
 * @param format - Export format (pdf, csv, etc.)
 * @param pageCount - Number of pages
 */
export const trackReportExport = (
  reportId: string,
  format: string,
  pageCount: number
): void => {
  trackEvent('report_exported', {
    reportId,
    format,
    pageCount
  });
};

/**
 * Get analytics summary
 * @returns Analytics summary object
 */
export const getAnalyticsSummary = () => {
  try {
    const events = JSON.parse(localStorage.getItem('report_events') || '[]');
    const totalEvents = events.length;
    const reportEvents = events.filter((e: any) => e.event.includes('report')).length;
    const exportEvents = events.filter((e: any) => e.event.includes('export')).length;
    
    return {
      totalEvents,
      reportEvents,
      exportEvents,
      lastEvent: events[events.length - 1]
    };
  } catch (e) {
    return {
      totalEvents: 0,
      reportEvents: 0,
      exportEvents: 0,
      lastEvent: null
    };
  }
};

/**
 * Generate performance metrics
 * @param startTime - Start time timestamp
 * @param endTime - End time timestamp
 * @returns Performance metrics
 */
export const generatePerformanceMetrics = (
  startTime: number,
  endTime: number
) => {
  const duration = endTime - startTime;
  
  return {
    duration,
    timestamp: new Date().toISOString(),
    traceId: generateTraceId(),
    performance: {
      excellent: duration < 1000,
      good: duration < 3000,
      slow: duration < 10000,
      verySlow: duration >= 10000
    }
  };
};

// Default export
export default {
  generateTraceId,
  generateReportId,
  trackEvent,
  trackReportGeneration,
  trackReportExport,
  getAnalyticsSummary,
  generatePerformanceMetrics
};