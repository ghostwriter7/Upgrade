import { signal, WritableSignal } from '@angular/core';
import { Exercise } from '@domain/model/exercise.model';

const exercise = (id: string, name: string): Exercise => ({
  id,
  name,
  unitsOfMeasurement: null,
  stats: {
    lastPerformedAt: null,
    lastPerformedHoursAgo: null,
  },
  isFavourite: false,
  status: 'active',
  type: 'strength',
});

export const createLibraryStoreMock = () => {
  const exercises = [
    exercise('back-squats', 'Back Squats'),
    exercise('chin-ups', 'Chin Ups'),
    exercise('l-sit', 'L-Sit'),
    exercise('pull-ups', 'Pull Ups'),
    exercise('side-split', 'Side Split'),
  ];
  return {
    exercises: signal(exercises),
    exerciseById: signal(
      exercises.reduce((acc, exercise) => ({ ...acc, [exercise.id]: exercise }), {}),
    ),
  };
};

export interface LibraryStoreMock {
  exercises: WritableSignal<Exercise[]>;
}
