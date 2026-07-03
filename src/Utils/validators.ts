// src/utils/validators.ts

// Email validation
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

// Password validation
export const isValidPassword = (password: string): {
  isValid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// URL validation
export const isValidUrl = (url: string): boolean => {
  try {
    const urlObj = new URL(url);
    return ['http:', 'https:'].includes(urlObj.protocol);
  } catch {
    return false;
  }
};

// Domain validation
export const isValidDomain = (domain: string): boolean => {
  const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i;
  return domainRegex.test(domain);
};

// Phone number validation (US format)
export const isValidPhone = (phone: string): boolean => {
  const phoneRegex = /^\+?1?[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}$/;
  return phoneRegex.test(phone.replace(/\s+/g, ''));
};

// Credit card validation (Luhn algorithm)
export const isValidCreditCard = (cardNumber: string): boolean => {
  const cleaned = cardNumber.replace(/\D/g, '');
  if (cleaned.length < 13 || cleaned.length > 19) return false;
  
  let sum = 0;
  let isEven = false;
  
  for (let i = cleaned.length - 1; i >= 0; i--) {
    let digit = parseInt(cleaned.charAt(i), 10);
    
    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    
    sum += digit;
    isEven = !isEven;
  }
  
  return sum % 10 === 0;
};

// Credit card type detection
export const getCreditCardType = (cardNumber: string): string => {
  const cleaned = cardNumber.replace(/\D/g, '');
  
  const patterns = {
    visa: /^4[0-9]{12}(?:[0-9]{3})?$/,
    mastercard: /^5[1-5][0-9]{14}$/,
    amex: /^3[47][0-9]{13}$/,
    discover: /^6(?:011|5[0-9]{2})[0-9]{12}$/,
    diners: /^3(?:0[0-5]|[68][0-9])[0-9]{11}$/,
    jcb: /^(?:2131|1800|35\d{3})\d{11}$/
  };
  
  for (const [type, pattern] of Object.entries(patterns)) {
    if (pattern.test(cleaned)) {
      return type;
    }
  }
  
  return 'unknown';
};

// Date validation
export const isValidDate = (date: string): boolean => {
  const dateObj = new Date(date);
  return dateObj instanceof Date && !isNaN(dateObj.getTime());
};

// Future date validation
export const isFutureDate = (date: string): boolean => {
  const dateObj = new Date(date);
  const now = new Date();
  return dateObj > now;
};

// Past date validation
export const isPastDate = (date: string): boolean => {
  const dateObj = new Date(date);
  const now = new Date();
  return dateObj < now;
};

// Number range validation
export const isInRange = (
  value: number, 
  min: number, 
  max: number, 
  inclusive: boolean = true
): boolean => {
  if (inclusive) {
    return value >= min && value <= max;
  }
  return value > min && value < max;
};

// File validation
export const isValidFile = (
  file: File, 
  options: {
    maxSize?: number; // in bytes
    allowedTypes?: string[];
    allowedExtensions?: string[];
  } = {}
): { isValid: boolean; error?: string } => {
  const { maxSize = 10 * 1024 * 1024, allowedTypes = [], allowedExtensions = [] } = options;
  
  if (file.size > maxSize) {
    return {
      isValid: false,
      error: `File size exceeds ${maxSize / 1024 / 1024}MB limit`
    };
  }
  
  if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`
    };
  }
  
  if (allowedExtensions.length > 0) {
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !allowedExtensions.includes(extension)) {
      return {
        isValid: false,
        error: `File extension not allowed. Allowed: ${allowedExtensions.join(', ')}`
      };
    }
  }
  
  return { isValid: true };
};

// URL slug validation
export const isValidSlug = (slug: string): boolean => {
  const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  return slugRegex.test(slug);
};

// SEO-friendly title validation
export const isValidSEOTitle = (title: string): { isValid: boolean; length: number; errors: string[] } => {
  const errors: string[] = [];
  const length = title.length;
  
  if (length < 15) {
    errors.push('Title should be at least 15 characters');
  }
  if (length > 70) {
    errors.push('Title should not exceed 70 characters');
  }
  if (!title.trim()) {
    errors.push('Title cannot be empty');
  }
  
  return {
    isValid: errors.length === 0,
    length,
    errors
  };
};

// Meta description validation
export const isValidMetaDescription = (description: string): { isValid: boolean; length: number; errors: string[] } => {
  const errors: string[] = [];
  const length = description.length;
  
  if (length < 70) {
    errors.push('Description should be at least 70 characters');
  }
  if (length > 160) {
    errors.push('Description should not exceed 160 characters');
  }
  if (!description.trim()) {
    errors.push('Description cannot be empty');
  }
  
  return {
    isValid: errors.length === 0,
    length,
    errors
  };
};

// SEO keyword validation
export const isValidKeywords = (keywords: string[]): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (keywords.length === 0) {
    errors.push('At least one keyword is required');
  }
  if (keywords.length > 10) {
    errors.push('Maximum 10 keywords allowed');
  }
  
  keywords.forEach((keyword, index) => {
    if (keyword.length < 2) {
      errors.push(`Keyword ${index + 1} is too short`);
    }
    if (keyword.length > 50) {
      errors.push(`Keyword ${index + 1} is too long`);
    }
    if (/[^a-z0-9\s-]/i.test(keyword)) {
      errors.push(`Keyword ${index + 1} contains invalid characters`);
    }
  });
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Currency validation
export const isValidCurrency = (amount: string, currency: string = 'USD'): boolean => {
  const currencyPatterns = {
    USD: /^\$?\d+(?:,\d{3})*(?:\.\d{2})?$/,
    EUR: /^€?\d+(?:,\d{3})*(?:\.\d{2})?$/,
    GBP: /^£?\d+(?:,\d{3})*(?:\.\d{2})?$/,
    JPY: /^¥?\d+(?:,\d{3})*(?:\.\d{0})?$/
  };
  
  const pattern = currencyPatterns[currency as keyof typeof currencyPatterns] || /^\d+(?:\.\d{2})?$/;
  return pattern.test(amount);
};

// Form validation utility
export const validateForm = <T extends Record<string, any>>(
  data: T,
  rules: Record<string, (value: any) => { isValid: boolean; message?: string }>
): { isValid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};
  
  Object.entries(rules).forEach(([field, validate]) => {
    const result = validate(data[field]);
    if (!result.isValid && result.message) {
      errors[field] = result.message;
    }
  });
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// Export all validators
export default {
  isValidEmail,
  isValidPassword,
  isValidUrl,
  isValidDomain,
  isValidPhone,
  isValidCreditCard,
  getCreditCardType,
  isValidDate,
  isFutureDate,
  isPastDate,
  isInRange,
  isValidFile,
  isValidSlug,
  isValidSEOTitle,
  isValidMetaDescription,
  isValidKeywords,
  isValidCurrency,
  validateForm
};