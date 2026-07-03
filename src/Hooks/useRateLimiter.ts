// src/hooks/useRateLimiter.ts
import { useState, useCallback, useRef } from 'react';

interface RateLimiterOptions {
  maxRequests: number; // Maximum requests allowed
  timeWindow: number; // Time window in milliseconds
  onLimitReached?: () => void; // Callback when limit is reached
}

interface RateLimiterState {
  requests: number;
  resetTime: number;
  isLimited: boolean;
}

export default function useRateLimiter(options: RateLimiterOptions = {
  maxRequests: 10,
  timeWindow: 60000, // 1 minute
}) {
  const { maxRequests, timeWindow, onLimitReached } = options;
  
  // Store state in ref to avoid re-renders
  const stateRef = useRef<RateLimiterState>({
    requests: 0,
    resetTime: Date.now() + timeWindow,
    isLimited: false
  });

  const [isLimited, setIsLimited] = useState(false);

  // Check and reset if time window has passed
  const checkReset = useCallback(() => {
    const now = Date.now();
    if (now >= stateRef.current.resetTime) {
      stateRef.current = {
        requests: 0,
        resetTime: now + timeWindow,
        isLimited: false
      };
      setIsLimited(false);
    }
  }, [timeWindow]);

  // Make a request with rate limiting
  const makeRequest = useCallback(<T>(
    requestFn: () => Promise<T>,
    onSuccess?: (result: T) => void,
    onError?: (error: any) => void
  ): Promise<T | null> => {
    checkReset();

    if (stateRef.current.isLimited) {
      const retryAfter = Math.ceil((stateRef.current.resetTime - Date.now()) / 1000);
      console.warn(`Rate limit reached. Try again in ${retryAfter} seconds.`);
      onLimitReached?.();
      return Promise.reject(new Error(`Rate limit exceeded. Try again in ${retryAfter} seconds.`));
    }

    stateRef.current.requests += 1;

    if (stateRef.current.requests > maxRequests) {
      stateRef.current.isLimited = true;
      setIsLimited(true);
      onLimitReached?.();
      return Promise.reject(new Error('Rate limit exceeded'));
    }

    return requestFn()
      .then(result => {
        onSuccess?.(result);
        return result;
      })
      .catch(error => {
        onError?.(error);
        throw error;
      });
  }, [maxRequests, onLimitReached, checkReset]);

  // Get current rate limit status
  const getStatus = useCallback(() => {
    checkReset();
    return {
      requestsUsed: stateRef.current.requests,
      requestsRemaining: maxRequests - stateRef.current.requests,
      resetTime: stateRef.current.resetTime,
      isLimited: stateRef.current.isLimited,
      timeUntilReset: Math.max(0, stateRef.current.resetTime - Date.now())
    };
  }, [maxRequests, checkReset]);

  // Manually reset the rate limiter
  const reset = useCallback(() => {
    stateRef.current = {
      requests: 0,
      resetTime: Date.now() + timeWindow,
      isLimited: false
    };
    setIsLimited(false);
  }, [timeWindow]);

  // Clear all requests (emergency reset)
  const clear = useCallback(() => {
    stateRef.current = {
      requests: 0,
      resetTime: Date.now() + timeWindow,
      isLimited: false
    };
    setIsLimited(false);
  }, [timeWindow]);

  return {
    makeRequest,
    getStatus,
    reset,
    clear,
    isLimited,
    maxRequests,
    timeWindow
  };
}

// Usage example:
/*
export function APIConsumer() {
  const { makeRequest, getStatus, isLimited } = useRateLimiter({
    maxRequests: 5,
    timeWindow: 10000, // 10 seconds
    onLimitReached: () => {
      alert('Too many requests! Please wait.');
    }
  });

  const handleClick = async () => {
    try {
      const result = await makeRequest(
        () => fetch('/api/data').then(r => r.json()),
        (data) => console.log('Success:', data),
        (error) => console.error('Error:', error)
      );
      console.log('Request successful:', result);
    } catch (error) {
      console.error('Request failed:', error);
    }
  };

  const status = getStatus();

  return (
    <div>
      <button onClick={handleClick} disabled={isLimited}>
        Make Request
      </button>
      <p>Requests: {status.requestsUsed}/{status.maxRequests}</p>
      <p>Reset in: {Math.ceil(status.timeUntilReset / 1000)}s</p>
      {isLimited && <p style={{ color: 'red' }}>Rate limited!</p>}
    </div>
  );
}
*/