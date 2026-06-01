import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';

let mockAchievements: any[] = [];
let mockFn: any;

vi.mock('../../store/index.js', () => ({
  useAppStore: () => ({
    sessions: [],
    checkins: [],
    trainDays: [1, 2, 3, 4, 5, 6],
    startDate: '2026-01-01',
  }),
}));

vi.mock('../../domains/achievements/achievements.js', () => ({
  getAchievementStatus: () => Promise.resolve(mockAchievements),
  groupByCategory: (achievements: any[]) => {
    const groups: Record<string, any[]> = {};
    for (const a of achievements) {
      const cat = a.category || 'other';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(a);
    }
    return groups;
  },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => {
    const map: Record<string, string> = {
      'achievements.title': 'Achievements',
      'achievements.back': 'Back',
      'achievements.unlocked': 'unlocked',
      'achievements.all': 'All',
      'achievements.loading': 'Loading...',
      'achievements.earnedAt': 'Earned:',
      'achievements.locked': 'Locked',
      'achievements.tier.bronze': 'Bronze',
      'achievements.tier.silver': 'Silver',
      'achievements.tier.gold': 'Gold',
      'achievements.category.checkin': 'Check-ins',
      'achievements.category.workout': 'Workouts',
      'achievements.category.streak': 'Streaks',
      'achievements.category.recovery': 'Recovery',
      'achievements.category.test': 'Tests',
      'achievements.category.consistency': 'Consistency',
      'achievements.empty': 'No achievements yet',
    };
    return map[key] || key;
  }}),
}));

beforeEach(() => {
  mockFn = vi.fn();
  mockAchievements = [];
});

describe('AchievementsPage', () => {
  it('renders loading state initially', async () => {
    const AchievementsPage = (await import('../../ui/pages/AchievementsPage.jsx')).default;
    render(React.createElement(AchievementsPage, { onBack: mockFn }));
    expect(screen.getByText('Loading...')).toBeTruthy();
  });

  it('renders title and back button', async () => {
    const AchievementsPage = (await import('../../ui/pages/AchievementsPage.jsx')).default;
    render(React.createElement(AchievementsPage, { onBack: mockFn }));
    await waitFor(() => expect(screen.getByText('Achievements')).toBeTruthy());
    expect(screen.getByText('Back')).toBeTruthy();
  });

  it('shows unlocked count', async () => {
    mockAchievements = [
      { key: 'a', name: 'A', tier: 'bronze', category: 'workout', earnedAt: Date.now(), progress: null },
      { key: 'b', name: 'B', tier: 'silver', category: 'checkin', earnedAt: undefined, progress: null },
    ];
    const AchievementsPage = (await import('../../ui/pages/AchievementsPage.jsx')).default;
    render(React.createElement(AchievementsPage, { onBack: mockFn }));
    await waitFor(() => {
      expect(screen.getByText('1')).toBeTruthy();
      expect(screen.getByText('/ 2 unlocked')).toBeTruthy();
    });
  });

  it('renders unlocked achievements with earned date', async () => {
    mockAchievements = [
      { key: 'test_1', name: 'First Test', tier: 'bronze', category: 'test', icon: '🏆', description: 'First!', earnedAt: Date.now() - 86400000, progress: null },
    ];
    const AchievementsPage = (await import('../../ui/pages/AchievementsPage.jsx')).default;
    render(React.createElement(AchievementsPage, { onBack: mockFn }));
    await waitFor(() => expect(screen.getByText('First Test')).toBeTruthy());
  });

  it('renders locked achievements with progress bar', async () => {
    mockAchievements = [
      { key: 'locked_1', name: 'Locked One', tier: 'bronze', category: 'workout', icon: '🔒', description: 'Not yet', earnedAt: undefined, progress: { current: 3, target: 10 } },
    ];
    const AchievementsPage = (await import('../../ui/pages/AchievementsPage.jsx')).default;
    render(React.createElement(AchievementsPage, { onBack: mockFn }));
    await waitFor(() => {
      expect(screen.getByText('Locked One')).toBeTruthy();
      expect(screen.getByText('3/10')).toBeTruthy();
    });
  });

  it('shows empty state when no achievements', async () => {
    const AchievementsPage = (await import('../../ui/pages/AchievementsPage.jsx')).default;
    render(React.createElement(AchievementsPage, { onBack: mockFn }));
    await waitFor(() => expect(screen.getByText('No achievements yet')).toBeTruthy());
  });

  it('calls onBack when back button clicked', async () => {
    const AchievementsPage = (await import('../../ui/pages/AchievementsPage.jsx')).default;
    render(React.createElement(AchievementsPage, { onBack: mockFn }));
    await waitFor(() => screen.getByText('Back'));
    screen.getByText('Back').click();
    expect(mockFn).toHaveBeenCalledOnce();
  });
});
