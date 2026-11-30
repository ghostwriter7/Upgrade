import { describe, Mock, test, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { SessionStateHolder } from '../../store/session-state-holder.store';
import { Session } from '@domain/model/session/session.model';
import { EditExerciseNoteCommandHandler } from './edit-exercise-note-command.handler';
import { EditExerciseNoteCommand } from './edit-exercise-note.command';
import { ExerciseLogRepository } from '@persistence/repository/exercise-log.repository';

describe('EditExerciseNoteCommandHandler', () => {
  let sessionStateHolder: { session: Mock; set: Mock };
  let handler: EditExerciseNoteCommandHandler;
  let exerciseLogRepository: { update: Mock };

  beforeEach(() => {
    sessionStateHolder = { session: vi.fn(), set: vi.fn() };
    exerciseLogRepository = { update: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: SessionStateHolder, useValue: sessionStateHolder },
        { provide: ExerciseLogRepository, useValue: exerciseLogRepository },
        EditExerciseNoteCommandHandler,
      ],
    });

    handler = TestBed.inject(EditExerciseNoteCommandHandler);
  });

  test('should edit a note for an exercise log', () => {
    const command = new EditExerciseNoteCommand('note', 'exerciseId');
    const { session } = Session.createEmpty().addExerciseLog('exerciseId');
    const expectedSession = session.clone();
    expectedSession.setExerciseNotes('exerciseId', 'note');
    const exerciseLog = expectedSession.exerciseLogs[0];
    sessionStateHolder.session.mockReturnValueOnce(session);

    handler.handle(command);

    expect(sessionStateHolder.set).toHaveBeenCalledWith(expectedSession);
    expect(exerciseLogRepository.update).toHaveBeenCalledExactlyOnceWith(exerciseLog);
  });
});
