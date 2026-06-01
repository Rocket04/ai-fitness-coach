import type { Exercise, ExercisePool, ExerciseSlot } from '../../../shared/types.js';
import { isExercisePool, isExercise } from '../../../shared/types.js';
import { exerciseLibrary } from '../../profile/exerciseDatabase.js';

export function createExercisePool(
  pattern: string,
  exerciseIds: string[]
): ExercisePool {
  const options: Exercise[] = [];
  for (const id of exerciseIds) {
    const info = exerciseLibrary[id];
    if (!info) continue;
    options.push({
      n: info.name,
      s: info.defaultSets || '3',
      r: info.defaultReps || '8-12',
      w: info.techniqueNotes ? `(modifitsirovano: ${id})` : '',
    });
  }
  return { pattern, options, selectedIndex: undefined };
}

export function hasUnresolvedPools(slots: ExerciseSlot[]): boolean {
  return slots.some(
    (slot) => isExercisePool(slot) && slot.selectedIndex === undefined
  );
}

export function getUnresolvedPools(slots: ExerciseSlot[]): ExercisePool[] {
  return slots.filter(
    (slot) => isExercisePool(slot) && slot.selectedIndex === undefined
  ) as ExercisePool[];
}

export function resolvePool(
  pool: ExercisePool,
  selectedIndex: number
): Exercise {
  const idx = Math.max(0, Math.min(selectedIndex, pool.options.length - 1));
  return { ...pool.options[idx] };
}

export function resolveAllPools(slots: ExerciseSlot[]): Exercise[] {
  const result: Exercise[] = [];
  for (const slot of slots) {
    if (isExercise(slot)) {
      result.push(slot);
    } else if (slot.selectedIndex !== undefined) {
      result.push(resolvePool(slot, slot.selectedIndex));
    } else {
      result.push(slot.options[0]);
    }
  }
  return result;
}
