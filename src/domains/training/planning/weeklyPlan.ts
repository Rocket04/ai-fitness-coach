import type { SessionPlan, WeeklyTemplate, ReadinessStatus, Session, FitnessLevel, FitnessGoal, Equipment, Exercise } from '../../../shared/types.js';
import { getAdaptedSessionForDate, getCurrentPhaseAndWeek, getLastSessionByType } from './planning.js';
import { parseLocalDate, formatISO, addDays, mondayOfWeek, dateLabel } from '../../../shared/helpers.js';
import { getRehabPreWorkoutExercises } from '../../profile/rehabProtocol.js';

export interface WeeklyPlanDay {
  date: string;
  iso: string;
  dayLabel: string;
  isToday: boolean;
  session: SessionPlan | null;
  rehabExercises: Exercise[];
  modifications: string[];
  totalExercises: number;
}

export interface WeeklyPlan {
  weekStart: string;
  weekLabel: string;
  days: WeeklyPlanDay[];
}

export function buildWeeklyPlanDays(
  weekStartISO: string,
  selectedSports: string[],
  startDate: string | null,
  weeklyTemplate: WeeklyTemplate,
  virtualTodayOffset: number = 0,
  readiness: ReadinessStatus = 'green',
  recoveryDebt: boolean = false,
  weekNumber: number = 1,
  totalMultiplier: number = 1.0,
  apreSession: Session | null = null,
  rehabIssues: string[] = [],
  rehabExercises: string[] = [],
  profileLevel: FitnessLevel = 'intermediate',
  profileGoals: FitnessGoal[] = [],
  profileEquipment: Equipment = {},
  completionRate: number = 0,
  sessions: Session[] = []
): WeeklyPlan {
  const weekStart = parseLocalDate(weekStartISO);
  if (!weekStart) {
    return { weekStart: weekStartISO, weekLabel: '', days: [] };
  }

  const today = new Date();
  const todayISO = formatISO(today);

  // Build sport -> last completed session map for APRE weight progression
  const apreSessionsBySport = new Map<string, Session | null>();
  for (const daySport of weeklyTemplate.days) {
    if (daySport && !apreSessionsBySport.has(daySport)) {
      apreSessionsBySport.set(daySport, getLastSessionByType(sessions, daySport));
    }
  }

  const dayLabels: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStart, i);
    dayLabels.push(dateLabel(d));
  }

  const days: WeeklyPlanDay[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i);
    const iso = formatISO(date);
    const isToday = iso === todayISO;

    // Use per-sport last session if available, fall back to the single apreSession
    const daySport = weeklyTemplate.days[i];
    const apreForDay = daySport
      ? (apreSessionsBySport.get(daySport) ?? apreSession)
      : apreSession;

    const adapted = getAdaptedSessionForDate(
      iso, selectedSports, startDate, weeklyTemplate,
      readiness, recoveryDebt, weekNumber, totalMultiplier,
      apreForDay, rehabIssues, rehabExercises, virtualTodayOffset,
      profileLevel, profileGoals, profileEquipment, completionRate
    );

    const session = adapted?.session ?? null;
    const modifications = adapted?.modifications ?? [];

    const preWorkoutRehab = getRehabPreWorkoutExercises(rehabIssues);

    const totalExs = session
      ? (session.exercises?.length || 0) + preWorkoutRehab.length
      : preWorkoutRehab.length;

    days.push({
      date: iso,
      iso,
      dayLabel: dayLabels[i],
      isToday,
      session,
      rehabExercises: preWorkoutRehab,
      modifications,
      totalExercises: totalExs,
    });
  }

  return {
    weekStart: weekStartISO,
    weekLabel: `Неделя ${weekNumber}`,
    days,
  };
}

export function getThisWeekPlan(
  startDate: string | null,
  selectedSports: string[],
  weeklyTemplate: WeeklyTemplate,
  virtualTodayOffset: number = 0,
  rehabIssues: string[] = [],
): WeeklyPlan {
  if (!startDate) {
    return { weekStart: '', weekLabel: '', days: [] };
  }

  const { totalWeek } = getCurrentPhaseAndWeek(startDate, virtualTodayOffset);
  const today = new Date();
  const monday = mondayOfWeek(today);

  return buildWeeklyPlanDays(
    formatISO(monday),
    selectedSports,
    startDate,
    weeklyTemplate,
    virtualTodayOffset,
    'green', false, totalWeek, 1.0, null,
    rehabIssues, []
  );
}