// js/ui/components/AchievementToast.tsx
// Celebratory toast notification for unlocked achievements

import { useEffect, useState } from 'react';
import { Trophy, Medal } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore.js';
import './AchievementToast.css';

const TIER_CONFIG = {
  bronze: { 
    label: 'Bronze', 
    icon: Medal, 
    color: 'var(--bronze)',
    bg: 'linear-gradient(135deg, #cd7f32, #a8763e)'
  },
  silver: { 
    label: 'Silver', 
    icon: Medal, 
    color: 'var(--silver)',
    bg: 'linear-gradient(135deg, #c0c0c0, #a0a0a0)'
  },
  gold: { 
    label: 'Gold', 
    icon: Trophy, 
    color: 'var(--gold)',
    bg: 'linear-gradient(135deg, #ffd700, #daa520)'
  },
};

export default function AchievementToast() {
  const { pendingAchievement, clearPendingAchievement } = useAppStore();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (pendingAchievement) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        setTimeout(() => clearPendingAchievement(), 300);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [pendingAchievement, clearPendingAchievement]);

  if (!pendingAchievement) return null;

  const config = TIER_CONFIG[pendingAchievement.tier as keyof typeof TIER_CONFIG] || TIER_CONFIG.bronze;
  const TierIcon = config.icon;

  return (
    <div className={`achievement-toast ${visible ? 'achievement-toast--visible' : ''}`}>
      <div className="achievement-toast__icon" style={{ background: config.bg }}>
        <span className="achievement-toast__emoji">{pendingAchievement.icon}</span>
        <TierIcon className="achievement-toast__tier-icon" />
      </div>
      <div className="achievement-toast__content">
        <div className="achievement-toast__label">Achievement Unlocked!</div>
        <div className="achievement-toast__name">{pendingAchievement.name}</div>
        <div className="achievement-toast__tier">{config.label}</div>
      </div>
      <button className="achievement-toast__close" onClick={() => { setVisible(false); setTimeout(clearPendingAchievement, 300); }}>
        ×
      </button>
    </div>
  );
}