import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronRight } from 'lucide-react';

export default function ExerciseMenu({
  exercises,
  resolvedExercises,
  activeExerciseIdx,
  activeSetNum,
  getNumSets,
  getCompletedSetsCount,
  onSelectSet,
  onClose,
}) {
  const { t } = useTranslation();
  const overlayRef = useRef(null);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) onClose();
  };

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        zIndex: 250,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'flex-end',
        animation: 'fadeIn 0.15s ease-out',
      }}
    >
      <div
        style={{
          width: '100%',
          maxHeight: '70vh',
          backgroundColor: 'var(--surface2)',
          borderTopLeftRadius: '16px',
          borderTopRightRadius: '16px',
          padding: 'var(--spacing-md)',
          paddingBottom: 'calc(var(--spacing-md) + env(safe-area-inset-bottom, 0px))',
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 'var(--spacing-md)',
          }}
        >
          <h3 style={{ margin: 0, fontSize: 'var(--font-size-h3)', fontWeight: 600 }}>
            {t('today.exercises') || 'Упражнения'}
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'var(--surface)',
              border: 'none',
              color: 'var(--text2)',
              cursor: 'pointer',
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.9rem',
            }}
          >
            {t('app.close') || 'Закрыть'}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {exercises.map((ex, exIdx) => {
            const numSets = getNumSets(ex);
            const completedSets = getCompletedSetsCount(ex.n);
            const isActive = exIdx === activeExerciseIdx;
            const allSetsDone = completedSets >= numSets;

            return (
              <button
                key={exIdx}
                onClick={() => {
                  onSelectSet(exIdx, 1);
                  onClose();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--spacing-sm)',
                  padding: '12px var(--spacing-sm)',
                  background: isActive ? 'var(--surface3)' : 'transparent',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                  color: 'var(--text1)',
                  transition: 'background 0.1s ease',
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    background: allSetsDone ? 'var(--green)' : isActive ? 'var(--accent)' : 'var(--surface)',
                    color: allSetsDone ? 'white' : isActive ? 'white' : 'var(--text2)',
                  }}
                >
                  {allSetsDone ? <Check size={16} /> : String(exIdx + 1)}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 500,
                      fontSize: '0.95rem',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {ex.n}
                  </div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--text3)',
                      marginTop: '2px',
                    }}
                  >
                    {completedSets}/{numSets} {t('exercise.sets') || 'подходов'}
                  </div>
                </div>

                {!isActive && (
                  <ChevronRight size={18} style={{ color: 'var(--text3)', flexShrink: 0 }} />
                )}
                {isActive && (
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--accent)',
                      fontWeight: 600,
                      flexShrink: 0,
                    }}
                  >
                    {t('exercise.set', { number: activeSetNum })}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
