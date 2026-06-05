// js/ui/components/OnboardingWizard.jsx
// Single-screen onboarding: Goal + Days + Sports + Gadgets + inline info
// Focus: minimal clicks, sensible defaults, value-first

import React, { useState } from 'react';
import styles from './OnboardingWizard.module.css';
import { Dumbbell, Zap, Flame, Check, Rocket, ChevronDown, ChevronUp, X } from 'lucide-react';
import { DAYS, DAYS_TO_DOW, SPORT_CATEGORIES, GADGETS, deriveTierFromGadgets } from '../../shared/config/constants.js';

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

const RECOVERY_INTRO = React.createElement('div', { className: styles['onboarding-recovery-message'] },
  React.createElement('p', null, 'Мы будем анализировать твоё состояние и подсказывать, когда тренироваться, а когда восстанавливаться.'),
  React.createElement('strong', null, 'Вся магия будет здесь.')
);

/**
 * @param {{ isOpen: boolean, onComplete: (data: { trainDays: number[], selectedGoal: string, apreProtocol: string, selectedSports: string[], selectedGadgets: string[], checkinTier: string }) => void, onClose?: () => void }} props
 */
export default function OnboardingWizard({ isOpen, onComplete, onClose }) {
  const [selectedGoal, setSelectedGoal] = useState('fitness');
  const [trainDays, setTrainDays] = useState([1, 3, 5]); // Default Mon/Wed/Fri
  const [selectedSports, setSelectedSports] = useState(['calisthenics', 'running', 'walking', 'stretching']);
  const [selectedGadgets, setSelectedGadgets] = useState([]);
  const [showSports, setShowSports] = useState(true);
  const [showGadgets, setShowGadgets] = useState(false);

  if (!isOpen) return null;

  const derivedTier = deriveTierFromGadgets(selectedGadgets);

  const tierLabels = { full: 'Полный (HRV + ЧСС + Сон)', medium: 'Средний (ЧСС + Сон)', light: 'Лёгкий (субъективный)' };
  const tierColors = { full: 'var(--green)', medium: 'var(--yellow)', light: 'var(--text3)' };

  const handleToggleDay = (dow) => {
    setTrainDays(prev => {
      const isSelected = prev.includes(dow);
      if (isSelected) {
        return prev.filter(d => d !== dow).sort((a, b) => a - b);
      }
      return [...prev, dow].sort((a, b) => a - b);
    });
  };

  const handleToggleSport = (sportKey) => {
    setSelectedSports(prev =>
      prev.includes(sportKey)
        ? prev.filter(s => s !== sportKey)
        : [...prev, sportKey]
    );
  };

  const handleToggleGadget = (gadgetKey) => {
    setSelectedGadgets(prev => {
      const gadget = GADGETS.find(g => g.key === gadgetKey);
      if (gadget?.exclusive) {
        return prev.includes(gadgetKey) ? [] : [gadgetKey];
      }
      const withoutManual = prev.filter(g => g !== 'manual');
      if (withoutManual.includes(gadgetKey)) {
        return withoutManual.filter(g => g !== gadgetKey);
      }
      return [...withoutManual, gadgetKey];
    });
  };

  const handleFinish = () => {
    const goal = GOALS.find(g => g.key === selectedGoal);
    onComplete({
      trainDays,
      selectedGoal: selectedGoal || 'fitness',
      apreProtocol: goal?.apreProtocol || 'APRE_6',
      selectedSports,
      selectedGadgets,
      checkinTier: derivedTier,
    });
  };

  return React.createElement('div', { className: styles['onboarding-overlay'], 'data-testid': 'onboarding-overlay', onClick: onClose },
    React.createElement('div', { className: styles['onboarding-modal'], onClick: e => e.stopPropagation() },
      onClose && React.createElement('button', {
        className: styles['onboarding-close'],
        'data-testid': 'onboarding-close',
        onClick: onClose,
        'aria-label': 'Закрыть',
      },
        React.createElement('span', { className: 'sr-only' }, 'Закрыть'),
        React.createElement(X, { size: 20, 'aria-hidden': 'true' }),
      ),

      // ── Headline ──
      React.createElement('h1', { className: styles['onboarding-headline'], style: { marginBottom: 'var(--spacing-lg)' } },
        'Твой умный тренер'
      ),
      React.createElement('p', { className: styles['onboarding-tagline'], style: { marginBottom: 'var(--spacing-md)', fontSize: 'var(--font-size-body)' } },
        'Recovery Score • APRE • Приватность'
      ),

      // ── Goal Cards ──
      React.createElement('div', { className: styles['onboarding-goal-cards'], 'data-testid': 'onboarding-goal-section' },
        GOALS.map(goal =>
          React.createElement('button', {
            key: goal.key,
            className: `${styles['onboarding-goal-card']}${selectedGoal === goal.key ? ' ' + styles['onboarding-goal-card--selected'] : ''}`,
            'data-testid': 'goal-option',
            onClick: () => setSelectedGoal(goal.key),
            style: { '--goal-color': goal.color },
          },
            React.createElement('span', { className: styles['onboarding-goal-icon'] }, goal.icon),
            React.createElement('span', { className: styles['onboarding-goal-title'] }, goal.title),
            React.createElement('span', { className: styles['onboarding-goal-subtitle'] }, goal.subtitle),
            selectedGoal === goal.key && React.createElement('span', { className: styles['onboarding-goal-check'] }, React.createElement(Check, { size: 20 }))
          )
        )
      ),

      // ── Training Days ──
      React.createElement('div', { className: styles['onboarding-days-section'] },
        React.createElement('p', { className: styles['onboarding-section-label'] }, 'Дни тренировок'),
        React.createElement('div', { className: styles['onboarding-days-chips'] },
          DAYS.map((day, i) => {
            const dow = DAYS_TO_DOW[i];
            const isSelected = trainDays.includes(dow);
            return React.createElement('button', {
              key: i,
              className: `${styles['onboarding-day-chip']}${isSelected ? ' ' + styles['onboarding-day-chip--selected'] : ''}`,
              'data-testid': 'training-days-toggle',
              onClick: () => handleToggleDay(dow),
            }, day);
          })
        ),
      ),

      // ── Sports (collapsible) ──
      React.createElement('div', { className: styles['onboarding-days-section'], style: { borderTop: '1px solid var(--border)', paddingTop: 'var(--spacing-sm)' } },
        React.createElement('button', {
          className: styles['onboarding-section-label'],
          onClick: () => setShowSports(!showSports),
          style: { cursor: 'pointer', width: '100%', border: 'none', background: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)' },
          'data-testid': 'sports-toggle',
        },
          'Виды спорта',
          React.createElement('span', { style: { marginLeft: 'auto' } }, showSports ? React.createElement(ChevronUp, { size: 16 }) : React.createElement(ChevronDown, { size: 16 })),
        ),
        showSports && React.createElement('div', { className: styles['onboarding-sports-categories'], style: { marginTop: 'var(--spacing-sm)' }, 'data-testid': 'onboarding-sports-content' },
          SPORT_CATEGORIES.map(category =>
            React.createElement('div', { key: category.key, className: styles['onboarding-sports-category'] },
              React.createElement('div', { className: styles['onboarding-sports-category__header'] },
                React.createElement('span', { className: styles['onboarding-sports-category__emoji'] }, category.emoji),
                React.createElement('span', { className: styles['onboarding-sports-category__label'] }, category.label)
              ),
              React.createElement('div', { className: styles['onboarding-sports-chips'] },
                category.sports.map(sport => {
                  const isSelected = selectedSports.includes(sport.key);
                  return React.createElement('button', {
                    key: sport.key,
                    className: `${styles['onboarding-sport-chip']}${isSelected ? ' ' + styles['onboarding-sport-chip--selected'] : ''}`,
                    'data-testid': 'sport-selector',
                    onClick: () => handleToggleSport(sport.key),
                  }, sport.label);
                })
              )
            )
          )
        ),
      ),

      // ── Gadgets (collapsible) ──
      React.createElement('div', { className: styles['onboarding-days-section'], style: { borderTop: '1px solid var(--border)', paddingTop: 'var(--spacing-sm)' } },
        React.createElement('button', {
          className: styles['onboarding-section-label'],
          onClick: () => setShowGadgets(!showGadgets),
          style: { cursor: 'pointer', width: '100%', border: 'none', background: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)' },
          'data-testid': 'gadgets-toggle',
        },
          'Устройства',
          React.createElement('span', { style: { marginLeft: 'auto' } }, showGadgets ? React.createElement(ChevronUp, { size: 16 }) : React.createElement(ChevronDown, { size: 16 })),
        ),
        showGadgets && React.createElement('div', { 'data-testid': 'onboarding-gadgets-content' },
          React.createElement('div', { className: styles['onboarding-gadgets-list'], style: { marginTop: 'var(--spacing-sm)' } },
            GADGETS.map(gadget => {
              const isSelected = selectedGadgets.includes(gadget.key);
              return React.createElement('button', {
                key: gadget.key,
                className: `${styles['onboarding-gadget-card']}${isSelected ? ' ' + styles['onboarding-gadget-card--selected'] : ''}`,
                'data-testid': 'gadget-selector',
                onClick: () => handleToggleGadget(gadget.key),
              },
                React.createElement('div', { className: styles['onboarding-gadget-info'] },
                  React.createElement('span', { className: styles['onboarding-gadget-label'] }, gadget.label),
                  React.createElement('span', { className: styles['onboarding-gadget-desc'] }, gadget.desc)
                ),
                isSelected && React.createElement('span', { className: styles['onboarding-gadget-check'] }, React.createElement(Check, { size: 18 }))
              );
            })
          ),
          // Tier recommendation
          React.createElement('div', { className: styles['onboarding-tier-recommendation'] },
            React.createElement('span', { className: styles['onboarding-tier-label'] }, 'Уровень чек-ина:'),
            React.createElement('span', {
              className: styles['onboarding-tier-value'],
              style: { color: tierColors[derivedTier] },
            }, tierLabels[derivedTier])
          ),
        ),
      ),

      // ── Recovery Info ──
      React.createElement('div', { className: styles['onboarding-days-section'], style: { borderTop: '1px solid var(--border)', paddingTop: 'var(--spacing-sm)' } },
        RECOVERY_INTRO
      ),

      // ── CTA ──
      React.createElement('div', { className: styles['onboarding-value-cta'], style: { marginTop: 'var(--spacing-md)' } },
        React.createElement('button', {
          className: `btn btn-accent ${styles['onboarding-btn--primary']}`,
          'data-testid': 'onboarding-complete',
          onClick: handleFinish,
        }, React.createElement(Rocket, { size: 20 }), ' Начать тренировку')
      )
    )
  );
}
