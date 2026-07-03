// src/hooks/useFeatureFlags.ts
import { useState } from 'react';

export default function useFeatureFlags() {
  const [flags, setFlags] = useState({
    showAdvancedAnalytics: true,
    enableAIRecommendations: true,
    allowTeamCollaboration: false,
    showBetaFeatures: false,
  });

  const toggleFlag = (flagName: string) => {
    setFlags(prev => ({
      ...prev,
      [flagName]: !prev[flagName as keyof typeof prev]
    }));
  };

  return { flags, toggleFlag };
}