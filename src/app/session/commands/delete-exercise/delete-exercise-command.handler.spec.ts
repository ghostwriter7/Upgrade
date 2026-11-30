import { describe, Mock, test, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { SessionStateHolder } from '../../store/session-state-holder.store';
import { Session } from '@domain/model/session/session.model';
import { DeleteExerciseCommand } from './delete-exercise.command';
import { DeleteExerciseCommandHandler } from './delete-exercise-command.handler';
import { ExerciseLogRepository } from '@persistence/repository/exercise-log.repository';

describe('DeleteExerciseCommandHandler', () => {
  let sessionStateHolder: { session: Mock; set: Mock };
  let handler: DeleteExerciseCommandHandler;
  let exerciseLogRepository: { deleteById: Mock; updateLogs: Mock; };

  beforeEach(() => {
    sessionStateHolder = { session: vi.fn(), set: vi.fn() };
    exerciseLogRepository = { deleteById: vi.fn(), updateLogs: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: SessionStateHolder, useValue: sessionStateHolder },
        { provide: ExerciseLogRepository, useValue: exerciseLogRepository },
        DeleteExerciseCommandHandler,
      ],
    });

    handler = TestBed.inject(DeleteExerciseCommandHandler);
  });

  it('should return a correct type it can handle', () =>
    expect(handler.appliesTo()).toEqual(DeleteExerciseCommand));

  test('should delete an exercise log', () => {
    const command = new DeleteExerciseCommand('exerciseId');
    const { session } = Session.createEmpty().addExerciseLog('exerciseId');
    const exerciseLog = session.exerciseLogs[0];
    sessionStateHolder.session.mockReturnValueOnce(session);
    const expectedSession = session.removeExerciseLog('exerciseId').session;

    handler.handle(command);

    expectedSession.exerciseLogs = [];
    expect(sessionStateHolder.set).toHaveBeenCalledWith(expectedSession);
    expect(exerciseLogRepository.deleteById).toHaveBeenCalledWith(exerciseLog.id);
    expect(exerciseLogRepository.updateLogs).toHaveBeenCalledWith(expectedSession.exerciseLogs);
  });

  test('should dispatch ExerciseLogUpdatedEvents for re-indexed logs', () => {
    const command = new DeleteExerciseCommand('chin-ups');
    const { session } = Session.createEmpty().addExerciseLogs(['chin-ups', 'pull-ups', 'l-sit']);
    const exerciseLog = session.exerciseLogs[0];
    sessionStateHolder.session.mockReturnValueOnce(session);
    const expectedSession = session.removeExerciseLog('chin-ups').session;

    handler.handle(command);

    expect(sessionStateHolder.set).toHaveBeenCalledWith(expectedSession);
    expect(exerciseLogRepository.deleteById).toHaveBeenCalledWith(exerciseLog.id);
    expect(exerciseLogRepository.updateLogs).toHaveBeenCalledWith(expectedSession.exerciseLogs);
  });
});
