import React from 'react';
import styles from './ExercisePoolPicker.module.css';

const PATTERN_LABELS = {
  pull: 'Тяга (Pull)',
  push: 'Жим (Push)',
  legs: 'Ноги (Legs)',
  core: 'Кор (Core)',
  rehab: 'Реабилитация (Rehab)',
  postural: 'Осанка (Postural)',
};

function getPatternLabel(pattern) {
  return PATTERN_LABELS[pattern] || pattern;
}

function formatNotes(ex) {
  const parts = [];
  if (ex.w) parts.push(ex.w);
  return parts.join(' · ');
}

export default function ExercisePoolPicker(props) {
  const { pool, onSelect, onClose } = props;

  return (
    <div className={styles['pool-overlay']} role="dialog" aria-modal="true" aria-label="Выберите упражнение">
      <div className={styles['pool-card']}>
        <div className={styles['pool-header']}>
          <h3 className={styles['pool-title']}>{getPatternLabel(pool.pattern)}</h3>
          <p className={styles['pool-subtitle']}>Выберите вариант упражнения на сегодня</p>
        </div>

        <div className={styles['pool-options']}>
          {pool.options.map((option, index) => (
            <button
              key={index}
              className={styles['pool-option']}
              onClick={() => onSelect(index)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(index);
                }
              }}
              type="button"
              autoFocus={index === 0}
            >
              <span className={styles['option-name']}>{option.n}</span>
              <span className={styles['option-meta']}>
                {option.s}×{option.r}
                {formatNotes(option) && (
                  <span className={styles['option-notes']}>{formatNotes(option)}</span>
                )}
              </span>
            </button>
          ))}
        </div>

        {typeof onClose === 'function' && (
          <div className={styles['pool-footer']}>
            <button
              className={styles['pool-cancel']}
              onClick={onClose}
              type="button"
            >
              Отмена
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
