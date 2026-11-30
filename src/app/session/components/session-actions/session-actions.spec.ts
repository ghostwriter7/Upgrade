import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionActions } from './session-actions';
import { computed, Signal, signal, WritableSignal } from '@angular/core';
import { Mock } from 'vitest';
import { Router } from '@angular/router';
import { Session } from '@domain/model/session/session.model';
import { SessionStateHolder } from '../../store/session-state-holder.store';
import { CommandBus } from '@common/routers/command/command-bus';
import { CompleteSessionCommand } from '../../commands/complete-session/complete-session.command';

describe('SessionActions', () => {
  let fixture: ComponentFixture<SessionActions>;

  let router: {
    navigate: Mock;
  };

  let commandBus: {
    dispatch: Mock;
  }

  let sessionStateHolder: {
    isUnfinished: WritableSignal<boolean>;
    isSessionInvalid: WritableSignal<boolean>;
    session: Signal<Pick<Session, 'isoDate'>>
  }


  const createComponent = (): void => {
    fixture = TestBed.createComponent(SessionActions);
    fixture.detectChanges();
  };

  const getButton = (id: string): HTMLButtonElement | null =>
    fixture.nativeElement.querySelector(`[data-testid="session-actions-${id}-btn"]`);

  beforeEach(async () => {
    sessionStateHolder = {
      isUnfinished: signal(true),
      isSessionInvalid: signal(false),
      session: computed(() => ({ isoDate: '2026-05-17' })),
    }

    commandBus = {
      dispatch: vi.fn(),
    }

    router = {
      navigate: vi.fn(),
    };


    await TestBed.configureTestingModule({
      imports: [SessionActions],
      providers: [
        { provide: Router, useValue: router },
        { provide: SessionStateHolder, useValue: sessionStateHolder },
        { provide: CommandBus, useValue: commandBus },
      ],
    }).compileComponents();
  });

  it('should render complete and add exercise buttons when session is unfinished', () => {
    sessionStateHolder.isUnfinished.set(true);
    sessionStateHolder.isSessionInvalid.set(false);

    createComponent();

    expect(getButton('complete')).not.toBeNull();
    expect(getButton('add-exercise')).not.toBeNull();
    expect(getButton('cancel')).toBeNull();
  });

  it('should disable Complete button when session is invalid', () => {
    sessionStateHolder.isUnfinished.set(true);
    sessionStateHolder.isSessionInvalid.set(true);

    createComponent();

    expect(getButton('complete')!.disabled).toBe(true);
  });

  it('should enable Complete button when session is valid', () => {
    sessionStateHolder.isUnfinished.set(true);
    sessionStateHolder.isSessionInvalid.set(false);

    createComponent();

    expect(getButton('complete')!.disabled).toBe(false);
  });

  it('should complete the session and navigate to the session date when Complete is clicked', () => {
    sessionStateHolder.isUnfinished.set(true);
    sessionStateHolder.isSessionInvalid.set(false);

    createComponent();

    getButton('complete')!.click();

    expect(commandBus.dispatch).toHaveBeenCalledExactlyOnceWith(new CompleteSessionCommand());
    expect(router.navigate).toHaveBeenCalledWith(['/session', '2026-05-17']);
  });

  it('should not complete the session when disabled Complete button is clicked', () => {
    sessionStateHolder.isUnfinished.set(true);
    sessionStateHolder.isSessionInvalid.set(true);

    createComponent();

    getButton('complete')!.click();

    expect(commandBus.dispatch).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should render cancel and add exercise buttons when session is already finished', () => {
    sessionStateHolder.isUnfinished.set(false);

    createComponent();

    expect(getButton('cancel')).not.toBeNull();
    expect(getButton('add-exercise')).not.toBeNull();
    expect(getButton('complete')).toBeNull();
  });

  it('should cancel edit when Cancel is clicked', () => {
    sessionStateHolder.isUnfinished.set(false);

    createComponent();

    getButton('cancel')!.click();

    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/session', sessionStateHolder.session().isoDate]);
  });

  it('should emit showExercises when add exercise is clicked', () => {
    sessionStateHolder.isUnfinished.set(false);

    createComponent();

    const listener = vi.fn();
    fixture.componentInstance.showExercises.subscribe(listener);
    getButton('add-exercise')!.click();

    expect(listener).toHaveBeenCalledOnce();
  });

  it('should update from Complete to Cancel when session becomes finished', () => {
    createComponent();

    expect(getButton('complete')).not.toBeNull();
    expect(getButton('cancel')).toBeNull();

    sessionStateHolder.isUnfinished.set(false);
    fixture.detectChanges();

    expect(getButton('complete')).toBeNull();
    expect(getButton('cancel')).not.toBeNull();
  });
});
