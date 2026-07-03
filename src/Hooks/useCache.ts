// src/hooks/useCache.ts
import { useState, useEffect } from 'react';

interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiresIn: number; // milliseconds
}

interface UseCacheReturn<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  setCache: (key: string, data: T, expiresIn?: number) => void;
  getCache: (key: string) => T | null;
  clearCache: (key?: string) => void;
  refresh: () => void;
}

export default function useCache<T>(
  cacheKey: string,
  fetchData: () => Promise<T>,
  options: {
    expiresIn?: number; // Cache expiration in milliseconds (default: 5 minutes)
    enabled?: boolean; // Whether to fetch data
  } = {}
): UseCacheReturn<T> {
  const { expiresIn = 5 * 60 * 1000, enabled = true } = options;
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get item from localStorage cache
  const getFromCache = (key: string): T | null => {
    try {
      const item = localStorage.getItem(`seo_cache_${key}`);
      if (!item) return null;

      const cacheItem: CacheItem<T> = JSON.parse(item);
      const now = Date.now();

      // Check if cache expired
      if (now - cacheItem.timestamp > cacheItem.expiresIn) {
        localStorage.removeItem(`seo_cache_${key}`);
        return null;
      }

      return cacheItem.data;
    } catch (err) {
      console.error('Cache read error:', err);
      return null;
    }
  };

  // Set item in localStorage cache
  const setToCache = (key: string, data: T, customExpiresIn?: number) => {
    try {
      const cacheItem: CacheItem<T> = {
        data,
        timestamp: Date.now(),
        expiresIn: customExpiresIn || expiresIn
      };
      localStorage.setItem(`seo_cache_${key}`, JSON.stringify(cacheItem));
    } catch (err) {
      console.error('Cache write error:', err);
    }
  };

  // Clear cache
  const clearCache = (key?: string) => {
    try {
      if (key) {
        localStorage.removeItem(`seo_cache_${key}`);
      } else {
        // Clear all cache items
        Object.keys(localStorage).forEach(k => {
          if (k.startsWith('seo_cache_')) {
            localStorage.removeItem(k);
          }
        });
      }
    } catch (err) {
      console.error('Cache clear error:', err);
    }
  };

  // Fetch data with caching
  const fetchWithCache = async () => {
    if (!enabled) return;

    setLoading(true);
    setError(null);

    try {
      // Try to get from cache first
      const cachedData = getFromCache(cacheKey);
      if (cachedData) {
        setData(cachedData);
        setLoading(false);
        return;
      }

      // Fetch fresh data
      const freshData = await fetchData();
      
      // Update state
      setData(freshData);
      
      // Cache the data
      setToCache(cacheKey, freshData);
      
    } catch (err: any) {
      setError(err.message || 'Failed to fetch data');
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Manual refresh
  const refresh = () => {
    clearCache(cacheKey);
    fetchWithCache();
  };

  // Initial fetch
  useEffect(() => {
    fetchWithCache();
  }, [cacheKey, enabled]);

  return {
    data,
    loading,
    error,
    setCache: (key: string, data: T, customExpiresIn?: number) => 
      setToCache(key, data, customExpiresIn),
    getCache: getFromCache,
    clearCache,
    refresh
  };
}

// Usage example:
/*
export function Dashboard() {
  const { data, loading, error, refresh } = useCache(
    'seo_analysis',
    async () => {
      const response = await fetch('/api/seo-analysis');
      return response.json();
    },
    { expiresIn: 300000 } // 5 minutes
  );

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <h1>SEO Score: {data?.score}</h1>
      <button onClick={refresh}>Refresh</button>
    </div>
  );
}
*/