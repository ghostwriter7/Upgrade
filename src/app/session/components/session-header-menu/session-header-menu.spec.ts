import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionHeaderMenu } from './session-header-menu';
import { DialogService } from '@common/service/dialog/dialog.service';
import { CommandBus } from '@common/routers/command/command-bus';
import { SessionStateHolder } from '@session/store/session-state-holder.store';
import { Router } from '@angular/router';
import { Session } from '@domain/model/session/session.model';
import { DeleteSessionCommand } from '@session/commands/delete-session/delete-session-command';
import { ConfirmDeleteAlert } from '@session/components/confirm-delete-alert/confirm-delete-alert.component';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Mock } from 'vitest';

describe('SessionHeaderMenu', () => {
  let component: SessionHeaderMenu;
  let fixture: ComponentFixture<SessionHeaderMenu>;
  let session: Session;
  let dialog: { open: Mock };
  let commandBus: { dispatch: Mock };
  let state: { set: Mock };
  let router: { navigate: Mock };

  beforeEach(async () => {
    session = Session.createEmpty();
    dialog = { open: vi.fn() };
    commandBus = { dispatch: vi.fn() };
    state = { set: vi.fn() };
    router = { navigate: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [SessionHeaderMenu],
      providers: [
        { provide: DialogService, useValue: dialog },
        { provide: CommandBus, useValue: commandBus },
        { provide: SessionStateHolder, useValue: state },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SessionHeaderMenu);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('session', session);
    fixture.componentRef.setInput('isNew', false);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('edits an existing session', async () => {
    const menu = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatMenuHarness);
    await menu.open();
    await menu.clickItem({ text: /Edit/ });

    expect(state.set).toHaveBeenCalledExactlyOnceWith(session);
    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/session/edit']);
  });

  it('hides edit for a new session', async () => {
    fixture.componentRef.setInput('isNew', true);
    const menu = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatMenuHarness);
    await menu.open();

    expect(await menu.getItems({ text: /Edit/ })).toHaveLength(0);
    expect(await menu.getItems({ text: /Delete/ })).toHaveLength(1);
  });

  it('dispatches deletion only after confirmation', async () => {
    const menu = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatMenuHarness);
    await menu.open();
    await menu.clickItem({ text: /Delete/ })

    expect(dialog.open).toHaveBeenCalledOnce();
    expect(dialog.open.mock.calls[0][0]).toBe(ConfirmDeleteAlert);
    expect(commandBus.dispatch).not.toHaveBeenCalled();
    dialog.open.mock.calls[0][1]();
    expect(commandBus.dispatch).toHaveBeenCalledExactlyOnceWith(new DeleteSessionCommand(session));
  });
});
