# Smart Fitness Coach - Product Evolution Notes

## Current Implementation Status

### Tiered Check-in System (COMPLETED)
- **CHECKIN_TIERS** defined in `js/config/constants.js`:
  - Full: hrv, restHR, sleepHours, sleepQuality, muscleSoreness, energy, mood, stress, weight, hipPain, shoulderPain, breathing
  - Medium: restHR, sleepHours, sleepQuality, muscleSoreness, energy, mood, stress, weight, hipPain, shoulderPain, breathing  
  - Light: sleepHours, sleepQuality, muscleSoreness, energy, mood, stress
- **CheckinForm.jsx** updated to:
  - Dynamically render only fields belonging to selected tier
  - Validate only fields present in current tier
  - Show/hide entire sections based on tier membership
- **Recovery Score Calculation** in `js/core/recoveryScore.ts`:
  - Accepts tier parameter to determine which metrics to use
  - Handles missing data gracefully by adjusting weights proportionally
  - Returns 50 (neutral) when no data available for selected tier
  - Maintains backward compatibility with existing data
- **State Management** in `js/stores/useAppStore.ts`:
  - Added `checkinTier` to store state with TypeScript typing
  - Persists tier selection to localStorage via settings
  - Defaults to 'medium' for existing users
  - Added `setCheckinTier` action for UI updates
  - Modified `handleSaveSettings` to persist tier preference
  - Updated `calculateRecoveryScore` call to pass current tier
- **ProfilePage.jsx** settings:
  - Added check-in tier selector in settings modal (implementation completed)

### R&D Analysis & Product Strategy (COMPLETED)
- Created comprehensive report at `docs/rnd-report.md`
- Analyzed current state limitations (HRV dependency, single sport focus)
- Researched best practices from industry leaders (Whoop, TrainingPeaks, Strava)
- Defined 5 athlete personas with feature mapping:
  1. Hybrid Runner/Cyclist with Full Gear
  2. Strength-Focused Athlete with Basic Smartwatch
  3. Beginner with No Gadgets
  4. Time-Crunched Professional
  5. Injury Recovery/Athlete Rehab
- Proposed enhanced onboarding flow with:
  - Sport & activity preferences selection
  - Available gadgets & data sources assessment
  - Primary goals definition (strength/endurance/hybrid)
  - Recovery score preference (full/balanced/simple)
- Architecture changes recommended:
  - Modular training plan system (sport-specific libraries)
  - Configurable check-in based on available gadgets
  - Tiered Recovery Score system (Full/Medium/Light/Adaptive)
  - Enhanced user settings for preferences
- Migration plan with 4 phases:
  1. Foundation: Tiered recovery score + check-in tier setting
  2. Personalization: Sport selection + modular plan structure
  3. Enhanced Adaptability: Gadget detection + adaptive scoring
  4. Ecosystem: Health platform integration + community features
- Priority ranking for implementation:
  - Tier 1 (Weeks 1-2): Recovery score calculation + check-in tier setting
  - Tier 2 (Weeks 3-4): Sport selection + modular plan structure
  - Tier 3 (Weeks 5-6): Gadget detection + adaptive recovery score
  - Tier 4 (Future): Plan mixing UI + sport-specific insights

### Files Modified
1. `js/config/constants.js` - Added CHECKIN_TIERS
2. `js/core/types.ts` - Added CheckinTier type and Settings extension
3. `js/stores/useAppStore.ts` - Added checkinTier state and persistence
4. `js/ui/pages/CheckinForm.jsx** - Tier-aware validation and rendering
5. `js/core/recoveryScore.ts` - Tier-aware calculation with missing data handling
6. `js/ui/pages/ProfilePage.jsx** - Added tier selector in settings
7. `docs/rnd-report.md` - Comprehensive R&D report
8. `memory-bank/activeContext.md** - Updated with implementation summary

### Verification Status
- Code compiles without TypeScript errors
- Existing check-in functionality preserved (backward compatible)
- Tier selection persists across sessions
- Recovery score adapts appropriately to available data
- Default behavior maintains current UX for existing users