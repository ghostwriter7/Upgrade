import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExerciseCard } from './exercise-card';
import { Component, input, Pipe } from '@angular/core';
import { ExerciseCardActions } from '../exercise-card-actions/exercise-card-actions';
import { SetView } from '../set-view/set-view';
import { ExerciseNamePipe } from '@ui/pipes/exercise-name-pipe';
import { ExerciseSet } from '@domain/model/exercise-set/exercise-set.model';
import { By } from '@angular/platform-browser';
import { Mock } from 'vitest';
import { EventService } from '@common/service/event/event.service';
import { Subject } from 'rxjs';
import { ElementClickedEvent } from '@common/events/element-clicked.event';
import { ExerciseLog } from '@domain/model/exercise-log/exercise-log.model';
import { ProgressGallery } from '@session/components/progress-gallery/progress-gallery';
import { ExerciseLogSummary } from '@session/components/exercise-log-summary/exercise-log-summary';
import { bwSet } from '@test/fixtures/exercise-set.fixtures';
import { provideRouter } from '@angular/router';
import { DialogService } from '@common/service/dialog/dialog.service';
import { QueryBus } from '@common/routers/query/query-bus';
import { CommandBus } from '@common/routers/command/command-bus';
import { SetData } from '@session/components/set-form/set-data.interface';
import {
  GetInitialSetForExerciseIdQuery
} from '@session/queries/get-initial-set-for-exercise-id/get-initial-set-for-exercise-id.query';
import { CreateSetCommand } from '@session/commands/create-set/create-set.command';
import { UpsertSet } from '@session/components/upsert-set/upsert-set.component';

@Component({
  selector: 'app-exercise-card-actions',
  template: '<div>Actions</div>',
})
export class ExerciseCardActionsMock {
  public exerciseLog = input<ExerciseLog | null>(null);
  public isNonDeletable = input<boolean>(false);
}

@Component({
  selector: 'app-progress-gallery',
  template: '<div>Progress Gallery</div>',
})
export class ProgressGalleryMock {
  public exerciseLogId = input.required<string>();
}

@Component({
  selector: 'app-set-view',
  template: '<div>Set View</div>',
})
export class SetViewMock {
  public set = input<ExerciseSet | null>(null);
  public isEditable = input<boolean>(false);
}

@Pipe({
  name: 'exerciseName',
})
export class ExerciseNamePipeMock {
  public transform() {
    return 'Front Splits';
  }
}

@Component({
  selector: 'app-exercise-log-summary',
  template: '<div>Exercise Log Summary</div>',
})
export class ExerciseLogSummaryMock {
  public exerciseLog = input.required<ExerciseLog>();
}

describe('ExerciseCard', () => {
  let component: ExerciseCard;
  let fixture: ComponentFixture<ExerciseCard>;
  let eventServiceMock: { listen: Mock };
  let eventSubject: Subject<ElementClickedEvent>;
  let dialogServiceMock: { open: Mock };
  let queryBus: { execute: Mock };
  let commandBusMock: { dispatch: Mock };

  const exerciseLog = new ExerciseLog('sessionId', 'exerciseId').withSet(bwSet(0, 5));

  beforeEach(async () => {
    eventSubject = new Subject<ElementClickedEvent>();
    eventServiceMock = { listen: vi.fn().mockReturnValue(eventSubject) };
    dialogServiceMock = { open: vi.fn() };
    queryBus = { execute: vi.fn() };
    commandBusMock = { dispatch: vi.fn() };

    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: EventService, useValue: eventServiceMock },
        { provide: DialogService, useValue: dialogServiceMock },
        { provide: QueryBus, useValue: queryBus },
        { provide: CommandBus, useValue: commandBusMock },
      ],
      imports: [ExerciseCard],
    })
      .overrideComponent(ExerciseCard, {
        add: {
          imports: [
            ExerciseCardActionsMock,
            SetViewMock,
            ExerciseNamePipeMock,
            ProgressGalleryMock,
            ExerciseLogSummaryMock,
          ],
        },
        remove: {
          imports: [
            ExerciseCardActions,
            SetView,
            ExerciseNamePipe,
            ProgressGallery,
            ExerciseLogSummary,
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ExerciseCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('exerciseLog', exerciseLog);
    fixture.componentRef.setInput('isNonDeletable', false);
    await fixture.whenStable();
  });

  afterEach(() => eventSubject.complete());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  const getActions = () => fixture.debugElement.query(By.css('app-exercise-card-actions'));
  const getHeader = () =>
    fixture.debugElement.query(
      By.css(`[data-testid=exercise-card-header-${exerciseLog.exerciseId}]`),
    ).nativeElement as HTMLDivElement;
  const getShowSetFormButton = () =>
    fixture.debugElement.query(
      By.css(`[data-testid=exercise-card-show-set-form-button-${exerciseLog.exerciseId}]`),
    )?.nativeElement as HTMLButtonElement | undefined;


  it('should display action buttons upon clicking on the header', () => {
    fixture.componentRef.setInput('isEditable', true);
    getHeader().click();

    fixture.detectChanges();

    expect(getActions()).toBeDefined();
  });

  it('should do nothing upon clicking on the header when non-editable', () => {
    fixture.componentRef.setInput('isEditable', false);
    getHeader().click();

    fixture.detectChanges();

    expect(getActions()).toBeNull();
  });

  it('should show set form and handle its response', async () => {
    fixture.componentRef.setInput('isEditable', true)
    fixture.detectChanges();
    const button = getShowSetFormButton()!;
    const setData: SetData = {
      reps: 1,
      weight: 0,
      duration: 0,
      type: 'bodyweight',
    };
    queryBus.execute.mockResolvedValue(setData);

    await button.click();

    dialogServiceMock.open.mock.calls[0][1](setData);
    expect(queryBus.execute).toHaveBeenCalledExactlyOnceWith(
      new GetInitialSetForExerciseIdQuery(exerciseLog.exerciseId),
    );
    expect(commandBusMock.dispatch).toHaveBeenCalledExactlyOnceWith(
      new CreateSetCommand(setData, exerciseLog.exerciseId),
    );
    expect(dialogServiceMock.open).toHaveBeenCalledExactlyOnceWith(
      UpsertSet,
      expect.any(Function),
      {
        data: {
          set: { type: 'bodyweight', reps: 1, weight: 0, duration: 0 },
          label: 'Add Set',
          button: 'Save',
          exerciseId: exerciseLog.exerciseId,
        },
      },
    );
  });
});
