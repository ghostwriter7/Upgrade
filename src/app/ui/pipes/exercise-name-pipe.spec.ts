import { ExerciseNamePipe } from './exercise-name-pipe';
import { beforeAll, Mock, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { LibraryStore } from '@store/library.store';
import { signal, WritableSignal } from '@angular/core';
import { Exercise } from '@domain/model/exercise.model';

describe('ExerciseNamePipe', () => {
  let pipe: ExerciseNamePipe;
  let libraryStore: { exerciseById: WritableSignal<Record<string, Pick<Exercise, 'name'> | undefined>> };

  beforeAll(() => {
    libraryStore = { exerciseById: signal({}) };
    TestBed.configureTestingModule({
      providers: [ExerciseNamePipe, { provide: LibraryStore, useValue: libraryStore }],
    });
    pipe = TestBed.inject(ExerciseNamePipe);
  });

  it('create an instance', () => expect(pipe).toBeTruthy());

  test.each([
    { exerciseId: 'chin-ups', exercise: { name: 'Chin-ups' }, expected: 'Chin-ups' },
    { exerciseId: 'chin-ups', exercise: undefined, expected: 'Unknown Exercise' },
  ])('should return correct exercise name for %s', ({ exerciseId, exercise, expected }) => {
    libraryStore.exerciseById.set({ [exerciseId]: exercise });

    expect(pipe.transform(exerciseId)).toBe(expected);
  });
});
