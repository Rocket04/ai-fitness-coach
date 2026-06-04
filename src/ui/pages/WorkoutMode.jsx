import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Menu, Check, SkipForward, ChevronLeft } from 'lucide-react';
import { calcApreSets, calcNextWeekRM } from '../../domains/training/apre/engine.js';
import ExerciseMenu from '../components/ExerciseMenu.jsx';
import styles from './WorkoutMode.module.css';

function rpeZone(value) {
  if (value <= 3) return { color: 'var(--green)', labelKey: 'today.rpeZones.light' };
  if (value <= 6) return { color: 'var(--yellow)', labelKey: 'today.rpeZones.moderate' };
  return { color: 'var(--red)', labelKey: 'today.rpeZones.high' };
}

function getNumSets(ex) {
  if (ex?.isApre) return 4;
  const match = ex?.s ? ex.s.match(/(\d+)/) : null;
  return match ? parseInt(match[1], 10) : 3;
}

function getPlanWeightReps(ex) {
  const weight = ex.w || ex.c || '';
  const reps = ex.r || '';
  return { weight, reps };
}

function isTimedExercise(ex) {
  if (!ex || !ex.r) return false;
  return /сек/i.test(ex.r) || /sec/i.test(ex.r);
}

function formatExerciseSummary(ex) {
  if (!ex) return '';
  const setsNum = getNumSets(ex);
  const reps = ex.r || '';
  if (isTimedExercise(ex)) {
    const cleanedReps = reps.replace(/\bsec\b/i, 'сек');
    return `${setsNum} подхода по ${cleanedReps}`;
  }
  return `${setsNum} × ${reps} повт.`;
}

export default function WorkoutMode({
  sessionPlan,
  recoveryScore,
  exercises: rawExercises,
  pendingSetResults,
  rpe,
  sessionNote,
  durationMinutes,
  postSessionFatigue,
  postSessionPain,
  trainingDone,
  existingSession,
  onApreResult,
  onSetComplete,
  onRpeChange,
  onSessionNoteChange,
  onDurationChange,
  onPostSessionFatigueChange,
  onPostSessionPainChange,
  onSaveWorkout,
  onCancelWorkout,
  findExerciseConfig,
  isExerciseConfigured,
  handleConfigureExercise,
  testPullUps,
  testPushUps,
  testPlank,
  onTestPullUpsChange,
  onTestPushUpsChange,
  onTestPlankChange,
}) {
  const { t } = useTranslation();
  const viewMode = Boolean(existingSession);

  // Player state
  const [activeExerciseIdx, setActiveExerciseIdx] = useState(0);
  const [activeSetNum, setActiveSetNum] = useState(1);
  const [showExerciseMenu, setShowExerciseMenu] = useState(false);
  const [apreSet3Reps, setApreSet3Reps] = useState(null);
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);
  const [apreToast, setApreToast] = useState(null);
  const apreToastTimer = useRef(null);
  const [currentReps, setCurrentReps] = useState(null);
  const [currentRpe, setCurrentRpe] = useState(5);
  const [setCompleteAnim, setSetCompleteAnim] = useState(false);

  // Touch state for swipe
  const touchStartX = useRef(null);
  const setDisplayRef = useRef(null);

  // Resolve exercises with user configs
  const resolvedExercises = useMemo(() => {
    return rawExercises.map((ex) => {
      const userConfig = findExerciseConfig ? findExerciseConfig(ex) : null;
      if (userConfig) {
        return {
          ...ex,
          protocol: userConfig.protocol,
          currentRM: userConfig.currentRM,
          currentLevel: userConfig.currentLevel,
          isCalisthenics: userConfig.isCalisthenics,
          unit: userConfig.unit,
          id: userConfig.id,
          usesWeight: userConfig.usesWeight,
        };
      }
      return ex;
    });
  }, [rawExercises, findExerciseConfig]);

  // Number of rehab exercises prepended to the plan exercises
  const rehabCount = rawExercises.length - (sessionPlan?.exercises?.length ?? rawExercises.length);

  // Set up initial player position based on pendingSetResults
  useEffect(() => {
    if (viewMode) return;
    const completedSetsMap = {};
    for (const sr of pendingSetResults) {
      if (sr.completed && sr.exerciseName) {
        if (!completedSetsMap[sr.exerciseName]) completedSetsMap[sr.exerciseName] = new Set();
        completedSetsMap[sr.exerciseName].add(sr.setNumber);
      }
    }
    for (let i = 0; i < resolvedExercises.length; i++) {
      const ex = resolvedExercises[i];
      const numSets = getNumSets(ex);
      const exCompleted = completedSetsMap[ex.n];
      for (let s = 1; s <= numSets; s++) {
        if (!exCompleted || !exCompleted.has(s)) {
          setActiveExerciseIdx(i);
          setActiveSetNum(s);
          return;
        }
      }
    }
    setActiveExerciseIdx(resolvedExercises.length);
  }, []);

  // Reset input state when navigating to a new set
  useEffect(() => {
    const ex = resolvedExercises[activeExerciseIdx];
    if (!ex) return;

    if (ex.isApre && (activeSetNum <= 2)) {
      setCurrentReps(null);
      setCurrentRpe(5);
      return;
    }

    // Look for existing result
    const existing = pendingSetResults.find(
      (r) => r.exerciseName === ex.n && r.setNumber === activeSetNum
    );
    if (existing && existing.repsDone != null) {
      setCurrentReps(existing.repsDone);
    } else if (ex.isApre) {
      // AMRAP — start empty
      setCurrentReps(null);
    } else {
      // Pre-fill from plan target reps
      const parsed = parseInt(ex.r, 10);
      setCurrentReps(isNaN(parsed) ? null : parsed);
    }

    if (existing && existing.rpe != null) {
      setCurrentRpe(existing.rpe);
    } else {
      setCurrentRpe(5);
    }
  }, [activeExerciseIdx, activeSetNum, resolvedExercises, pendingSetResults]);

  // Reset APRE set3 state when changing exercises
  useEffect(() => {
    setApreSet3Reps(null);
  }, [activeExerciseIdx]);

  // Compute totals
  const totalSets = useMemo(() => {
    return resolvedExercises.reduce((sum, ex) => sum + getNumSets(ex), 0);
  }, [resolvedExercises]);

  const completedSetsCount = pendingSetResults.filter((s) => s.completed).length;
  const allSetsComplete = totalSets > 0 && completedSetsCount >= totalSets;

  // Current exercise
  const currentExercise = resolvedExercises[activeExerciseIdx];
  const isApre = currentExercise?.isApre;
  const numSets = currentExercise ? getNumSets(currentExercise) : 0;

  // Determine if APRE exercise is configured
  const isConfigured = useMemo(() => {
    if (!isApre || !currentExercise) return true;
    return !!(currentExercise.protocol && currentExercise.currentRM != null);
  }, [isApre, currentExercise]);

  // APRE set calculation
  const apreSets = useMemo(() => {
    if (!isApre || !currentExercise || !isConfigured) return null;
    return calcApreSets({
      protocol: currentExercise.protocol,
      currentRM: currentExercise.currentRM,
      unit: currentExercise.unit ?? 'kg',
      isCalisthenics: currentExercise.isCalisthenics ?? false,
      usesWeight: currentExercise.usesWeight ?? false,
      set3Reps: apreSet3Reps,
      recoveryScore,
    });
  }, [isApre, currentExercise, isConfigured, apreSet3Reps, recoveryScore]);

  const isComplete = viewMode || allSetsComplete || activeExerciseIdx >= resolvedExercises.length;

  // Get completed sets count for an exercise (for menu)
  const getCompletedSetsCount = useCallback((exName) => {
    return pendingSetResults.filter((r) => r.exerciseName === exName && r.completed).length;
  }, [pendingSetResults]);

  // Advance to next set/exercise
  const advance = useCallback(() => {
    if (activeSetNum < numSets) {
      setActiveSetNum((prev) => prev + 1);
    } else if (activeExerciseIdx < resolvedExercises.length - 1) {
      setActiveExerciseIdx((prev) => prev + 1);
      setActiveSetNum(1);
    } else {
      setActiveExerciseIdx(resolvedExercises.length);
    }
  }, [activeExerciseIdx, activeSetNum, numSets, resolvedExercises.length]);

  // Go back to previous set
  const goBack = useCallback(() => {
    if (activeSetNum > 1) {
      setActiveSetNum((prev) => prev - 1);
    } else if (activeExerciseIdx > 0) {
      const prevEx = resolvedExercises[activeExerciseIdx - 1];
      const prevNumSets = getNumSets(prevEx);
      setActiveExerciseIdx((prev) => prev - 1);
      setActiveSetNum(prevNumSets);
    }
  }, [activeExerciseIdx, activeSetNum, resolvedExercises]);

  // Show APRE toast
  const showApreToast = useCallback((result, diff) => {
    const ex = currentExercise;
    const currentRM = ex?.currentRM ?? 0;
    const unitLabel = result.unit === 'lbs' ? t('units.lbs') : t('units.kg');
    const nextRMVal = result.isCalisthenics
      ? (result.nextRM > 0 ? `+${result.nextRM} ${unitLabel}` : t('units.kg'))
      : `${result.nextRM} ${unitLabel}`;
    const toast = { visible: true, text: '', subtext: '', bg: 'var(--surface2)' };
    if (diff > 0) {
      toast.text = `🔥 ${t('apreToast.progress', { delta: `+${diff.toFixed(1)}`, unit: unitLabel })}`;
      toast.subtext = t('apreToast.progressSub', { next: nextRMVal, current: `${currentRM} ${unitLabel}` });
      toast.bg = 'var(--green)';
    } else if (diff === 0) {
      toast.text = t('apreToast.maintained');
      toast.subtext = t('apreToast.maintainedSub', { name: result.exerciseName });
      toast.bg = 'var(--surface2)';
    } else {
      toast.text = t('apreToast.regression');
      toast.subtext = '';
      toast.bg = 'var(--blue)';
    }
    setApreToast(toast);
    apreToastTimer.current = setTimeout(() => setApreToast(null), diff > 0 ? 4000 : 3000);
  }, [currentExercise, t]);

  useEffect(() => {
    return () => {
      if (apreToastTimer.current) clearTimeout(apreToastTimer.current);
    };
  }, []);

  // Handle "Выполнил" button
  const handleCompleteSet = useCallback(() => {
    const ex = currentExercise;
    if (!ex) return;

    const repsDone = currentReps ?? 0;

    // Record set result
    onSetComplete({
      exerciseName: ex.n,
      setNumber: activeSetNum,
      completed: true,
      repsDone,
      rpe: isApre ? undefined : currentRpe,
    });

    // APRE-specific handling
    if (isApre && isConfigured) {
      if (activeSetNum === 3) {
        // Store set 3 reps for set 4 weight calculation
        setApreSet3Reps(repsDone);
      }
      if (activeSetNum === 4) {
        // Calculate next RM and notify parent
        const nextRM = calcNextWeekRM(
          ex.protocol,
          ex.currentRM,
          repsDone,
          ex.unit ?? 'kg',
          ex.isCalisthenics ?? false
        );
        const diff = Number((nextRM - (ex.currentRM ?? 0)).toFixed(1));
        const result = {
          exerciseName: ex.n,
          protocol: ex.protocol,
          nextRM,
          unit: ex.unit ?? 'kg',
          isCalisthenics: ex.isCalisthenics ?? false,
          lastSet3Reps: apreSet3Reps ?? 0,
          lastSet4Reps: repsDone,
          usesWeight: ex.usesWeight ?? false,
        };
        onApreResult(result);
        showApreToast(result, diff);
      }
    }

    // Trigger completion animation, then advance after delay
    setSetCompleteAnim(true);
    setTimeout(() => {
      setSetCompleteAnim(false);
      advance();
    }, 400);
  }, [currentExercise, currentReps, currentRpe, activeSetNum, isApre, isConfigured, onSetComplete, onApreResult, apreSet3Reps, advance, showApreToast]);

  // Handle "Пропустить" button
  const handleSkipExercise = useCallback(() => {
    const ex = currentExercise;
    if (!ex) return;

    // Mark all remaining sets of this exercise as not completed
    for (let s = activeSetNum; s <= numSets; s++) {
      onSetComplete({ exerciseName: ex.n, setNumber: s, completed: false, repsDone: 0 });
    }

    // Move to next exercise
    if (activeExerciseIdx < resolvedExercises.length - 1) {
      setActiveExerciseIdx((prev) => prev + 1);
      setActiveSetNum(1);
    } else {
      setActiveExerciseIdx(resolvedExercises.length);
    }
  }, [currentExercise, activeExerciseIdx, activeSetNum, numSets, resolvedExercises.length, onSetComplete]);

  // Handle menu set selection
  const handleMenuSelect = useCallback((exIdx, setNum) => {
    setActiveExerciseIdx(exIdx);
    setActiveSetNum(setNum);
  }, []);

  // Handle close
  const handleClose = useCallback(() => {
    if (viewMode) {
      onCancelWorkout();
      return;
    }
    const hasData = pendingSetResults.some((s) => s.completed);
    if (hasData && !showConfirmCancel) {
      setShowConfirmCancel(true);
      return;
    }
    onCancelWorkout();
  }, [viewMode, pendingSetResults, showConfirmCancel, onCancelWorkout]);

  // Touch handlers for swipe
  const handleTouchStart = useCallback((e) => {
    touchStartX.current = e.touches[0].clientX;
  }, []);

  const handleTouchEnd = useCallback((e) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;

    if (deltaX > 80) {
      goBack();
    } else if (deltaX < -80) {
      handleSkipExercise();
    }
  }, [goBack, handleSkipExercise]);

  // RPE zone
  const zone = rpeZone(rpe);
  const currentSetZone = rpeZone(currentRpe);

  // Calculate progress string
  const progressStr = `${completedSetsCount}/${totalSets}`;

  // View mode — show completion form with existing data
  if (viewMode) {
    return (
      <div className={styles.overlay} data-testid="workout-mode">
        <div className={styles.header}>
          <h2 className={styles.headerTitle}>{t('workout.viewResults')}</h2>
          <button
            className={styles.closeBtn}
            onClick={onCancelWorkout}
            aria-label={t('workout.close')}
            data-testid="workout-view-close-btn"
          >
            <X size={24} />
          </button>
        </div>

        <div className={styles.completionArea}>
          {existingSession.exerciseResults?.map((exResult, idx) => {
            const completedSets = exResult.sets.filter((s) => s.completed);
            return (
              <div key={idx} style={{
                padding: 'var(--spacing-md)',
                marginBottom: 'var(--spacing-sm)',
                backgroundColor: 'var(--surface2)',
                borderRadius: 'var(--radius-sm)',
              }}>
                <div style={{ fontWeight: 600, marginBottom: 'var(--spacing-sm)' }}>{exResult.exerciseName}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text2)', marginBottom: 'var(--spacing-xs)' }}>
                  {t('workout.completedSets')}: {exResult.completedSets}/{exResult.plannedSets}
                </div>
                {completedSets.length === 0 && <div style={{ fontSize: '0.85rem', color: 'var(--text3)' }}>—</div>}
                {completedSets.map((set) => (
                  <div key={set.setNumber} style={{
                    display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)',
                    padding: '4px 0', fontSize: '0.9rem',
                  }}>
                    <span style={{ color: 'var(--green)', fontWeight: 700 }}>✓</span>
                    <span>{t('exercise.set', { number: set.setNumber })}: {set.repsDone || 0} {t('exercise.reps')}</span>
                    {set.rpe ? <span style={{ color: 'var(--text2)' }}>RPE {set.rpe}</span> : null}
                  </div>
                ))}
              </div>
            );
          })}

          {/* RPE display */}
          <div style={{ padding: 'var(--spacing-md) 0' }}>
            <div className="flex justify-between items-center mb-sm">
              <span className="font-body font-weight-600">{t('today.howWasWorkout')}</span>
              <strong className="font-mono" style={{ fontSize: '1.5rem', color: zone.color }}>
                {existingSession.rpe || '—'}
              </strong>
            </div>
            {existingSession.durationMinutes ? (
              <div className="font-body text-secondary mb-sm">
                {t('workout.durationRecorded', { duration: existingSession.durationMinutes })}
              </div>
            ) : null}
            {existingSession.notes && (
              <div style={{ fontSize: '0.9rem', color: 'var(--text)', marginTop: 'var(--spacing-xs)' }}>
                <span style={{ fontWeight: 600 }}>{t('today.notes')}: </span>
                {existingSession.notes}
              </div>
            )}
          </div>

          {/* Post-session feedback */}
          <div style={{ padding: 'var(--spacing-md) 0' }}>
            <h4 style={{ margin: '0 0 var(--spacing-sm)', fontSize: 'var(--font-size-body)', fontWeight: 600 }}>
              {t('today.postSessionFeedback')}
            </h4>
            <div style={{ fontSize: '0.9rem', color: 'var(--text)' }}>
              <p style={{ margin: '4px 0' }}>
                {t('today.fatigue')}: {existingSession.postSessionFatigue || '—'}/10
              </p>
              <p style={{ margin: '4px 0' }}>
                {t('today.pain')}: {existingSession.postSessionPain !== undefined ? existingSession.postSessionPain : '—'}/10
              </p>
            </div>
          </div>
        </div>

        <div className={styles.saveBtnWrap}>
          <button
            className="btn btn-outline"
            data-testid="workout-view-close-btn"
            onClick={onCancelWorkout}
            style={{ minHeight: '48px', flex: 1 }}
          >
            {t('workout.close')}
          </button>
        </div>
      </div>
    );
  }

  // If no exercises
  if (!currentExercise) {
    return (
      <div className={styles.overlay} data-testid="workout-mode">
        <div className={styles.header}>
          <h2 className={styles.headerTitle}>{t('today.workout')}</h2>
          <button className={styles.closeBtn} onClick={onCancelWorkout} data-testid="workout-close-btn">
            <X size={24} />
          </button>
        </div>
        <div className={styles.unconfiguredWrap}>
          <p className={styles.unconfiguredText}>{t('today.noExercises') || 'Нет упражнений'}</p>
        </div>
      </div>
    );
  }

  // Completion form (all sets done)
  if (isComplete) {
    return (
      <div className={styles.overlay} data-testid="workout-mode">
        <div className={styles.header}>
          <h2 className={styles.headerTitle}>
            {sessionPlan?.name || sessionPlan?.sessionType || t('today.workout')}
          </h2>
          <button
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label={t('today.closeWorkout')}
            data-testid="workout-close-btn"
          >
            <X size={24} />
          </button>
        </div>

        {showConfirmCancel && (
          <div className={styles.confirmCancel}>
            <p className={styles.confirmCancelText}>
              {t('today.confirmCancelWorkout') || 'Отменить тренировку? Все несохранённые данные будут потеряны.'}
            </p>
            <div className={styles.confirmCancelBtns}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => { setShowConfirmCancel(false); onCancelWorkout(); }}>
                {t('today.yesCancel') || 'Да, отменить'}
              </button>
              <button className="btn btn-accent" style={{ flex: 1 }} onClick={() => setShowConfirmCancel(false)}>
                {t('today.continueWorkout') || 'Продолжить тренировку'}
              </button>
            </div>
          </div>
        )}

        <div className={styles.completionArea}>
          <h3 className={styles.completionTitle}>
            {completedSetsCount > 0 ? t('today.workoutComplete') || 'Тренировка завершена!' : t('today.workoutSummary') || 'Итоги тренировки'}
          </h3>

          {/* Progress summary */}
          <div className={styles.formSection}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', justifyContent: 'center', marginBottom: 'var(--spacing-md)' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text2)' }}>
                {t('today.setProgress', { completed: completedSetsCount, total: totalSets })}
              </span>
              <div style={{
                display: 'inline-block', width: '120px', height: '6px',
                borderRadius: '3px', background: 'var(--surface3)', overflow: 'hidden',
              }}>
                <div style={{
                  display: 'block', height: '100%',
                  width: `${(completedSetsCount / totalSets) * 100}%`,
                  borderRadius: '3px',
                  background: completedSetsCount >= totalSets ? 'var(--green)' : 'var(--yellow)',
                  transition: 'width 0.3s ease',
                }} />
              </div>
            </div>
          </div>

          {/* Test inputs if test day */}
          {sessionPlan?.isTestDay && (
            <div className={styles.formSection}>
              <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                <label style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.9rem' }}>
                  {t('training.pullUps')}
                  <input type="number" value={testPullUps} onChange={e => onTestPullUpsChange(Number(e.target.value))} min={0} className={styles.formInput} />
                </label>
                <label style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.9rem' }}>
                  {t('training.pushUps')}
                  <input type="number" value={testPushUps} onChange={e => onTestPushUpsChange(Number(e.target.value))} min={0} className={styles.formInput} />
                </label>
                <label style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.9rem' }}>
                  {t('training.plank')}
                  <input type="number" value={testPlank} onChange={e => onTestPlankChange(Number(e.target.value))} min={0} className={styles.formInput} />
                </label>
              </div>
            </div>
          )}

          {/* RPE */}
          <div className={styles.formSection}>
            <div className="flex justify-between items-center mb-sm">
              <span className="font-body font-weight-600">{t('today.howWasWorkout')}</span>
              <strong className="font-mono" style={{ fontSize: '1.5rem', color: zone.color }}>{rpe || '?'}</strong>
            </div>
            <div className="font-body text-secondary mb-sm">
              {t('today.rpeDescriptions.' + Math.round(rpe)) || ''}
            </div>
            <input
              type="range" min={0} max={10} step={0.5} value={rpe}
              onChange={e => onRpeChange(Number(e.target.value))}
              className={styles.formSlider}
              style={{ marginBottom: 'var(--spacing-sm)' }}
            />
          </div>

          {/* Duration and notes */}
          <div className={styles.formSection}>
            <div className={styles.formRow}>
              <label style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span className={styles.formLabel}>{t('today.duration')}</span>
                <input
                  type="number" min={0} max={300} value={durationMinutes}
                  onChange={e => onDurationChange(Number(e.target.value))}
                  className={styles.formInput}
                />
              </label>
              <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span className={styles.formLabel}>{t('today.notes')}</span>
                <textarea
                  value={sessionNote}
                  onChange={e => onSessionNoteChange(e.target.value)}
                  placeholder={t('today.notesPlaceholder')}
                  rows={2}
                  className={styles.formTextarea}
                />
              </div>
            </div>
          </div>

          {/* Post-session feedback */}
          <div className={styles.formSection}>
            <span className={styles.formLabel} style={{ marginBottom: 'var(--spacing-sm)' }}>
              {t('today.postSessionFeedback') || 'Самочувствие после тренировки'}
            </span>
            <label style={{ display: 'block', marginBottom: 'var(--spacing-sm)' }}>
              <span className={styles.formLabel}>{t('today.fatigue') || 'Усталость (1-10)'}</span>
              <input
                type="range" min={1} max={10}
                value={postSessionFatigue || 1}
                onChange={e => onPostSessionFatigueChange(Number(e.target.value))}
                className={styles.formSlider}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text3)' }}>
                {postSessionFatigue ? `${postSessionFatigue}/10` : '—'}
              </span>
            </label>
            <label style={{ display: 'block' }}>
              <span className={styles.formLabel}>{t('today.pain') || 'Боль (0-10)'}</span>
              <input
                type="range" min={0} max={10}
                value={postSessionPain || 0}
                onChange={e => onPostSessionPainChange(Number(e.target.value))}
                className={styles.formSlider}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text3)' }}>
                {postSessionPain !== undefined ? `${postSessionPain}/10` : '—'}
              </span>
            </label>
          </div>
        </div>

        <div className={styles.saveBtnWrap}>
          <button
            className="btn btn-outline"
            data-testid="workout-cancel-btn"
            onClick={handleClose}
            style={{ minHeight: '48px', flex: 1 }}
          >
            {t('app.cancel')}
          </button>
          <button
            className={`${trainingDone ? 'btn btn-red' : 'btn btn-accent'}`}
            data-testid={trainingDone ? 'workout-cancel-save-btn' : 'workout-save-btn'}
            onClick={onSaveWorkout}
            style={{ minHeight: '48px', flex: 2 }}
          >
            {trainingDone ? t('today.cancelWorkout') : t('today.saveWorkout')}
          </button>
        </div>

        {/* APRE Toast */}
        {apreToast?.visible && (
          <div className={styles.apreToast} data-testid="apre-toast" style={{
            backgroundColor: apreToast.bg,
            color: apreToast.bg === 'var(--green)' ? '#fff' : 'var(--text1)',
          }}>
            <div className={styles.apreToastText}>{apreToast.text}</div>
            {apreToast.subtext && <div className={styles.apreToastSub}>{apreToast.subtext}</div>}
          </div>
        )}
      </div>
    );
  }
  // Unconfigured APRE exercise
  if (isApre && !isConfigured) {
    const handleConfig = () => {
      if (handleConfigureExercise) handleConfigureExercise(activeExerciseIdx - Math.max(0, rehabCount));
    };
    return (
      <div className={styles.overlay} data-testid="workout-mode">
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <button className={styles.menuBtn} onClick={() => setShowExerciseMenu(true)} aria-label="Menu">
              <Menu size={22} />
            </button>
            <h2 className={styles.headerTitle}>{currentExercise.n}</h2>
          </div>
          <span className={styles.headerProgress}>{progressStr}</span>
          <button className={styles.closeBtn} onClick={handleClose} data-testid="workout-close-btn">
            <X size={24} />
          </button>
        </div>
        <div className={styles.unconfiguredWrap}>
          <p className={styles.unconfiguredText}>{t('exercise.unconfigured')}</p>
          <button className={styles.unconfiguredBtn} onClick={handleConfig}>
            {t('exercise.configure')}
          </button>
        </div>
        {showExerciseMenu && (
          <ExerciseMenu
            exercises={rawExercises}
            resolvedExercises={resolvedExercises}
            activeExerciseIdx={activeExerciseIdx}
            activeSetNum={activeSetNum}
            getNumSets={getNumSets}
            getCompletedSetsCount={getCompletedSetsCount}
            onSelectSet={handleMenuSelect}
            onClose={() => setShowExerciseMenu(false)}
          />
        )}
      </div>
    );
  }

  // ── Player: Show current set ─────────────────────────────────────
  const planInfo = getPlanWeightReps(currentExercise);

  // Determine what to show for this set
  let showRepsInput = true;
  let showRpeSlider = !isApre;
  let isReadonlySet = false;
  let isAmrapSet = false;
  let setWeightLabel = '';
  let setRepsLabel = '';

  if (isApre && apreSets) {
    if (activeSetNum === 1) {
      isReadonlySet = true;
      showRepsInput = false;
      setWeightLabel = weightDisplayLabel(apreSets.set1.weight, currentExercise);
      setRepsLabel = `${apreSets.set1.reps} ${t('exercise.reps')}`;
    } else if (activeSetNum === 2) {
      isReadonlySet = true;
      showRepsInput = false;
      setWeightLabel = weightDisplayLabel(apreSets.set2.weight, currentExercise);
      setRepsLabel = `${apreSets.set2.reps} ${t('exercise.reps')}`;
    } else if (activeSetNum === 3) {
      isAmrapSet = true;
      setWeightLabel = weightDisplayLabel(apreSets.set3.weight, currentExercise);
      setRepsLabel = t('exercise.amrap');
    } else if (activeSetNum === 4) {
      isAmrapSet = true;
      const s4 = apreSets.set4;
      setWeightLabel = s4.disabled ? '—' : `${weightDisplayLabel(s4.weight, currentExercise)}${s4.adjustmentReason ? ` ${s4.adjustmentReason}` : ''}`;
      setRepsLabel = 'AMRAP';
    }
  } else if (!isApre) {
    setWeightLabel = planInfo.weight;
    setRepsLabel = planInfo.reps;
  }

  // For time-based exercises (сек/sec in reps), hide reps input
  const isTimed = isTimedExercise(currentExercise);
  if (isTimed) {
    showRepsInput = false;
  }

  // Check if reps input is needed (must be filled for AMRAP)
  const canComplete = !isAmrapSet || (currentReps != null && currentReps > 0);

  // Recovery banner
  const showRecoveryBanner = isApre && recoveryScore < 70 && apreSets;

  return (
    <div className={styles.overlay} data-testid="workout-mode">
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <button
            className={styles.menuBtn}
            onClick={() => setShowExerciseMenu(true)}
            aria-label="Menu"
          >
            <Menu size={22} />
          </button>
          <h2 className={styles.headerTitle}>{currentExercise.n}</h2>
        </div>
        <span className={styles.headerProgress}>{progressStr}</span>
        <button
          className={styles.closeBtn}
          onClick={handleClose}
          aria-label={t('today.closeWorkout')}
          data-testid="workout-close-btn"
        >
          <X size={24} />
        </button>
      </div>

      {showConfirmCancel && (
        <div className={styles.confirmCancel}>
          <p className={styles.confirmCancelText}>
            {t('today.confirmCancelWorkout') || 'Отменить тренировку? Все несохранённые данные будут потеряны.'}
          </p>
          <div className={styles.confirmCancelBtns}>
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => { setShowConfirmCancel(false); onCancelWorkout(); }}>
              {t('today.yesCancel') || 'Да, отменить'}
            </button>
            <button className="btn btn-accent" style={{ flex: 1 }} onClick={() => setShowConfirmCancel(false)}>
              {t('today.continueWorkout') || 'Продолжить тренировку'}
            </button>
          </div>
        </div>
      )}

      {/* Set display */}
      <div
        className={styles.setDisplay}
        ref={setDisplayRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Completion flash overlay */}
        {setCompleteAnim && (
          <div className={styles.setCompleteFlash}>
            <Check size={48} />
          </div>
        )}

        {/* Set info */}
        <div className={styles.setInfo}>
          <div className={styles.setSubtitle}>
            {t('today.exerciseProgress', { completed: completedSetsCount, total: totalSets }) || `Выполнено упражнений: ${completedSetsCount} из ${totalSets}`}
          </div>
          <div className={styles.setExerciseName}>{currentExercise.n}</div>
          <div className={styles.setDetailTimed}>{formatExerciseSummary(currentExercise)}</div>
          {setWeightLabel && (
            <div className={styles.setDetail}>
              {setWeightLabel}{setWeightLabel && setRepsLabel ? ' × ' : ''}{setRepsLabel}
            </div>
          )}
          {isAmrapSet && <div className={styles.amrapBadge}>AMRAP</div>}
        </div>

        {/* Recovery banner */}
        {showRecoveryBanner && (
          <div className={`${styles.recoveryBanner} ${recoveryScore < 40 ? styles.recoveryBannerRed : styles.recoveryBannerYellow}`}>
            {recoveryScore < 40
              ? t('exercise.recoveryBanner.red', { reduction: apreSets.recoveryReduction, unit: currentExercise.unit === 'lbs' ? 'lbs' : 'kg' })
              : t('exercise.recoveryBanner.yellow')}
          </div>
        )}

        {/* Input area */}
        <div className={styles.setInputArea}>
          {/* RPE slider (non-APRE only) */}
          {showRpeSlider && (
            <div className={styles.rpeSection}>
              <div className={styles.rpeHeader}>
                <span className={styles.rpeLabel}>RPE</span>
                <span className={styles.rpeValue} style={{ color: currentSetZone.color }}>
                  {currentRpe}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={currentRpe}
                onChange={e => setCurrentRpe(parseInt(e.target.value, 10))}
                className={styles.rpeSlider}
                aria-label="RPE slider"
              />
              <span className={styles.rpeZoneLabel}>
                {t(currentSetZone.labelKey)}
              </span>
            </div>
          )}

          {/* Reps input */}
          {showRepsInput && (
            <div className={styles.repsSection}>
              <span className={styles.repsLabel}>
                {isAmrapSet ? (t('exercise.amrapReps') || 'AMRAP повторения') : (t('exercise.reps') || 'Повторения')}
              </span>
              <input
                type="number"
                className={`${styles.repsInput}${isAmrapSet ? ` ${styles.repsInputApra}` : ''}`}
                min={0}
                max={999}
                placeholder="—"
                value={currentReps ?? ''}
                onChange={e => {
                  const v = e.target.value;
                  setCurrentReps(v === '' ? null : Math.max(0, parseInt(v, 10)));
                }}
                aria-label={`${t('exercise.set', { number: activeSetNum })} — ${t('exercise.reps')}`}
                autoFocus
              />
              {isAmrapSet && (
                <span className={styles.amrapHint}>
                  {t('exercise.amrapHint') || 'Сделайте максимальное количество повторений'}
                </span>
              )}
            </div>
          )}

          {/* APRE next-weight preview after set 4 */}
          {isApre && activeSetNum === 4 && currentReps != null && currentReps > 0 && isConfigured && (
            <div className={styles.apreNextPreview}>
              {(() => {
                const nextRM = calcNextWeekRM(
                  currentExercise.protocol,
                  currentExercise.currentRM,
                  currentReps,
                  currentExercise.unit ?? 'kg',
                  currentExercise.isCalisthenics ?? false
                );
                const diff = Number((nextRM - (currentExercise.currentRM ?? 0)).toFixed(1));
                const diffText = diff > 0 ? `+${diff}` : diff < 0 ? `${diff}` : '0';
                const unitLabel = currentExercise.unit === 'lbs' ? t('units.lbs') : t('units.kg');
                if (currentExercise.isCalisthenics) {
                  const addedWeight = Math.max(0, Math.round(nextRM * 10) / 10);
                  const displayWeight = addedWeight === 0 ? 'Тело' : `+${addedWeight} кг`;
                  const reason = t('exercise.adjustmentReason', { sign: diff > 0 ? '+' : diff < 0 ? '' : '', amount: diffText, unit: unitLabel, reps: currentReps });
                  return t('exercise.nextWeekProgress', { value: displayWeight, reason });
                }
                const value = `${nextRM} ${unitLabel}`;
                const reason = t('exercise.adjustmentReason', { sign: diff > 0 ? '+' : diff < 0 ? '' : '', amount: diffText, unit: unitLabel, reps: currentReps });
                return t('exercise.nextWeekProgress', { value, reason });
              })()}
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className={styles.buttons}>
          {isReadonlySet ? (
            <button
              className={styles.btnPrimary}
              onClick={handleCompleteSet}
            >
              <Check size={20} />
              {t('exercise.next') || 'Далее'}
            </button>
          ) : (
            <>
              <button
                className={styles.btnBack}
                onClick={goBack}
                aria-label={t('exercise.back') || 'Назад'}
              >
                <ChevronLeft size={22} />
              </button>
              <button
                className={styles.btnPrimary}
                onClick={handleCompleteSet}
                disabled={!canComplete}
              >
                <Check size={20} />
                {t('exercise.complete') || 'Выполнил'}
              </button>
              <button
                className={styles.btnOutline}
                onClick={handleSkipExercise}
              >
                <SkipForward size={18} />
                {' '}
                {t('exercise.skip') || 'Пропустить'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* APRE Toast */}
      {apreToast?.visible && (
        <div className={styles.apreToast} data-testid="apre-toast" style={{
          backgroundColor: apreToast.bg,
          color: apreToast.bg === 'var(--green)' ? '#fff' : 'var(--text1)',
        }}>
          <div className={styles.apreToastText}>{apreToast.text}</div>
          {apreToast.subtext && <div className={styles.apreToastSub}>{apreToast.subtext}</div>}
        </div>
      )}

      {/* Exercise menu */}
      {showExerciseMenu && (
        <ExerciseMenu
          exercises={rawExercises}
          resolvedExercises={resolvedExercises}
          activeExerciseIdx={activeExerciseIdx}
          activeSetNum={activeSetNum}
          getNumSets={getNumSets}
          getCompletedSetsCount={getCompletedSetsCount}
          onSelectSet={handleMenuSelect}
          onClose={() => setShowExerciseMenu(false)}
        />
      )}
    </div>
  );
}

/** Format weight for display */
function weightDisplayLabel(weight, ex) {
  if (weight === null || weight === undefined) return '—';
  if (ex?.isCalisthenics) {
    const addedWeight = Math.max(0, Math.round(weight * 10) / 10);
    if (addedWeight === 0) return 'Тело';
    if (addedWeight === 2.5) return '+2.5 кг';
    if (addedWeight === 5) return '+5 кг';
    if (addedWeight === 7.5) return '+7.5 кг';
    if (addedWeight === 10) return '+10 кг';
    return `+${addedWeight} кг`;
  }
  const unitLabel = ex?.unit === 'lbs' ? 'lbs' : 'кг';
  return `${weight} ${unitLabel}`;
}
