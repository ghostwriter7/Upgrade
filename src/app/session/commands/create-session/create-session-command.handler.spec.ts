import { describe, Mock, test, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { SessionStateHolder } from '../../store/session-state-holder.store';
import { Session } from '@domain/model/session/session.model';
import { CreateSessionCommand } from './create-session-command';
import { CreateSessionCommandHandler } from './create-session-command.handler';
import { SessionRepository } from '@persistence/repository/session.repository';

describe('CreateSessionCommandHandler', () => {
  let sessionStateHolder: { set: Mock };
  let handler: CreateSessionCommandHandler;
  let sessionRepository: { save: Mock; };

  beforeEach(() => {
    sessionStateHolder = { set: vi.fn() };
    sessionRepository = { save: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: SessionStateHolder, useValue: sessionStateHolder },
        { provide: SessionRepository, useValue: sessionRepository },
        CreateSessionCommandHandler,
      ],
    });

    handler = TestBed.inject(CreateSessionCommandHandler);
  });

  it('should return a correct type it can handle', () =>
    expect(handler.appliesTo()).toEqual(CreateSessionCommand));

  test('should initialize a new session', () => {
    const command = new CreateSessionCommand();

    handler.handle(command);

    const session = sessionStateHolder.set.mock.calls[0][0];
    expect(sessionStateHolder.set).toHaveBeenCalledExactlyOnceWith(
      expect.toSatisfy((value) => value instanceof Session && value.exerciseLogs.length === 0),
    );
    expect(sessionRepository.save).toHaveBeenCalledExactlyOnceWith(session);
  });
});
