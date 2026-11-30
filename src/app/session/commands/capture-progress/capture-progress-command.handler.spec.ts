import { describe, Mock, test, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { SessionStateHolder } from '../../store/session-state-holder.store';
import { CaptureProgressCommandHandler } from './capture-progress-command.handler';
import { CaptureProgressCommand } from './capture-progress.command';
import { Session } from '@domain/model/session/session.model';
import { AngleMeasurement, Landmark, Point } from '@domain/model/measurement.model';
import { Exercise } from '@domain/model/exercise.model';
import { BodyPart } from '@domain/enum/body-part.enum';
import { signal, WritableSignal } from '@angular/core';
import { LibraryStore } from '@store/library.store';
import { MediaRepository } from '@persistence/repository/media.repository';
import { AngleMeasurementRepository } from '@persistence/repository/angle-measurement.repository';
import { FileService } from '@common/service/file/file.service';

describe('CaptureProgressCommandHandler', () => {
  let sessionStateHolder: { session: Mock; set: Mock };
  let libraryStore: { exerciseById: WritableSignal<Record<string, Exercise>> };
  let handler: CaptureProgressCommandHandler;
  let mediaRepository: { save: Mock };
  let angleMeasurementRepository: { save: Mock };
  let fileService: { persist: Mock };

  beforeEach(() => {
    sessionStateHolder = { session: vi.fn(), set: vi.fn() };
    libraryStore = { exerciseById: signal({}) };
    mediaRepository = { save: vi.fn() };
    angleMeasurementRepository = { save: vi.fn() };
    fileService = { persist: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: SessionStateHolder, useValue: sessionStateHolder },
        { provide: LibraryStore, useValue: libraryStore },
        { provide: MediaRepository, useValue: mediaRepository },
        { provide: AngleMeasurementRepository, useValue: angleMeasurementRepository },
        { provide: FileService, useValue: fileService },
        CaptureProgressCommandHandler,
      ],
    });

    handler = TestBed.inject(CaptureProgressCommandHandler);
  });

  test('should return a correct command type it can handle', () =>
    expect(handler.appliesTo()).toEqual(CaptureProgressCommand));

  const exerciseId = 'chin-ups';

  test('should capture progress with measurements', () => {
    const points = [new Point(0, 0), new Point(10, 10), new Point(20, 20)];
    const command = new CaptureProgressCommand(exerciseId, new Blob(), 100, 100, 120, points);
    const { session } = Session.createEmpty()
      .addExerciseLog(exerciseId)
      .session.addExerciseLog('anotherExerciseId');
    sessionStateHolder.session.mockReturnValueOnce(session);

    const exercise: Exercise = {
      id: exerciseId,
      name: 'Any Exercise',
      measurementDefinition: {
        landmarks: [BodyPart.RightAnkle, BodyPart.PelvisCenter, BodyPart.LeftAnkle],
      },
      unitsOfMeasurement: [],
      isFavourite: false,
      stats: {
        lastPerformedAt: null,
        lastPerformedHoursAgo: null,
      },
      status: 'active',
      type: 'strength',
    };
    libraryStore.exerciseById.set({ [exerciseId]: exercise });

    handler.handle(command);

    expect(fileService.persist).toHaveBeenCalledOnce();
    expect(mediaRepository.save).toHaveBeenCalledOnce();
    expect(angleMeasurementRepository.save).toHaveBeenCalledOnce();
  });

  test('should capture progress without measurements', () => {
    const command = new CaptureProgressCommand(exerciseId, new Blob(), 100, 100);
    const { session } = Session.createEmpty()
      .addExerciseLog(exerciseId)
      .session.addExerciseLog('anotherExerciseId');
    sessionStateHolder.session.mockReturnValueOnce(session);

    handler.handle(command);

    expect(libraryStore.exerciseById).not.toHaveBeenCalled();
    expect(fileService.persist).toHaveBeenCalledOnce();
    expect(mediaRepository.save).toHaveBeenCalledOnce();
  });
});
