// src/vite-env.d.ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  // API Configuration
  readonly VITE_API_BASE_URL?: string
  readonly VITE_BACKEND_URL?: string
  readonly VITE_ENVIRONMENT?: 'development' | 'production' | 'test'
  
  // Analytics & Monitoring
  readonly VITE_SENTRY_DSN?: string
  readonly VITE_GOOGLE_ANALYTICS_ID?: string
  
  // Payment & Security
  readonly VITE_STRIPE_PUBLIC_KEY?: string
  readonly VITE_RECAPTCHA_SITE_KEY?: string
  
  // App Configuration
  readonly VITE_APP_TITLE?: string
  readonly VITE_APP_DESCRIPTION?: string
  readonly VITE_APP_URL?: string
  
  // Feature Flags
  readonly VITE_ENABLE_GOOGLE_LOGIN?: string
  readonly VITE_ENABLE_PAYMENTS?: string
  readonly VITE_ENABLE_ANALYTICS?: string
  
  // Social Media
  readonly VITE_FACEBOOK_APP_ID?: string
  readonly VITE_TWITTER_HANDLE?: string
  
  // Other
  readonly VITE_DEFAULT_LOCALE?: string
  readonly VITE_DEFAULT_CURRENCY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Helper to get environment variables with fallback
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      VITE_API_BASE_URL?: string
      VITE_BACKEND_URL?: string
      NODE_ENV?: string
    }
  }
}

// Make this a module to avoid global scope pollution
export {}