import { Mock } from 'vitest';
import { GetInitialSetForExerciseIdQueryHandler } from '@session/queries/get-initial-set-for-exercise-id/get-initial-set-for-exercise-id-query.handler';
import { TestBed } from '@angular/core/testing';
import { SetRepository } from '@persistence/repository/set.repository';
import { ExerciseLogRepository } from '@persistence/repository/exercise-log.repository';
import { GetInitialSetForExerciseIdQuery } from '@session/queries/get-initial-set-for-exercise-id/get-initial-set-for-exercise-id.query';
import { ExerciseLog } from '@domain/model/exercise-log/exercise-log.model';
import { weightSet } from '@test/fixtures/exercise-set.fixtures';
import { DEFAULT_SET_DATA } from '@session/queries/get-initial-set-for-exercise-id/default-set-data.const';
import { LibraryStore } from '@store/library.store';
import { signal, WritableSignal } from '@angular/core';
import { Exercise } from '@domain/model/exercise.model';

describe('GetInitialSetForExerciseIdQueryHandler', () => {
  let setRepositoryMock: { getAllByExerciseLogId: Mock };
  let exerciseLogRepositoryMock: { findLatestExerciseLogsByExerciseId: Mock };
  let libraryStoreMock: { exerciseById: WritableSignal<Record<string, Exercise>> };
  let handler: GetInitialSetForExerciseIdQueryHandler;

  beforeEach(() => {
    setRepositoryMock = { getAllByExerciseLogId: vi.fn() };
    exerciseLogRepositoryMock = { findLatestExerciseLogsByExerciseId: vi.fn() };
    libraryStoreMock = { exerciseById: signal({}) };

    TestBed.configureTestingModule({
      providers: [
        { provide: SetRepository, useValue: setRepositoryMock },
        { provide: ExerciseLogRepository, useValue: exerciseLogRepositoryMock },
        { provide: LibraryStore, useValue: libraryStoreMock },
        GetInitialSetForExerciseIdQueryHandler,
      ],
    });

    handler = TestBed.inject(GetInitialSetForExerciseIdQueryHandler);
  });

  const exerciseId = 'chin-ups';

  test.each([
    { unitsOfMeasurement: ['bodyweight', 'weight', 'iso'], expectedType: 'bodyweight' },
    { unitsOfMeasurement: ['weight', 'bodyweight', 'iso'], expectedType: 'weight' },
    { unitsOfMeasurement: ['iso', 'bodyweight', 'weight'], expectedType: 'iso' },
  ])(
    'should return a default initial set when there are no exercise logs yet (using the preferred exercise set type)',
    async ({ expectedType, unitsOfMeasurement }) => {
      exerciseLogRepositoryMock.findLatestExerciseLogsByExerciseId.mockResolvedValue([]);
      libraryStoreMock.exerciseById.set({
        [exerciseId]: { unitsOfMeasurement } as unknown as Exercise,
      });

      const result = await handler.query(new GetInitialSetForExerciseIdQuery(exerciseId));

      expect(
        exerciseLogRepositoryMock.findLatestExerciseLogsByExerciseId,
      ).toHaveBeenCalledExactlyOnceWith(exerciseId, 5);
      expect(setRepositoryMock.getAllByExerciseLogId).not.toHaveBeenCalled();
      expect(result).toEqual({ ...DEFAULT_SET_DATA, type: expectedType });
    },
  );

  const log = (sessionId: string) => new ExerciseLog(sessionId, exerciseId);

  it('should return a default initial set when empty exercise logs exist', async () => {
    const logs = [log('sessionA'), log('sessionB'), log('sessionC')];
    exerciseLogRepositoryMock.findLatestExerciseLogsByExerciseId.mockResolvedValue(logs);
    setRepositoryMock.getAllByExerciseLogId.mockResolvedValue([]);
    libraryStoreMock.exerciseById.set({
      [exerciseId]: { unitsOfMeasurement: ['bodyweight', 'weight'] } as unknown as Exercise,
    });

    const result = await handler.query(new GetInitialSetForExerciseIdQuery(exerciseId));

    expect(
      exerciseLogRepositoryMock.findLatestExerciseLogsByExerciseId,
    ).toHaveBeenCalledExactlyOnceWith(exerciseId, 5);
    expect(setRepositoryMock.getAllByExerciseLogId).toHaveBeenNthCalledWith(1, logs[0].id);
    expect(setRepositoryMock.getAllByExerciseLogId).toHaveBeenNthCalledWith(2, logs[1].id);
    expect(setRepositoryMock.getAllByExerciseLogId).toHaveBeenNthCalledWith(3, logs[2].id);
    expect(result).toEqual(DEFAULT_SET_DATA);
  });

  it('should return the last performed set when one exists', async () => {
    const logs = [log('sessionA')];
    exerciseLogRepositoryMock.findLatestExerciseLogsByExerciseId.mockResolvedValue(logs);
    setRepositoryMock.getAllByExerciseLogId.mockResolvedValue([
      weightSet(0, 10, 10),
      weightSet(1, 10, 20),
      weightSet(2, 10, 30),
    ]);

    const result = await handler.query(new GetInitialSetForExerciseIdQuery(exerciseId));

    expect(
      exerciseLogRepositoryMock.findLatestExerciseLogsByExerciseId,
    ).toHaveBeenCalledExactlyOnceWith(exerciseId, 5);
    expect(setRepositoryMock.getAllByExerciseLogId).toHaveBeenCalledExactlyOnceWith(logs[0].id);
    expect(result).toEqual({ reps: 10, weight: 30, duration: 0, type: 'weight' });
  });
});
