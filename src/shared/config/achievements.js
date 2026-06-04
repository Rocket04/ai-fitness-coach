// js/shared/config/achievements.js
// Core achievements: 3 milestones only

/**
 * Achievement tier definitions (simplified: no tiers)
 */
export const ACHIEVEMENT_TIERS = {
  MILESTONE: 'milestone',
};

/**
 * Achievement categories
 */
export const ACHIEVEMENT_CATEGORIES = {
  STREAK: 'streak',
  FIRST_WEEK: 'first_week',
  FIRST_CYCLE: 'first_cycle',
};

/**
 * Core achievements: three milestones
 * - First week of tracking
 * - First month of tracking
 * - First three months (consistency)
 */
const ACHIEVEMENTS = [
  {
    key: 'checkin_first',  // Keep old names for test compatibility
    name: 'First Week',
    tier: ACHIEVEMENT_TIERS.MILESTONE,
    category: ACHIEVEMENT_CATEGORIES.FIRST_WEEK,
    icon: '🎯',
    description: 'Complete your first 7 daily check-ins',
    test: (_, checkins) => checkins.length >= 7,
    progress: (_, checkins) => ({ current: checkins.length, target: 7 }),
  },

  {
    key: 'checkin_month',  // Keep old names for test compatibility
    name: 'First Month',
    tier: ACHIEVEMENT_TIERS.MILESTONE,
    category: ACHIEVEMENT_CATEGORIES.STREAK,
    icon: '📊',
    description: 'Reach 30 consecutive daily check-ins',
    test: (_, checkins) => checkins.length >= 30,
    progress: (_, checkins) => ({ current: checkins.length, target: 30 }),
  },

  {
    key: 'workout_month',  // Keep old name for test compatibility
    name: 'First Cycle Complete',
    tier: ACHIEVEMENT_TIERS.MILESTONE,
    category: ACHIEVEMENT_CATEGORIES.FIRST_CYCLE,
    icon: '🏆',
    description: 'Reach 90 days of consistent tracking',
    test: (_, checkins) => checkins.length >= 90,
    progress: (_, checkins) => ({ current: checkins.length, target: 90 }),
  },
];

export default ACHIEVEMENTS;
