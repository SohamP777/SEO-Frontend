// src/hooks/usePerformance.ts
import { useState, useEffect } from 'react';

interface PerformanceData {
  score: number;
  issues: number;
  recommendations: string[];
  loading: boolean;
}

export default function usePerformance() {
  const [performance, setPerformance] = useState<PerformanceData>({
    score: 85,
    issues: 24,
    recommendations: [
      'Improve page load speed',
      'Optimize images',
      'Fix broken links'
    ],
    loading: false
  });

  const refreshData = async () => {
    setPerformance(prev => ({ ...prev, loading: true }));
    
    // Simulate API call
    setTimeout(() => {
      setPerformance({
        score: Math.floor(Math.random() * 20) + 80, // 80-100
        issues: Math.floor(Math.random() * 10) + 20, // 20-30
        recommendations: [
          'Improve page load speed',
          'Optimize images',
          'Fix broken links',
          'Add meta descriptions'
        ],
        loading: false
      });
    }, 1000);
  };

  useEffect(() => {
    refreshData();
  }, []);

  return { performance, refreshData };
}