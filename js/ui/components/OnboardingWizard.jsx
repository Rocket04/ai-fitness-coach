// js/ui/components/OnboardingWizard.jsx
// Enhanced onboarding: Value → Goal → Gadgets → Recovery Score
// Focus: immediate action, minimal input, value-first

import React, { useState } from 'react';
import { Dumbbell, Zap, Flame, Check, Rocket, X, Smartphone, Watch, Heart, Wind, Activity } from 'lucide-react';
import { DAYS, DAYS_TO_DOW, CHECKIN_TIERS } from '../../config/constants.js';

const STEPS = {
  VALUE: 0,
  GOAL: 1,
  SPORTS: 2,
  GADGETS: 3,
  RECOVERY: 4,
};

/** GOAL OPTIONS with auto-selected APRE protocols */
const GOALS = [
  {
    key: 'strength',
    title: 'Стать сильнее',
    subtitle: 'Максимальная сила и мышечная масса',
    apreProtocol: 'APRE_3',
    icon: React.createElement(Dumbbell, { size: 20 }),
    color: '#ef4444',
  },
  {
    key: 'fitness',
    title: 'Набрать форму',
    subtitle: 'Сила + выносливость в балансе',
    apreProtocol: 'APRE_6',
    icon: React.createElement(Zap, { size: 20 }),
    color: '#f59e0b',
  },
  {
    key: 'fatloss',
    title: 'Похудеть и рельеф',
    subtitle: 'Жиросжигание и мышечный тонус',
    apreProtocol: 'APRE_10',
    icon: React.createElement(Flame, { size: 20 }),
    color: '#10b981',
  },
];

/** Available gadgets the user can select */
const GADGETS = [
  { key: 'hrvMonitor', label: 'HRV-монитор (пульсометр)', icon: React.createElement(Heart, { size: 20 }) },
  { key: 'smartwatch', label: 'Умные часы с трекингом сна', icon: React.createElement(Watch, { size: 20 }) },
  { key: 'chestStrap', label: 'Нагрудный пульсометр', icon: React.createElement(Activity, { size: 20 }) },
  { key: 'manual', label: 'Только ручной ввод', icon: React.createElement(Smartphone, { size: 20 }) },
];

/** Categorized sports for multi-select */
const SPORT_CATEGORIES = {
  Cardio: [
    { name: 'Running', icon: '🏃‍♂️' },
    { name: 'Walking', icon: '🚶‍♀️' },
    { name: 'Cycling', icon: '🚴‍♂️' },
    { name: 'Swimming', icon: '🏊‍♂️' },
    { name: 'Rowing', icon: '🚣‍♀️' },
    { name: 'Triathlon', icon: '🏊‍♂️🚴‍♂️🏃‍♂️' },
    { name: 'Skiing', icon: '⛷️' }
  ],
  Strength: [
    { name: 'Gym/Weights', icon: '🏋️‍♂️' },
    { name: 'Calisthenics', icon: '🤸‍♂️' },
    { name: 'CrossFit', icon: '🥊' },
    { name: 'HIIT', icon: '🔥' },
    { name: 'Pilates', icon: '🧘‍♀️' }
  ],
  Flexibility: [
    { name: 'Yoga', icon: '🧘‍♂️' },
    { name: 'Stretching', icon: '🤸‍♀️' },
    { name: 'Meditation', icon: '🧘‍♀️' }
  ],
  Team: [
    { name: 'Football', icon: '⚽' },
    { name: 'Basketball', icon: '🏀' },
    { name: 'Volleyball', icon: '🏐' }
  ],
  Combat: [
    { name: 'Boxing', icon: '🥊' },
    { name: 'MMA', icon: '🥋' },
    { name: 'Wrestling', icon: '🤼' },
    { name: 'Martial Arts', icon: '🥋' }
  ],
  Adventure: [
    { name: 'Hiking', icon: '🥾' },
    { name: 'Climbing', icon: '🧗‍♂️' },
    { name: 'Dance', icon: '💃' },
    { name: 'Surfing', icon: '🏄‍♂️' }
  ]
};

/**
 * Given the selected gadgets, determine the recommended check-in tier.
 * - HRV monitor → full
 * - Smartwatch or chest strap → medium (if no HRV)
 * - Manual only → light
 */
function deriveTierFromGadgets(gadgets) {
  if (gadgets.includes('hrvMonitor')) return 'full';
  if (gadgets.includes('smartwatch') || gadgets.includes('chestStrap')) return 'medium';
  if (gadgets.includes('manual') || gadgets.length === 0) return 'light';
  return 'medium';
}

function StepIndicator({ current, total }) {
  return React.createElement('div', { className: 'onboarding-steps' },
    Array.from({ length: total }, (_, i) =>
      React.createElement('div', {
        key: i,
        className: `onboarding-step${i === current ? ' onboarding-step--active' : ''}${i < current ? ' onboarding-step--completed' : ''}`,
      })
    )
  );
}

/** STEP 1: Value & Immediate Action */
function ValueStep({ onNext }) {
  return React.createElement('div', { className: 'onboarding-content onboarding-content--value', 'data-step': 'value' },
    React.createElement('h1', { className: 'onboarding-headline' },
      'Твой умный тренер готов к работе'
    ),
    React.createElement('p', { className: 'onboarding-tagline' },
      'Recovery Score • Авторегуляция APRE • Приватность'
    ),
    React.createElement('div', { className: 'onboarding-value-cta' },
      React.createElement('button', {
        className: 'btn btn-accent onboarding-btn--primary',
        onClick: onNext,
        'data-testid': 'value-next',
      }, 'Начать первую тренировку')
    )
  );
}

/** STEP 2: Goal Selection + Training Days */
function GoalStep({ selectedGoal, onSelectGoal, selectedDays, onToggleDay, onNext, onBack }) {
  const canProceed = selectedGoal && selectedDays.length > 0;

  return React.createElement('div', { className: 'onboarding-content onboarding-content--goal', 'data-step': 'goal' },
    React.createElement('h2', { className: 'onboarding-title' }, 'Выбери свою цель'),

    // Goal Cards
    React.createElement('div', { className: 'onboarding-goal-cards' },
      GOALS.map(goal =>
        React.createElement('button', {
          key: goal.key,
          className: `onboarding-goal-card${selectedGoal === goal.key ? ' onboarding-goal-card--selected' : ''}`,
          onClick: () => onSelectGoal(goal.key),
          style: { '--goal-color': goal.color },
        },
          React.createElement('span', { className: 'onboarding-goal-icon' }, goal.icon),
          React.createElement('span', { className: 'onboarding-goal-title' }, goal.title),
          React.createElement('span', { className: 'onboarding-goal-subtitle' }, goal.subtitle),
          selectedGoal === goal.key && React.createElement('span', { className: 'onboarding-goal-check' }, React.createElement(Check, { size: 20 }))
        )
      )
    ),

    // Training Days Chips
    React.createElement('div', { className: 'onboarding-days-section' },
      React.createElement('p', { className: 'onboarding-section-label' }, 'Дни тренировок'),
      React.createElement('div', { className: 'onboarding-days-chips' },
        DAYS.map((day, i) => {
          const dow = DAYS_TO_DOW[i];
          const isSelected = selectedDays.includes(dow);
          return React.createElement('button', {
            key: i,
            className: `onboarding-day-chip${isSelected ? ' onboarding-day-chip--selected' : ''}`,
            onClick: () => onToggleDay(dow),
            disabled: !isSelected && selectedDays.length >= 3,
          }, day);
        })
      ),
      React.createElement('p', { className: 'onboarding-hint' },
        selectedDays.length === 0
          ? 'Выбери хотя бы один день'
          : `Выбрано: ${selectedDays.length} из 3 дней`
      )
    ),

    // Actions
    React.createElement('div', { className: 'onboarding-actions' },
      React.createElement('button', {
        className: 'btn btn-outline',
        onClick: onBack,
        'data-testid': 'goal-back',
      }, '←'),
      React.createElement('button', {
        className: 'btn btn-accent',
        onClick: onNext,
        disabled: !canProceed,
        'data-testid': 'goal-next',
      }, 'Далее →')
    )
  );
}

/** STEP 3: Sport Selection with Categorized Multi-Select */
function SportSelectionStep({ selectedSports, onToggleSport, onNext, onBack }) {
  const canProceed = selectedSports.length > 0;

  return React.createElement('div', { className: 'onboarding-content onboarding-content--sports', 'data-step': 'sports' },
    React.createElement('h2', { className: 'onboarding-title' }, 'Твои виды спорта'),

    React.createElement('p', { className: 'onboarding-section-label' },
      'Выбери все виды спорта, в которых ты тренируешься'
    ),

    React.createElement('div', { className: 'onboarding-sport-categories' },
      Object.entries(SPORT_CATEGORIES).map(([cat, sports]) =>
        React.createElement('div', { key: cat, className: 'onboarding-sport-category' },
          React.createElement('h4', { className: 'onboarding-sport-category-title' }, cat),
          React.createElement('div', { className: 'onboarding-sport-options' },
            sports.map((sport) => {
              const isSelected = selectedSports.includes(sport.name);
              return React.createElement('label', {
                key: sport.name,
                className: `onboarding-sport-option${isSelected ? ' onboarding-sport-option--selected' : ''}`
              },
                React.createElement('input', {
                  type: 'checkbox',
                  name: sport.name,
                  checked: isSelected,
                  onChange: () => onToggleSport(sport.name)
                }),
                React.createElement('span', { className: 'onboarding-sport-icon' }, sport.icon),
                React.createElement('span', { className: 'onboarding-sport-name' }, sport.name)
              );
            })
          )
        )
      )
    ),

    React.createElement('div', { className: 'onboarding-actions' },
      React.createElement('button', {
        className: 'btn btn-outline',
        onClick: onBack,
        'data-testid': 'sports-back',
      }, '←'),
      React.createElement('button', {
        className: 'btn btn-accent',
        onClick: onNext,
        disabled: !canProceed,
        'data-testid': 'sports-next',
      }, 'Далее →')
    )
  );
}

/** STEP 4: Gadget Selection (NEW) — determines check-in tier */
function GadgetStep({ selectedGadgets, onToggleGadget, checkinTier, onSetTier, onNext, onBack }) {
  const canProceed = selectedGadgets.length > 0;

  return React.createElement('div', { className: 'onboarding-content onboarding-content--gadgets', 'data-step': 'gadgets' },
    React.createElement('h2', { className: 'onboarding-title' }, 'Твои устройства'),

    React.createElement('p', { className: 'onboarding-section-label' },
      'Что из этого у тебя есть? Это поможет настроить чек-ин под тебя.'
    ),

    // Gadget chips
    React.createElement('div', { className: 'onboarding-gadget-chips' },
      GADGETS.map(gadget => {
        const isSelected = selectedGadgets.includes(gadget.key);
        const isManual = gadget.key === 'manual';
        return React.createElement('button', {
          key: gadget.key,
          className: `onboarding-gadget-chip${isSelected ? ' onboarding-gadget-chip--selected' : ''}`,
          onClick: () => {
            // If selecting 'manual', deselect all others (mutually exclusive)
            if (gadget.key === 'manual') {
              onToggleGadget('manual', true);
            } else {
              // If manual was selected, deselect it first
              if (selectedGadgets.includes('manual')) {
                onToggleGadget('manual', false);
              }
              onToggleGadget(gadget.key);
            }
          },
          style: isManual ? { opacity: isSelected ? 1 : 0.7, borderStyle: isSelected ? 'solid' : 'dashed' } : undefined,
        },
          React.createElement('span', { className: 'onboarding-gadget-icon' }, gadget.icon),
          React.createElement('span', { className: 'onboarding-gadget-label' }, gadget.label),
          isSelected && React.createElement('span', { className: 'onboarding-gadget-check' }, React.createElement(Check, { size: 16 }))
        );
      })
    ),

    // Tier recommendation
    React.createElement('div', { className: 'onboarding-tier-recommendation' },
      React.createElement('p', { className: 'onboarding-section-label' }, 'Рекомендуемый уровень чек-ина'),
      React.createElement('div', { className: 'onboarding-tier-options' },
        Object.entries(CHECKIN_TIERS).map(([tier, config]) => {
          const isRecommended = tier === checkinTier;
          return React.createElement('button', {
            key: tier,
            className: `onboarding-tier-chip${isRecommended ? ' onboarding-tier-chip--selected' : ''}`,
            onClick: () => onSetTier(tier),
          },
            React.createElement('strong', null, config.label),
            React.createElement('span', { className: 'onboarding-tier-desc' }, config.description)
          );
        })
      )
    ),

    // Actions
    React.createElement('div', { className: 'onboarding-actions' },
      React.createElement('button', {
        className: 'btn btn-outline',
        onClick: onBack,
      }, '←'),
      React.createElement('button', {
        className: 'btn btn-accent',
        onClick: onNext,
        disabled: !canProceed,
      }, 'Далее →')
    )
  );
}

/** STEP 4: Recovery Score with Personal Ring */
function RecoveryStep({ onFinish, checkinTier }) {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const color = 'var(--accent)';
  const tierLabel = CHECKIN_TIERS[checkinTier]?.label || 'Средний';

  return React.createElement('div', { className: 'onboarding-content onboarding-content--recovery', 'data-step': 'recovery' },
    React.createElement('h2', { className: 'onboarding-title' }, 'Recovery Score'),

    // Tier summary
    React.createElement('div', { className: 'onboarding-tier-summary', style: { textAlign: 'center', marginBottom: '1rem', padding: '0.5rem', background: 'var(--surface2)', borderRadius: '8px' } },
      React.createElement('p', { style: { margin: 0, fontSize: 'var(--font-size-caption)' } },
        React.createElement('strong', null, `${tierLabel} чек-ин`),
        ' — данные вводятся в соответствии с твоими устройствами'
      )
    ),

    // Personal empty ring
    React.createElement('div', { className: 'onboarding-recovery-ring' },
      React.createElement('svg', { width: '140', height: '140', viewBox: '0 0 140 140' },
        React.createElement('circle', {
          cx: 70, cy: 70, r: radius,
          fill: 'none',
          stroke: 'var(--surface3)',
          strokeWidth: 6,
        }),
        React.createElement('circle', {
          cx: 70, cy: 70, r: radius,
          fill: 'none',
          stroke: color,
          strokeWidth: 6,
          strokeDasharray: circumference,
          strokeDashoffset: circumference,
        }),
        React.createElement('text', {
          x: 70, y: 65,
          textAnchor: 'middle',
          dominantBaseline: 'central',
          fill: 'var(--text2)',
          fontSize: '14',
          fontWeight: '600',
        }, '—'),
        React.createElement('text', {
          x: 70, y: 85,
          textAnchor: 'middle',
          dominantBaseline: 'central',
          fill: 'var(--text3)',
          fontSize: '10',
        }, 'Ваш показатель')
      )
    ),

    React.createElement('p', { className: 'onboarding-recovery-message' },
      'Мы будем анализировать твоё состояние и подсказывать, когда тренироваться, а когда восстанавливаться.',
      React.createElement('br'),
      React.createElement('strong', null, 'Вся магия будет здесь.')
    ),

    React.createElement('button', {
      className: 'btn btn-accent onboarding-btn--primary',
      onClick: onFinish,
    }, React.createElement(Rocket, { size: 20 }), ' Перейти к тренировке')
  );
}

/**
 * @param {{ isOpen: boolean, onComplete: (data: { trainDays: number[], selectedGoal: string, apreProtocol: string, checkinTier: string, selectedGadgets: string[] }) => void, onClose?: () => void }} props
 */
export default function OnboardingWizard({ isOpen, onComplete, onClose }) {
  const [step, setStep] = useState(STEPS.VALUE);
  const [trainDays, setTrainDays] = useState([1, 3, 5]);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [selectedSports, setSelectedSports] = useState([]);
  const [selectedGadgets, setSelectedGadgets] = useState([]);
  const [checkinTier, setCheckinTier] = useState('medium');

  if (!isOpen) return null;

  const handleToggleDay = (dow) => {
    setTrainDays(prev => {
      const isSelected = prev.includes(dow);
      if (isSelected) {
        return prev.filter(d => d !== dow).sort((a, b) => a - b);
      }
      if (prev.length >= 3) return prev;
      return [...prev, dow].sort((a, b) => a - b);
    });
  };

  const handleSelectGoal = (goalKey) => {
    setSelectedGoal(goalKey);
  };

  const handleToggleGadget = (gadgetKey, exclusive = false) => {
    setSelectedGadgets(prev => {
      let newGadgets;
      if (exclusive) {
        // If selecting manual, replace all other selections
        newGadgets = [gadgetKey];
      } else {
        const isSelected = prev.includes(gadgetKey);
        newGadgets = isSelected
          ? prev.filter(g => g !== gadgetKey)
          : [...prev, gadgetKey];
      }
      // Auto-derive tier from gadgets
      const derivedTier = deriveTierFromGadgets(newGadgets);
      setCheckinTier(derivedTier);
      return newGadgets;
    });
  };

  const handleSetTier = (tier) => {
    setCheckinTier(tier);
  };

  const handleToggleSport = (sportName) => {
    setSelectedSports(prev =>
      prev.includes(sportName) ? prev.filter(s => s !== sportName) : [...prev, sportName]
    );
  };

  const handleFinish = () => {
    const goal = GOALS.find(g => g.key === selectedGoal);
    onComplete({
      trainDays,
      selectedGoal: selectedGoal || 'fitness',
      apreProtocol: goal?.apreProtocol || 'APRE_6',
      checkinTier,
      selectedGadgets,
      selectedSports,
    });
  };

  const totalSteps = 5;

  return React.createElement('div', { className: 'onboarding-overlay', onClick: onClose },
    React.createElement('div', { className: 'onboarding-modal', onClick: e => e.stopPropagation() },
      onClose && React.createElement('button', {
        className: 'onboarding-close',
        onClick: onClose,
        'aria-label': 'Close',
      }, React.createElement(X, { size: 20 })),
      React.createElement(StepIndicator, { current: step, total: totalSteps }),

      step === STEPS.VALUE && React.createElement(ValueStep, {
        onNext: () => setStep(STEPS.GOAL),
      }),

      step === STEPS.GOAL && React.createElement(GoalStep, {
        selectedGoal,
        onSelectGoal: handleSelectGoal,
        selectedDays: trainDays,
        onToggleDay: handleToggleDay,
        onNext: () => setStep(STEPS.SPORTS),
        onBack: () => setStep(STEPS.VALUE),
      }),

      step === STEPS.SPORTS && React.createElement(SportSelectionStep, {
        selectedSports,
        onToggleSport: handleToggleSport,
        onNext: () => setStep(STEPS.GADGETS),
        onBack: () => setStep(STEPS.GOAL),
      }),

      step === STEPS.GADGETS && React.createElement(GadgetStep, {
        selectedGadgets,
        onToggleGadget: handleToggleGadget,
        checkinTier,
        onSetTier: handleSetTier,
        onNext: () => setStep(STEPS.RECOVERY),
        onBack: () => setStep(STEPS.SPORTS),
      }),

      step === STEPS.RECOVERY && React.createElement(RecoveryStep, {
        onFinish: handleFinish,
        checkinTier,
      })
    )
  );
}