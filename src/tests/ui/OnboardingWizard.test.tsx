// js/tests/ui/OnboardingWizard.test.tsx
// TDD: OnboardingWizard — single-screen onboarding flow
// All sections visible at once, sensible defaults, single CTA

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

// Mock constants
vi.mock('../../shared/config/constants.js', () => ({
  DAYS: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  DAYS_TO_DOW: [1, 2, 3, 4, 5, 6, 0],
  SPORT_CATEGORIES: [
    { key: 'cardio', label: 'Кардио', emoji: '🏃', sports: [
      { key: 'running', label: 'Бег' },
      { key: 'cycling', label: 'Велосипед' },
    ]},
    { key: 'strength', label: 'Силовые', emoji: '💪', sports: [
      { key: 'strength_gym', label: 'Тренажёрный зал' },
    ]},
  ],
  GADGETS: [
    { key: 'manual', label: 'Ручной ввод', desc: 'Без устройств', tier: 'light', exclusive: true },
    { key: 'smart_watch', label: 'Смарт-часы', desc: 'ЧСС покоя', tier: 'medium' },
    { key: 'hrv_monitor', label: 'HRV-монитор', desc: 'HRV', tier: 'full' },
  ],
  deriveTierFromGadgets: (gadgets: string[]) => {
    if (gadgets.includes('manual')) return 'light';
    if (gadgets.includes('hrv_monitor')) return 'full';
    if (gadgets.includes('smart_watch')) return 'medium';
    return 'light';
  },
}));

// Mock lucide-react
vi.mock('lucide-react', () => ({
  Dumbbell: () => React.createElement('svg', { 'data-testid': 'dumbbell-icon' }),
  Zap: () => React.createElement('svg', { 'data-testid': 'zap-icon' }),
  Flame: () => React.createElement('svg', { 'data-testid': 'flame-icon' }),
  Check: () => React.createElement('svg', { 'data-testid': 'check-icon' }),
  Rocket: () => React.createElement('svg', { 'data-testid': 'rocket-icon' }),
  X: () => React.createElement('svg', { 'data-testid': 'close-icon' }),
  ChevronDown: () => React.createElement('svg', { 'data-testid': 'chevron-down-icon' }),
  ChevronUp: () => React.createElement('svg', { 'data-testid': 'chevron-up-icon' }),
}));

let OnboardingWizard: any;

beforeEach(async () => {
  vi.clearAllMocks();
  const mod = await import('../../ui/components/OnboardingWizard.jsx');
  OnboardingWizard = mod.default;
});

describe('OnboardingWizard — single-screen onboarding flow', () => {
  it('shows headline and all sections when opened', () => {
    render(React.createElement(OnboardingWizard, { isOpen: true, onComplete: vi.fn() }));

    expect(screen.getByText('Твой умный тренер')).toBeInTheDocument();
    expect(screen.getByTestId('onboarding-goal-section')).toBeInTheDocument();
    expect(screen.getByText('Дни тренировок')).toBeInTheDocument();
    expect(screen.getByText('Начать тренировку')).toBeInTheDocument();
    expect(screen.getByText(/Recovery Score/)).toBeInTheDocument();
  });

  it('does not render anything when isOpen is false', () => {
    const { container } = render(React.createElement(OnboardingWizard, { isOpen: false, onComplete: vi.fn() }));
    expect(container.innerHTML).toBe('');
  });

  it('shows a close button when onClose is provided', () => {
    const onClose = vi.fn();
    render(React.createElement(OnboardingWizard, { isOpen: true, onComplete: vi.fn(), onClose }));
    const closeBtn = screen.getByLabelText(/закрыть/i);
    expect(closeBtn).toBeInTheDocument();
  });

  it('allows selecting a goal by clicking its card', async () => {
    render(React.createElement(OnboardingWizard, { isOpen: true, onComplete: vi.fn() }));

    // "Набрать форму" is default; click "Стать сильнее"
    await userEvent.click(screen.getByText('Стать сильнее'));
    const goalCards = screen.getAllByTestId('goal-option');
    // The "Стать сильнее" card should have the selected style
    expect(goalCards[0].className).toContain('onboarding-goal-card--selected');
  });

  it('toggles training days on click', async () => {
    render(React.createElement(OnboardingWizard, { isOpen: true, onComplete: vi.fn() }));

    const dayChips = screen.getAllByTestId('training-days-toggle');
    // Пн = index 0, default is in [1,3,5]
    // Click Вт (index 1) to add it
    await userEvent.click(dayChips[1]);
    // Click Вт again to remove it
    await userEvent.click(dayChips[1]);
  });

  it('shows sports section content by default', () => {
    render(React.createElement(OnboardingWizard, { isOpen: true, onComplete: vi.fn() }));

    expect(screen.getByTestId('onboarding-sports-content')).toBeInTheDocument();
    expect(screen.getByText('Бег')).toBeInTheDocument();
    expect(screen.getByText('Велосипед')).toBeInTheDocument();
  });

  it('toggles sports section visibility', async () => {
    render(React.createElement(OnboardingWizard, { isOpen: true, onComplete: vi.fn() }));

    // Sports is visible by default
    expect(screen.getByTestId('onboarding-sports-content')).toBeInTheDocument();

    // Click toggle to collapse
    await userEvent.click(screen.getByTestId('sports-toggle'));
    expect(screen.queryByTestId('onboarding-sports-content')).not.toBeInTheDocument();

    // Click toggle to expand again
    await userEvent.click(screen.getByTestId('sports-toggle'));
    expect(screen.getByTestId('onboarding-sports-content')).toBeInTheDocument();
  });

  it('shows gadgets section with tier recommendation when expanded', async () => {
    render(React.createElement(OnboardingWizard, { isOpen: true, onComplete: vi.fn() }));

    // Gadgets is collapsed by default
    expect(screen.queryByTestId('onboarding-gadgets-content')).not.toBeInTheDocument();

    // Expand gadgets
    await userEvent.click(screen.getByTestId('gadgets-toggle'));
    expect(screen.getByTestId('onboarding-gadgets-content')).toBeInTheDocument();
    expect(screen.getByText(/Уровень чек-ина/)).toBeInTheDocument();
  });

  it('recommends light tier when user selects manual input gadget', async () => {
    render(React.createElement(OnboardingWizard, { isOpen: true, onComplete: vi.fn() }));

    // Expand gadgets
    await userEvent.click(screen.getByTestId('gadgets-toggle'));
    // Select manual (exclusive — deselects others)
    await userEvent.click(screen.getByText('Ручной ввод'));

    expect(screen.getByText(/лёгкий/i)).toBeInTheDocument();
  });

  it('calls onComplete with correct data when finishing onboarding', async () => {
    const onComplete = vi.fn();
    render(React.createElement(OnboardingWizard, { isOpen: true, onComplete }));

    // Defaults: goal=fitness, days=[1,3,5], sports=[calisthenics,running,walking,stretching], gadgets=[]
    // Change goal to strength
    await userEvent.click(screen.getByText('Стать сильнее'));
    // Add training days Вт and Чт
    await userEvent.click(screen.getByText('Вт'));
    await userEvent.click(screen.getByText('Чт'));
    // Expand gadgets and select smart_watch
    await userEvent.click(screen.getByTestId('gadgets-toggle'));
    await userEvent.click(screen.getByText('Смарт-часы'));

    // Finish
    await userEvent.click(screen.getByTestId('onboarding-complete'));

    expect(onComplete).toHaveBeenCalledOnce();
    const payload = onComplete.mock.calls[0][0];
    expect(payload.trainDays).toEqual([1, 2, 3, 4, 5]);  // [1,3,5] + 2 + 4
    expect(payload.selectedGoal).toBe('strength');
    expect(payload.apreProtocol).toBe('APRE_3');
    expect(payload.selectedSports).toEqual(['calisthenics', 'running', 'walking', 'stretching']);
    expect(payload.selectedGadgets).toEqual(['smart_watch']);
    expect(payload.checkinTier).toBe('medium');
  });

  it('sets APRE_6 when fitness goal is selected (default)', async () => {
    const onComplete = vi.fn();
    render(React.createElement(OnboardingWizard, { isOpen: true, onComplete }));

    // Fitness is default — just click complete
    await userEvent.click(screen.getByTestId('onboarding-complete'));

    expect(onComplete).toHaveBeenCalledOnce();
    expect(onComplete.mock.calls[0][0].apreProtocol).toBe('APRE_6');
    expect(onComplete.mock.calls[0][0].selectedGoal).toBe('fitness');
  });
});
