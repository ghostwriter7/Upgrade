import { describe, Mock, test, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { SessionStateHolder } from '../../store/session-state-holder.store';
import { AddExerciseCommandHandler } from './add-exercise-command.handler';
import { AddExerciseCommand } from './add-exercise.command';
import { Session } from '@domain/model/session/session.model';
import { ExerciseLogRepository } from '@persistence/repository/exercise-log.repository';

describe('AddExerciseCommandHandler', () => {
  let sessionStateHolder: { session: Mock; set: Mock };
  let handler: AddExerciseCommandHandler;
  let exerciseLogRepository: { saveLogs: Mock  };

  beforeEach(() => {
    sessionStateHolder = { session: vi.fn(), set: vi.fn() };
    exerciseLogRepository = { saveLogs: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: SessionStateHolder, useValue: sessionStateHolder },
        { provide: ExerciseLogRepository, useValue: exerciseLogRepository },
        AddExerciseCommandHandler,
      ],
    });

    handler = TestBed.inject(AddExerciseCommandHandler);
  });

  test('should return a correct command type it can handle', () =>
    expect(handler.appliesTo()).toEqual(AddExerciseCommand));

  test('should add exercises to the empty session', () => {
    const command = new AddExerciseCommand(['chin-ups', 'pull-ups', 'deadlifts']);
    const session = Session.createEmpty();
    sessionStateHolder.session.mockReturnValueOnce(session);

    handler.handle(command);

    const sessionMatcher = expect.objectContaining({
      exerciseLogs: [
        expect.objectContaining({ exerciseId: 'chin-ups' }),
        expect.objectContaining({ exerciseId: 'pull-ups' }),
        expect.objectContaining({ exerciseId: 'deadlifts' }),
      ],
      exerciseIds: ['chin-ups', 'pull-ups', 'deadlifts'],
    });
    expect(sessionStateHolder.set).toHaveBeenCalledWith(sessionMatcher);
    expect(exerciseLogRepository.saveLogs).toHaveBeenCalledWith([
      expect.objectContaining({ exerciseId: 'chin-ups' }),
      expect.objectContaining({ exerciseId: 'pull-ups' }),
      expect.objectContaining({ exerciseId: 'deadlifts' }),
    ]);
  });

  test('does nothing for an empty list', () => {
    handler.handle(new AddExerciseCommand([]));

    expect(sessionStateHolder.session).not.toHaveBeenCalled();
    expect(sessionStateHolder.set).not.toHaveBeenCalled();
    expect(exerciseLogRepository.saveLogs).not.toHaveBeenCalled();
  });

  test('rejects adding exercises when no session exists', () => {
    sessionStateHolder.session.mockReturnValue(null);

    expect(() => handler.handle(new AddExerciseCommand(['chin-ups']))).toThrow('Session not found');
    expect(sessionStateHolder.set).not.toHaveBeenCalled();
    expect(exerciseLogRepository.saveLogs).not.toHaveBeenCalled();
  });
});
