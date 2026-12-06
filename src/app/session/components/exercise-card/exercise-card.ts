import { Component, computed, inject, input } from '@angular/core';
import { ExerciseNamePipe } from '@ui/pipes/exercise-name-pipe';
import {
  MatCard,
  MatCardActions,
  MatCardContent,
  MatCardHeader,
  MatCardTitle,
} from '@angular/material/card';
import { MatList, MatListItem } from '@angular/material/list';
import { SetView } from '../set-view/set-view';
import { ExerciseCardActions } from '../exercise-card-actions/exercise-card-actions';
import { ExerciseLog } from '@domain/model/exercise-log/exercise-log.model';
import { ProgressGallery } from '@session/components/progress-gallery/progress-gallery';
import { ExerciseLogSummary } from '@session/components/exercise-log-summary/exercise-log-summary';
import { RouterLink } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { GetInitialSetForExerciseIdQuery } from '@session/queries/get-initial-set-for-exercise-id/get-initial-set-for-exercise-id.query';
import { UpsertSet } from '@session/components/upsert-set/upsert-set.component';
import { SetData } from '@session/components/set-form/set-data.interface';
import { CreateSetCommand } from '@session/commands/create-set/create-set.command';
import { UpsertSetDialogData } from '@session/components/upsert-set/upsert-set-dialog-data.interface';
import { QueryBus } from '@common/routers/query/query-bus';
import { CommandBus } from '@common/routers/command/command-bus';
import { DialogService } from '@common/service/dialog/dialog.service';

@Component({
  selector: 'app-exercise-card',
  imports: [
    ExerciseNamePipe,
    MatCard,
    MatCardContent,
    MatCardHeader,
    MatCardTitle,
    MatList,
    MatListItem,
    SetView,
    ExerciseCardActions,
    ProgressGallery,
    ExerciseLogSummary,
    RouterLink,
    MatIcon,
    MatCardActions,
    MatButton,
  ],
  templateUrl: './exercise-card.html',
  styleUrl: './exercise-card.css',
})
export class ExerciseCard {
  public isEditable = input(false);
  public exerciseLog = input.required<ExerciseLog>();
  public isNonDeletable = input.required<boolean>();

  private readonly queryBus = inject(QueryBus);
  private readonly commandBus = inject(CommandBus);
  private readonly dialogService = inject(DialogService);

  protected readonly testIds = computed(() => {
    const { exerciseId } = this.exerciseLog();
    return {
      exerciseCardHeader: `exercise-card-header-${exerciseId}`,
      showSetFormButton: `exercise-card-show-set-form-button-${exerciseId}`,
    };
  });

  protected readonly link = computed(() =>
    this.isEditable() ? null : ['/exercises', this.exerciseLog().exerciseId],
  );

  protected async showSetForm(event: Event): Promise<void> {
    event.stopPropagation();
    const { exerciseId } = this.exerciseLog();
    const set = await this.queryBus.execute(new GetInitialSetForExerciseIdQuery(exerciseId));
    this.dialogService.open(
      UpsertSet,
      (setData: SetData) => this.commandBus.dispatch(new CreateSetCommand(setData, exerciseId)),
      {
        data: {
          set,
          label: 'Add Set',
          button: 'Save',
          exerciseId,
        } as UpsertSetDialogData,
      },
    );
  }
}
