import { describe, Mock, test, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Session } from '@domain/model/session/session.model';
import { DeleteSessionCommand } from './delete-session-command';
import { DeleteSessionCommandHandler } from './delete-session-command.handler';
import { SessionStore } from '@store/session/session.store';
import { SessionStateHolder } from '../../store/session-state-holder.store';
import { SessionRepository } from '@persistence/repository/session.repository';

describe('DeleteSessionCommandHandler', () => {
  let sessionStore: { delete: Mock };
  let sessionStateHolder: { set: Mock };
  let handler: DeleteSessionCommandHandler;
  let sessionRepository: { deleteById: Mock };

  beforeEach(() => {
    sessionStore = { delete: vi.fn() };
    sessionStateHolder = { set: vi.fn() };
    sessionRepository = { deleteById: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: SessionStore, useValue: sessionStore },
        { provide: SessionStateHolder, useValue: sessionStateHolder },
        { provide: SessionRepository, useValue: sessionRepository },
        DeleteSessionCommandHandler,
      ],
    });

    handler = TestBed.inject(DeleteSessionCommandHandler);
  });

  it('should return a correct type it can handle', () =>
    expect(handler.appliesTo()).toEqual(DeleteSessionCommand));

  test('should delete a session', () => {
    const command = new DeleteSessionCommand(
      Session.createEmpty().addExerciseLogs(['chin-ups', 'pull-ups']).session,
    );

    handler.handle(command);

    expect(sessionStore.delete).toHaveBeenCalledExactlyOnceWith(command.session);
    expect(sessionRepository.deleteById).toHaveBeenCalledExactlyOnceWith(command.session.id);
    expect(sessionStateHolder.set).toHaveBeenCalledExactlyOnceWith(null);
  });
});
