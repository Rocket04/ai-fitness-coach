import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import OnboardingWizard from '../../ui/components/OnboardingWizard';

// Mock react-i18next if used by sub-components
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe('OnboardingWizard', () => {
  const onComplete = vi.fn();
  const onClose = vi.fn();

  beforeEach(() => {
    onComplete.mockClear();
    onClose.mockClear();
  });

  const renderWizard = (props = {}) =>
    render(<OnboardingWizard isOpen onComplete={onComplete} onClose={onClose} {...props} />);

  it('does not render when isOpen is false', () => {
    render(<OnboardingWizard isOpen={false} onComplete={onComplete} onClose={onClose} />);
    expect(screen.queryByText('Твой умный тренер готов к работе')).not.toBeInTheDocument();
  });

  it('renders the VALUE step first', () => {
    renderWizard();
    expect(screen.getByText('Твой умный тренер готов к работе')).toBeInTheDocument();
  });

  it('advances to GOAL step when VALUE CTA is clicked', () => {
    renderWizard();
    fireEvent.click(screen.getByRole('button', { name: 'Начать первую тренировку' }));
    expect(screen.getByText('Выбери свою цель')).toBeInTheDocument();
  });

  it('navigates from GOAL step to SPORTS step', () => {
    renderWizard();
    fireEvent.click(screen.getByRole('button', { name: 'Начать первую тренировку' }));
    // select a goal
    fireEvent.click(screen.getByRole('button', { name: /Стать сильнее/i }));
    // select a training day
    fireEvent.click(screen.getAllByRole('button', { name: 'Пн' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }));
    expect(screen.getByText('Твои виды спорта')).toBeInTheDocument();
  });

  it('navigates back from SPORTS step to GOAL step', () => {
    renderWizard();
    fireEvent.click(screen.getByRole('button', { name: 'Начать первую тренировку' }));
    fireEvent.click(screen.getByRole('button', { name: /Стать сильнее/i }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Пн' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }));
    // back to goal
    fireEvent.click(screen.getByRole('button', { name: '←' }));
    expect(screen.getByText('Выбери свою цель')).toBeInTheDocument();
  });

  it('toggles sport selection in SPORTS step', () => {
    renderWizard();
    fireEvent.click(screen.getByRole('button', { name: 'Начать первую тренировку' }));
    fireEvent.click(screen.getByRole('button', { name: /Стать сильнее/i }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Пн' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }));

    // Running checkbox
    fireEvent.click(screen.getByRole('checkbox', { name: /Running/i }));
    expect(screen.getByRole('checkbox', { name: /Running/i })).toBeChecked();

    // toggle off
    fireEvent.click(screen.getByRole('checkbox', { name: /Running/i }));
    expect(screen.getByRole('checkbox', { name: /Running/i })).not.toBeChecked();
  });

  it('blocks proceeding in SPORTS step until at least one sport is selected', () => {
    renderWizard();
    fireEvent.click(screen.getByRole('button', { name: 'Начать первую тренировку' }));
    fireEvent.click(screen.getByRole('button', { name: /Стать сильнее/i }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Пн' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }));

    // advance is disabled
    const nextBtn = screen.getByRole('button', { name: 'Далее →' });
    expect(nextBtn).toHaveAttribute('disabled');
  });

  it('advances from SPORTS to GADGETS after selecting a sport', () => {
    renderWizard();
    fireEvent.click(screen.getByRole('button', { name: 'Начать первую тренировку' }));
    fireEvent.click(screen.getByRole('button', { name: /Стать сильнее/i }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Пн' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }));

    // select Running
    fireEvent.click(screen.getByRole('checkbox', { name: /Running/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }));

    expect(screen.getByText('Твои устройства')).toBeInTheDocument();
  });

  it('navigates back from GADGETS to SPORTS step', () => {
    renderWizard();
    fireEvent.click(screen.getByRole('button', { name: 'Начать первую тренировку' }));
    fireEvent.click(screen.getByRole('button', { name: /Стать сильнее/i }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Пн' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Running/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }));

    fireEvent.click(screen.getByRole('button', { name: '←' }));
    expect(screen.getByText('Твои виды спорта')).toBeInTheDocument();
  });

  it('completes wizard and passes selectedSports to onComplete', () => {
    renderWizard();
    // Step 1 → VALUE
    fireEvent.click(screen.getByRole('button', { name: 'Начать первую тренировку' }));
    // Step 2 → GOAL
    fireEvent.click(screen.getByRole('button', { name: /Стать сильнее/i }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Пн' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }));
    // Step 3 → SPORTS
    fireEvent.click(screen.getByRole('checkbox', { name: /Running/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }));
    // Step 4 → GADGETS
    fireEvent.click(screen.getByRole('button', { name: /Только ручной ввод/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }));
    // Step 5 → RECOVERY
    fireEvent.click(screen.getByRole('button', { name: /Перейти к тренировке/i }));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        selectedSports: ['Running'],
        selectedGoal: 'strength',
        apreProtocol: 'APRE_3',
      })
    );
  });

  it('renders 5 step indicators', () => {
    renderWizard();
    // All indicators share the same role-less div class — count them
    const steps = document.querySelectorAll('.onboarding-step');
    expect(steps.length).toBe(5);
  });
});
